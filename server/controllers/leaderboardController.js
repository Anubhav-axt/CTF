const User = require("../models/User");
const Submission = require("../models/Submission");
const asyncHandler = require("../utils/asyncHandler");

const getLeaderboard = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "user" })
    .sort({ score: -1, updatedAt: 1 })
    .select("username email avatar score solvedQuestions wrongAttempts hintsUsed updatedAt");

  const lastCorrectSubmissions = await Submission.aggregate([
    { $match: { correct: true } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$userId", lastSolveAt: { $first: "$createdAt" } } }
  ]);

  const lastSolveMap = new Map(lastCorrectSubmissions.map((item) => [item._id.toString(), item.lastSolveAt]));

  return res.json({
    success: true,
    leaderboard: users.map((user, index) => ({
      rank: index + 1,
      id: user._id,
      username: user.username,
      avatar: user.avatar,
      score: user.score,
      solved: user.solvedQuestions.length,
      wrongAttempts: user.wrongAttempts,
      hintsUsed: user.hintsUsed,
      submissionTime: lastSolveMap.get(user._id.toString()) || user.updatedAt
    }))
  });
});

module.exports = {
  getLeaderboard
};
