const Question = require("../models/Question");
const User = require("../models/User");
const Submission = require("../models/Submission");
const asyncHandler = require("../utils/asyncHandler");
const bcrypt = require("../utils/bcrypt");

const slugify = (text) => text
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/(^-|-$)/g, "");

const getDashboard = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalSubmissions,
    questions,
    users,
    solvedCounts
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "user", lastActiveAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
    Submission.countDocuments(),
    Question.find().sort({ createdAt: 1 }),
    User.find({ role: "user" }).select("score"),
    Submission.aggregate([
      { $match: { correct: true } },
      { $group: { _id: "$questionId", solved: { $sum: 1 } } }
    ])
  ]);

  const solvedMap = new Map(solvedCounts.map((item) => [item._id.toString(), item.solved]));
  const completionGraph = questions.map((question) => ({
    id: question._id,
    title: question.title,
    solved: solvedMap.get(question._id.toString()) || 0
  }));

  const sortedBySolves = [...completionGraph].sort((a, b) => b.solved - a.solved);
  const averageScore = users.length
    ? Math.round(users.reduce((sum, user) => sum + user.score, 0) / users.length)
    : 0;

  return res.json({
    success: true,
    analytics: {
      totalUsers,
      activeUsers,
      totalSubmissions,
      mostSolvedChallenge: sortedBySolves[0] || null,
      leastSolvedChallenge: sortedBySolves[sortedBySolves.length - 1] || null,
      averageScore,
      completionGraph
    }
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ role: 1, score: -1 }).select("-password");
  return res.json({ success: true, users });
});

const getSubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find()
    .populate("userId", "username email avatar")
    .populate("questionId", "title category")
    .sort({ createdAt: -1 })
    .limit(200);

  return res.json({ success: true, submissions });
});

const getQuestionsForAdmin = asyncHandler(async (req, res) => {
  const questions = await Question.find().sort({ createdAt: 1 });
  return res.json({ success: true, questions });
});

const createQuestion = asyncHandler(async (req, res) => {
  const payload = {
    title: req.body.title,
    slug: req.body.slug || slugify(req.body.title),
    description: req.body.description,
    category: req.body.category,
    difficulty: req.body.difficulty,
    flagHash: await bcrypt.hash(req.body.flag, 12),
    hint: req.body.hint,
    points: 100,
    attachments: req.body.attachments || [],
    isDaily: Boolean(req.body.isDaily)
  };

  if (payload.isDaily) {
    await Question.updateMany({}, { isDaily: false });
  }

  const question = await Question.create(payload);
  return res.status(201).json({ success: true, question: question.safeJSON() });
});

const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).select("+flag +flagHash");

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  [
    "title",
    "description",
    "category",
    "difficulty",
    "hint"
  ].forEach((field) => {
    if (req.body[field] !== undefined) question[field] = req.body[field];
  });

  if (req.body.flag) {
    question.flagHash = await bcrypt.hash(req.body.flag, 12);
    question.flag = undefined;
  }

  if (req.body.slug !== undefined) question.slug = req.body.slug || slugify(question.title);
  if (req.body.attachments !== undefined) question.attachments = req.body.attachments;
  if (req.body.isDaily !== undefined) {
    question.isDaily = Boolean(req.body.isDaily);
    if (question.isDaily) await Question.updateMany({ _id: { $ne: question._id } }, { isDaily: false });
  }

  await question.save();
  return res.json({ success: true, question: question.safeJSON() });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  await Promise.all([
    Question.deleteOne({ _id: question._id }),
    Submission.deleteMany({ questionId: question._id }),
    User.updateMany({}, { $pull: { solvedQuestions: question._id, hintedQuestions: question._id } })
  ]);

  return res.json({ success: true, message: "Challenge deleted" });
});

const uploadAttachment = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: "File is required" });
  }

  const attachment = {
    label: req.body.label || req.file.originalname,
    url: `/uploads/${req.file.filename}`
  };

  question.attachments.push(attachment);
  await question.save();

  return res.status(201).json({ success: true, attachment, question });
});

const resetScores = asyncHandler(async (req, res) => {
  await Promise.all([
    User.updateMany(
      { role: "user" },
      {
        score: 0,
        wrongAttempts: 0,
        hintsUsed: 0,
        solvedQuestions: [],
        hintedQuestions: [],
        achievements: [],
        dailyStreak: 0
      }
    ),
    Submission.deleteMany({})
  ]);

  return res.json({ success: true, message: "Scores and submissions reset" });
});

module.exports = {
  getDashboard,
  getUsers,
  getSubmissions,
  getQuestionsForAdmin,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  uploadAttachment,
  resetScores
};
