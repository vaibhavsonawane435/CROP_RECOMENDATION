const express = require("express");
const router = express.Router();

const {
  sendOTP,
  verifyOTP,
  register,
  login,
  loginWithOTP,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
  logout,

} = require("../controllers/auth.controller");

const { protect } = require("../middleware/auth.middleware");

// ─── Validation middleware (inline using express-validator) ───────────────
const { body, validationResult } = require("express-validator");

const validate = (validations) => async (req, res, next) => {
  await Promise.all(validations.map((v) => v.run(req)));
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ─── Validation rules ─────────────────────────────────────────────────────

const phoneRule = body("phone")
  .optional()
  .matches(/^[6-9]\d{9}$/)
  .withMessage("Enter a valid 10-digit Indian mobile number");

const emailRule = body("email")
  .optional()
  .isEmail()
  .normalizeEmail()
  .withMessage("Enter a valid email address");

const passwordRule = body("password")
  .isLength({ min: 6 })
  .withMessage("Password must be at least 6 characters");

const otpRule = body("otp")
  .isLength({ min: 6, max: 6 })
  .isNumeric()
  .withMessage("OTP must be a 6-digit number");

// ─── PUBLIC ROUTES ────────────────────────────────────────────────────────

/**
 * @route  POST /api/auth/send-otp
 * @desc   Request an OTP (registration, login, password reset, email verify)
 * @access Public
 * @body   { phone | email, purpose }
 */
router.post(
  "/send-otp",
  validate([
    phoneRule,
    emailRule,
    body("purpose")
      .isIn(["phone_verification", "email_verification", "login", "password_reset"])
      .withMessage("Invalid purpose"),
  ]),
  sendOTP
);

/**
 * @route  POST /api/auth/verify-otp
 * @desc   Verify OTP (standalone — e.g. before showing reset password form)
 * @access Public
 * @body   { phone | email, otp, purpose }
 */
router.post(
  "/verify-otp",
  validate([phoneRule, emailRule, otpRule]),
  verifyOTP
);

/**
 * @route  POST /api/auth/register
 * @desc   Register new farmer / buyer
 * @access Public
 * @body   { name, phone, email?, password, otp, role?, district?, state?, lang? }
 */
router.post(
  "/register",
  validate([
    body("verificationToken").notEmpty().withMessage("Verification token is required"),
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    emailRule,
    passwordRule,
    body("role").optional().isIn(["farmer", "buyer"]).withMessage("Role must be farmer or buyer"),
    body("lang")
      .optional()
      .isIn(["en", "hi", "mr", "pa", "gu", "te", "ta", "kn", "bn", "or"])
      .withMessage("Invalid language code"),
  ]),
  register
);

/**
 * @route  POST /api/auth/login
 * @desc   Login with phone/email + password
 * @access Public
 * @body   { phone | email, password }
 */
router.post(
  "/login",
  validate([
    phoneRule,
    emailRule,
    passwordRule,
  ]),
  login
);

/**
 * @route  POST /api/auth/login-otp
 * @desc   Passwordless login with phone + OTP (for rural users)
 * @access Public
 * @body   { phone, otp }
 */
router.post(
  "/login-otp",
  validate([
    body("phone")
      .matches(/^[6-9]\d{9}$/)
      .withMessage("Enter a valid 10-digit Indian mobile number"),
    otpRule,
  ]),
  loginWithOTP
);

/**
 * @route  POST /api/auth/refresh-token
 * @desc   Get new access token using refresh token cookie
 * @access Public (uses httpOnly cookie)
 */
router.post("/refresh-token", refreshAccessToken);

/**
 * @route  POST /api/auth/forgot-password
 * @desc   Send OTP to reset password
 * @access Public
 * @body   { phone | email }
 */
router.post(
  "/forgot-password",
  validate([phoneRule, emailRule]),
  forgotPassword
);

/**
 * @route  POST /api/auth/reset-password
 * @desc   Reset password after OTP verification
 * @access Public
 * @body   { phone | email, otp, newPassword }
 */
router.post(
  "/reset-password",
  validate([
    phoneRule,
    emailRule,
    otpRule,
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("New password must be at least 6 characters"),
  ]),
  resetPassword
);

// ─── PROTECTED ROUTES ─────────────────────────────────────────────────────

/**
 * @route  GET /api/auth/me
 * @desc   Get current logged-in user + farm profile
 * @access Protected
 */
router.get("/me", protect, getMe);

/**
 * @route  POST /api/auth/logout
 * @desc   Logout (invalidates refresh token, clears cookie)
 * @access Protected
 */
router.post("/logout", protect, logout);

/**
 * @route  PATCH /api/auth/change-password
 * @desc   Change password (must know current password)
 * @access Protected
 * @body   { currentPassword, newPassword }
 */
router.patch(
  "/change-password",
  protect,
  validate([
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("New password must be at least 6 characters"),
  ]),
  changePassword
);

/**
 * @route  POST /api/auth/verify-email
 * @desc   Verify email address with OTP
 * @access Protected
 * @body   { email, otp }
 */
// router.post(
//   "/verify-email",
//   protect,
//   validate([emailRule, otpRule]),
//   verifyEmail
// );

module.exports = router;
