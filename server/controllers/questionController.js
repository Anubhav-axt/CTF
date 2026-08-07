const mongoose = require("mongoose");
const Question = require("../models/Question");
const User = require("../models/User");
const Submission = require("../models/Submission");
const asyncHandler = require("../utils/asyncHandler");
const { computeAchievements } = require("../utils/achievements");
const bcrypt = require("../utils/bcrypt");

const getStatuses = async (userId) => {
  const submissions = await Submission.find({ userId }).select("questionId correct");
  const statusMap = new Map();

  submissions.forEach((submission) => {
    const id = submission.questionId.toString();
    if (submission.correct) {
      statusMap.set(id, "Solved");
    } else if (!statusMap.has(id)) {
      statusMap.set(id, "Attempted");
    }
  });

  return statusMap;
};

const listQuestions = asyncHandler(async (req, res) => {
  const questions = await Question.find().sort({ createdAt: 1 });
  const statusMap = await getStatuses(req.user._id);

  return res.json({
    success: true,
    questions: questions.map((question) => ({
      ...question.safeJSON(req.user),
      status: statusMap.get(question._id.toString()) || "Open"
    }))
  });
});

const getQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  const attempts = await Submission.find({ userId: req.user._id, questionId: question._id })
    .sort({ createdAt: -1 })
    .limit(8)
    .select("correct usedHint scoreDelta createdAt");

  const statusMap = await getStatuses(req.user._id);

  return res.json({
    success: true,
    question: {
      ...question.safeJSON(req.user),
      status: statusMap.get(question._id.toString()) || "Open",
      attempts
    }
  });
});

const submitFlag = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).select("+flag +flagHash");

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  const user = await User.findById(req.user._id);
  const submittedFlag = String(req.body.flag || "").trim();
  const alreadySolved = user.solvedQuestions.some((id) => id.toString() === question._id.toString());
  const correct = question.flagHash
    ? await bcrypt.compare(submittedFlag, question.flagHash)
    : submittedFlag === question.flag;

  if (!question.flagHash && question.flag) {
    question.flagHash = await bcrypt.hash(question.flag, 12);
    question.flag = undefined;
    await question.save();
  }
  let scoreDelta = 0;
  let message = "";

  if (correct && alreadySolved) {
    await Submission.create({
      userId: user._id,
      questionId: question._id,
      submittedFlagHash: await bcrypt.hash(submittedFlag, 10),
      correct: true,
      usedHint: user.hintedQuestions.some((id) => id.toString() === question._id.toString()),
      scoreDelta: 0
    });

    return res.json({
      success: true,
      correct: true,
      message: "Already solved. No duplicate points awarded.",
      scoreDelta: 0,
      score: user.score
    });
  }

  if (correct) {
    scoreDelta = question.points;
    user.score = Math.min(1000, user.score + question.points);
    user.solvedQuestions.addToSet(question._id);
    message = `+${question.points} points. Flag captured.`;
  } else {
    scoreDelta = -10;
    user.score = Math.max(0, user.score - 10);
    user.wrongAttempts += 1;
    message = "-10 points. Try another angle.";
  }

  const usedHint = user.hintedQuestions.some((id) => id.toString() === question._id.toString());

  await Submission.create({
    userId: user._id,
    questionId: question._id,
    submittedFlagHash: await bcrypt.hash(submittedFlag, 10),
    correct,
    usedHint,
    scoreDelta
  });

  const solved = await Question.find({ _id: { $in: user.solvedQuestions } });
  user.achievements = computeAchievements(user, solved);
  user.lastActiveAt = new Date();
  await user.save();

  return res.json({
    success: true,
    correct,
    message,
    scoreDelta,
    score: user.score,
    achievements: user.achievements
  });
});

const getHint = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);

  if (!question) {
    return res.status(404).json({ success: false, message: "Challenge not found" });
  }

  const user = await User.findById(req.user._id);
  const alreadyUsed = user.hintedQuestions.some((id) => id.toString() === question._id.toString());
  let scoreDelta = 0;

  if (!alreadyUsed) {
    user.hintedQuestions.addToSet(question._id);
    user.hintsUsed += 1;
    user.score = Math.max(0, user.score - 5);
    scoreDelta = -5;
    await user.save();
  }

  return res.json({
    success: true,
    hint: question.hint,
    firstUse: !alreadyUsed,
    scoreDelta,
    score: user.score
  });
});

const getDailyChallenge = asyncHandler(async (req, res) => {
  const question = await Question.findOne({ isDaily: true }) || await Question.findOne().sort({ createdAt: 1 });

  if (!question) {
    return res.status(404).json({ success: false, message: "No daily challenge available" });
  }

  return res.json({
    success: true,
    question: {
      ...question.safeJSON(req.user),
      status: req.user.solvedQuestions.some((id) => id.toString() === question._id.toString())
        ? "Solved"
        : "Open"
    }
  });
});

const validateQuestionId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid challenge id" });
  }

  return next();
};

module.exports = {
  listQuestions,
  getQuestion,
  submitFlag,
  getHint,
  getDailyChallenge,
  validateQuestionId
};
