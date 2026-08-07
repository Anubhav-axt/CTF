const express = require("express");
const { body } = require("express-validator");
const {
  listQuestions,
  getQuestion,
  submitFlag,
  getHint,
  getDailyChallenge,
  validateQuestionId
} = require("../controllers/questionController");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/questions", requireAuth, listQuestions);
router.get("/questions/daily", requireAuth, getDailyChallenge);
router.get("/questions/:id", requireAuth, validateQuestionId, getQuestion);
router.post(
  "/questions/:id/submit",
  requireAuth,
  validateQuestionId,
  [body("flag").trim().matches(/^flag\{[a-zA-Z0-9_:-]+\}$/).withMessage("Use the flag{...} format")],
  validate,
  submitFlag
);
router.post("/questions/:id/hint", requireAuth, validateQuestionId, getHint);

module.exports = router;
