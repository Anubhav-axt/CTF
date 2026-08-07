const express = require("express");
const multer = require("multer");
const path = require("path");
const { body } = require("express-validator");
const {
  getDashboard,
  getUsers,
  getSubmissions,
  getQuestionsForAdmin,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  uploadAttachment,
  resetScores
} = require("../controllers/adminController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { validateQuestionId } = require("../controllers/questionController");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "..", "uploads")),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "text/plain",
      "application/json",
      "application/javascript",
      "text/javascript",
      "text/x-c",
      "application/octet-stream",
      "image/png",
      "image/jpeg"
    ];
    cb(null, allowed.includes(file.mimetype));
  }
});

const createQuestionValidators = () => [
  body("title").trim().isLength({ min: 3, max: 120 }),
  body("description").trim().isLength({ min: 12, max: 2000 }),
  body("category").isIn([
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
  ]),
  body("difficulty").isIn(["Easy", "Medium", "Hard"]),
  body("flag").trim().matches(/^flag\{[a-zA-Z0-9_:-]+\}$/),
  body("hint").trim().isLength({ min: 8, max: 500 }),
  body("attachments").optional().isArray(),
  body("isDaily").optional().isBoolean()
];

const updateQuestionValidators = () => createQuestionValidators().map((rule) => rule.optional());

router.use("/admin", requireAuth, requireAdmin);

router.get("/admin/dashboard", getDashboard);
router.get("/admin/users", getUsers);
router.get("/admin/submissions", getSubmissions);
router.get("/admin/questions", getQuestionsForAdmin);
router.post("/admin/questions", createQuestionValidators(), validate, createQuestion);
router.put("/admin/questions/:id", validateQuestionId, updateQuestionValidators(), validate, updateQuestion);
router.delete("/admin/questions/:id", validateQuestionId, deleteQuestion);
router.post("/admin/questions/:id/upload", validateQuestionId, upload.single("file"), uploadAttachment);
router.post("/admin/reset-scores", resetScores);

module.exports = router;
