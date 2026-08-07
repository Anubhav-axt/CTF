const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },
    category: {
      type: String,
      required: true,
      enum: [
        "Web",
        "Linux",
        "OSINT",
        "Cryptography",
        "Networking",
        "Reverse Engineering",
        "Forensics",
        "Steganography",
        "JavaScript",
        "Miscellaneous"
      ]
    },
    difficulty: {
      type: String,
      required: true,
      enum: ["Easy", "Medium", "Hard"]
    },
    flag: {
      type: String,
      trim: true,
      select: false,
      deprecated: true
    },
    flagHash: {
      type: String,
      trim: true,
      select: false
    },
    hint: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    points: {
      type: Number,
      default: 100,
      min: 100,
      max: 100
    },
    attachments: [
      {
        label: {
          type: String,
          required: true,
          trim: true
        },
        url: {
          type: String,
          required: true,
          trim: true
        }
      }
    ],
    isDaily: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

questionSchema.methods.safeJSON = function safeJSON(user = null) {
  const solved = user ? user.solvedQuestions.some((id) => id.toString() === this._id.toString()) : false;
  const hinted = user ? user.hintedQuestions.some((id) => id.toString() === this._id.toString()) : false;

  return {
    id: this._id,
    title: this.title,
    slug: this.slug,
    description: this.description,
    category: this.category,
    difficulty: this.difficulty,
    points: this.points,
    attachments: this.attachments,
    isDaily: this.isDaily,
    status: solved ? "Solved" : "Open",
    solved,
    hinted,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model("Question", questionSchema);
