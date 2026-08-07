const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
      index: true
    },
    submittedFlagHash: {
      type: String,
      required: true,
      trim: true,
      select: false
    },
    correct: {
      type: Boolean,
      required: true,
      index: true
    },
    usedHint: {
      type: Boolean,
      default: false
    },
    scoreDelta: {
      type: Number,
      required: true
    }
  },
  { timestamps: true }
);

submissionSchema.index({ userId: 1, questionId: 1, correct: 1 });

module.exports = mongoose.model("Submission", submissionSchema);
