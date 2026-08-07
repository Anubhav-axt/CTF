const express = require("express");
const { body } = require("express-validator");
const {
  register,
  login,
  getProfile,
  updateProfile,
  resendVerification,
  verifyEmail,
  forgotPassword,
  resetPassword
} = require("../controllers/authController");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post(
  "/register",
  [
    body("username").trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_-]+$/).withMessage("Username must be 3-30 letters, numbers, underscores, or hyphens"),
    body("email").trim().isEmail().normalizeEmail(),
    body("password").isStrongPassword({ minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1 })
  ],
  validate,
  register
);

router.post(
  "/login",
  [
    body("email").trim().isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 })
  ],
  validate,
  login
);

router.get("/profile", requireAuth, getProfile);

router.put(
  "/profile",
  requireAuth,
  [
    body("username").optional().trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_-]+$/),
    body("avatar").optional().trim().isURL({ protocols: ["http", "https"], require_protocol: true })
  ],
  validate,
  updateProfile
);

router.post("/verify/resend", requireAuth, resendVerification);

router.post(
  "/verify/email",
  requireAuth,
  [body("otp").trim().isLength({ min: 6, max: 6 }).isNumeric()],
  validate,
  verifyEmail
);

router.post(
  "/forgot-password",
  [body("email").trim().isEmail().normalizeEmail()],
  validate,
  forgotPassword
);

router.post(
  "/reset-password",
  [
    body("email").trim().isEmail().normalizeEmail(),
    body("otp").trim().isLength({ min: 6, max: 6 }).isNumeric(),
    body("password").isStrongPassword({ minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1 })
  ],
  validate,
  resetPassword
);

module.exports = router;
