const User = require("../models/User");
const Submission = require("../models/Submission");
const Question = require("../models/Question");
const signToken = require("../utils/token");
const asyncHandler = require("../utils/asyncHandler");
const { computeAchievements, levelFromScore } = require("../utils/achievements");
const { createOtp, hashOtp, compareOtp, otpExpiry } = require("../utils/otp");

const getRankForUser = async (userId) => {
  const users = await User.find({ role: "user" }).sort({ score: -1, updatedAt: 1 }).select("_id");
  const index = users.findIndex((user) => user._id.toString() === userId.toString());
  return index === -1 ? null : index + 1;
};

const createSessionPayload = async (user) => {
  const rank = await getRankForUser(user._id);
  return {
    token: signToken(user),
    user: {
      ...user.publicProfile(rank),
      emailVerified: user.emailVerified,
      xp: levelFromScore(user.score)
    }
  };
};

const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  const existing = await User.findOne({ $or: [{ email }, { username }] });

  if (existing) {
    return res.status(409).json({ success: false, message: "Username or email is already registered" });
  }

  const otp = createOtp();
  const user = await User.create({
    username,
    email,
    password,
    avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(username)}`,
    verificationOtpHash: await hashOtp(otp),
    verificationOtpExpiresAt: otpExpiry()
  });

  const payload = await createSessionPayload(user);
  return res.status(201).json({
    success: true,
    message: "Registered successfully",
    devOtp: process.env.NODE_ENV === "production" ? undefined : otp,
    ...payload
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  user.lastActiveAt = new Date();
  await user.save();

  const payload = await createSessionPayload(user);
  return res.json({ success: true, message: "Logged in", ...payload });
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate("solvedQuestions", "title category difficulty points createdAt");
  const rank = await getRankForUser(user._id);
  const recentActivity = await Submission.find({ userId: user._id })
    .populate("questionId", "title category")
    .sort({ createdAt: -1 })
    .limit(8);

  const totalQuestions = await Question.countDocuments();
  const solvedQuestions = user.solvedQuestions || [];
  const achievements = computeAchievements(user, solvedQuestions);

  if (achievements.length !== user.achievements.length) {
    user.achievements = achievements;
    await user.save();
  }

  return res.json({
    success: true,
    user: {
      ...user.publicProfile(rank),
      emailVerified: user.emailVerified,
      xp: levelFromScore(user.score),
      completionPercentage: totalQuestions ? Math.round((solvedQuestions.length / totalQuestions) * 100) : 0,
      recentActivity
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { username, avatar } = req.body;
  const user = await User.findById(req.user._id);

  if (username && username !== user.username) {
    const duplicate = await User.findOne({ username, _id: { $ne: user._id } });
    if (duplicate) {
      return res.status(409).json({ success: false, message: "Username is already taken" });
    }
    user.username = username;
  }

  if (avatar) user.avatar = avatar;
  await user.save();

  const payload = await createSessionPayload(user);
  return res.json({ success: true, message: "Profile updated", user: payload.user });
});

const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+verificationOtpHash +verificationOtpExpiresAt");

  if (user.emailVerified) {
    return res.json({ success: true, message: "Email is already verified" });
  }

  const otp = createOtp();
  user.verificationOtpHash = await hashOtp(otp);
  user.verificationOtpExpiresAt = otpExpiry();
  await user.save();

  return res.json({
    success: true,
    message: "Verification code generated",
    devOtp: process.env.NODE_ENV === "production" ? undefined : otp
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  const user = await User.findById(req.user._id).select("+verificationOtpHash +verificationOtpExpiresAt");

  if (!user.verificationOtpHash || user.verificationOtpExpiresAt < new Date()) {
    return res.status(400).json({ success: false, message: "Verification code expired" });
  }

  if (!(await compareOtp(otp, user.verificationOtpHash))) {
    return res.status(400).json({ success: false, message: "Invalid verification code" });
  }

  user.emailVerified = true;
  user.verificationOtpHash = undefined;
  user.verificationOtpExpiresAt = undefined;
  await user.save();

  return res.json({ success: true, message: "Email verified" });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select("+resetOtpHash +resetOtpExpiresAt");

  if (!user) {
    return res.json({ success: true, message: "If the email exists, a reset code was generated" });
  }

  const otp = createOtp();
  user.resetOtpHash = await hashOtp(otp);
  user.resetOtpExpiresAt = otpExpiry();
  await user.save();

  return res.json({
    success: true,
    message: "Password reset code generated",
    devOtp: process.env.NODE_ENV === "production" ? undefined : otp
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, password } = req.body;
  const user = await User.findOne({ email }).select("+password +resetOtpHash +resetOtpExpiresAt");

  if (!user || !user.resetOtpHash || user.resetOtpExpiresAt < new Date()) {
    return res.status(400).json({ success: false, message: "Reset code expired" });
  }

  if (!(await compareOtp(otp, user.resetOtpHash))) {
    return res.status(400).json({ success: false, message: "Invalid reset code" });
  }

  user.password = password;
  user.resetOtpHash = undefined;
  user.resetOtpExpiresAt = undefined;
  await user.save();

  return res.json({ success: true, message: "Password updated" });
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  resendVerification,
  verifyEmail,
  forgotPassword,
  resetPassword
};
