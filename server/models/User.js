const mongoose = require("mongoose");
const bcrypt = require("../utils/bcrypt");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      unique: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
    emailVerified: {
      type: Boolean,
      default: false
    },
    verificationOtpHash: {
      type: String,
      select: false
    },
    verificationOtpExpiresAt: {
      type: Date,
      select: false
    },
    resetOtpHash: {
      type: String,
      select: false
    },
    resetOtpExpiresAt: {
      type: Date,
      select: false
    },
    avatar: {
      type: String,
      default: ""
    },
    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 1000
    },
    wrongAttempts: {
      type: Number,
      default: 0,
      min: 0
    },
    hintsUsed: {
      type: Number,
      default: 0,
      min: 0
    },
    solvedQuestions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question"
      }
    ],
    hintedQuestions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question"
      }
    ],
    achievements: [
      {
        type: String,
        trim: true
      }
    ],
    dailyStreak: {
      type: Number,
      default: 0,
      min: 0
    },
    lastActiveAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.publicProfile = function publicProfile(rank = null) {
  const solvedCount = this.solvedQuestions ? this.solvedQuestions.length : 0;
  return {
    id: this._id,
    username: this.username,
    email: this.email,
    role: this.role,
    avatar: this.avatar,
    score: this.score,
    rank,
    wrongAttempts: this.wrongAttempts,
    hintsUsed: this.hintsUsed,
    solvedQuestions: this.solvedQuestions,
    solvedCount,
    achievements: this.achievements,
    dailyStreak: this.dailyStreak,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model("User", userSchema);
