const otpGenerator = require("otp-generator");
const crypto = require("crypto");
const User = require("../models/user.model");
const Farm = require("../models/farm.model");
const OTP = require("../models/otp.model");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  sendRefreshCookie,
} = require("../utils/tokenHelper");

// ─── Helpers ──────────────────────────────────────────────────────────────
const generateOTP = () =>
  otpGenerator.generate(6, {
    digits: true,
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });

const dispatchOTP = async ({ phone, email, otp, purpose }) => {
  // TODO: replace with Twilio / MSG91 / SendGrid
  if (phone) console.log(`[SMS] → ${phone} | OTP: ${otp} | ${purpose}`);
  if (email) console.log(`[EMAIL] → ${email} | OTP: ${otp} | ${purpose}`);
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  district: user.district,
  state: user.state,
  lang: user.lang,
  isPhoneVerified: user.isPhoneVerified,
  isEmailVerified: user.isEmailVerified,
  profilePic: user.profilePic,
  createdAt: user.createdAt,
});

// ─────────────────────────────────────────────────────────────────────────────
// REGISTRATION FLOW
//
//  Screen 1: User enters phone number
//    POST /auth/send-otp  { phone, purpose: "phone_verification" }
//    → OTP generated, saved to DB, sent via SMS
//
//  Screen 2: User enters OTP received on phone
//    POST /auth/verify-otp  { phone, otp, purpose: "phone_verification" }
//    → Server verifies OTP, returns verificationToken (15 min TTL)
//    → Frontend stores verificationToken in memory
//
//  Screen 3: User fills registration form (name, password, etc.)
//    POST /auth/register  { verificationToken, name, password, ... }
//    → Server looks up verificationToken, finds phone, creates User + Farm
//    → Returns JWT tokens
// ─────────────────────────────────────────────────────────────────────────────

// STEP 1 — Send OTP
const sendOTP = async (req, res) => {
  try {
    const { phone, email, purpose = "phone_verification" } = req.body;
    if (!phone && !email)
      return res.status(400).json({ success: false, message: "Phone or email is required" });

    const contactType = phone ? "phone" : "email";
    const contact = phone || email;

    // Block if phone already registered (only for registration)
    if (purpose === "phone_verification" && phone) {
      const exists = await User.findOne({ phone, isPhoneVerified: true });
      if (exists)
        return res.status(409).json({
          success: false,
          message: "Phone already registered. Please login.",
        });
    }

    // Rate limit: 3 OTPs per 10 min
    const recent = await OTP.countDocuments({
      [contactType]: contact,
      purpose,
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    });
    if (recent >= 3)
      return res.status(429).json({
        success: false,
        message: "Too many OTP requests. Wait 10 minutes.",
      });

    await OTP.invalidatePrevious(contact, contactType, purpose);
    const otp = generateOTP();
    await OTP.create({ [contactType]: contact, otp, purpose });
    await dispatchOTP({ phone, email, otp, purpose });

    return res.status(200).json({
      success: true,
      message: `OTP sent to your ${contactType}. Valid for 5 minutes.`,
      ...(process.env.NODE_ENV === "development" && { otp }),
    });
  } catch (err) {
    console.error("sendOTP:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// STEP 2 — Verify OTP → returns verificationToken
const verifyOTP = async (req, res) => {
  try {
    const { phone, email, otp, purpose } = req.body;
    if (!phone && !email)
      return res.status(400).json({ success: false, message: "Phone or email is required" });

    const contactType = phone ? "phone" : "email";
    const contact = phone || email;

    const otpDoc = await OTP.findValidOTP(contact, contactType, purpose);
    if (!otpDoc)
      return res.status(400).json({
        success: false,
        message: "OTP expired or not found. Request a new OTP.",
      });

    otpDoc.attempts += 1;
    if (otpDoc.attempts > 5) {
      otpDoc.isUsed = true;
      await otpDoc.save();
      return res.status(400).json({
        success: false,
        message: "Too many attempts. Request a new OTP.",
      });
    }

    if (otpDoc.otp !== otp) {
      await otpDoc.save();
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${5 - otpDoc.attempts} attempt(s) left.`,
      });
    }

    // Generate verificationToken (proof of verified phone)
    const verificationToken = await otpDoc.markVerified();

    // Update verified flag on existing users
    if (purpose === "phone_verification" && phone)
      await User.findOneAndUpdate({ phone }, { isPhoneVerified: true });
    if (purpose === "email_verification" && email)
      await User.findOneAndUpdate({ email }, { isEmailVerified: true });

    return res.status(200).json({
      success: true,
      message: "OTP verified",
      verificationToken,  // ← frontend stores this, sends in /register
      expiresInMinutes: 15,
    });
  } catch (err) {
    console.error("verifyOTP:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// STEP 3 — Register (no OTP here — just verificationToken)
const register = async (req, res) => {
  try {
    const { verificationToken, name, password, role = "farmer", district, state, lang = "en", email } = req.body;

    if (!verificationToken)
      return res.status(400).json({
        success: false,
        message: "Phone verification required. Verify your phone first.",
        code: "VERIFICATION_REQUIRED",
      });

    if (!name || !password)
      return res.status(400).json({ success: false, message: "Name and password are required" });

    // Lookup the verificationToken
    const otpDoc = await OTP.findByVerificationToken(verificationToken);
    if (!otpDoc)
      return res.status(400).json({
        success: false,
        message: "Verification session expired. Please verify your phone again.",
        code: "VERIFICATION_EXPIRED",
      });

    const phone = otpDoc.phone;

    const existing = await User.findOne({ $or: [{ phone }, ...(email ? [{ email }] : [])] });
    if (existing) {
      const field = existing.phone === phone ? "Phone" : "Email";
      return res.status(409).json({ success: false, message: `${field} already registered` });
    }

    const user = await User.create({
      name, phone, email: email || undefined,
      password, role, district, state, lang, isPhoneVerified: true,
    });

    // Auto-create blank farm profile
    await Farm.create({ owner: user._id, landSize: { value: 0, unit: "acres" } });

    // Consume the verificationToken so it can't be reused
    otpDoc.verificationToken = null;
    otpDoc.verificationTokenExpires = null;
    await otpDoc.save();

    const accessToken = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendRefreshCookie(res, refreshToken);

    return res.status(201).json({
      success: true,
      message: "Registration successful! Welcome to Farmer Connect.",
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("register:", err);
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      return res.status(409).json({ success: false, message: `${field} already in use` });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Login with password
const login = async (req, res) => {
  try {
    const { phone, email, password } = req.body;
    if (!password || (!phone && !email))
      return res.status(400).json({ success: false, message: "Credentials required" });

    const query = phone ? { phone } : { email };
    const user = await User.findOne(query).select("+password +refreshToken");
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: "Invalid credentials" });

    if (!user.isActive)
      return res.status(403).json({ success: false, message: "Account deactivated. Contact support." });

    const accessToken = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    sendRefreshCookie(res, refreshToken);

    return res.status(200).json({ success: true, message: "Login successful", accessToken, user: sanitizeUser(user) });
  } catch (err) {
    console.error("login:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Passwordless OTP login (for rural farmers)
const loginWithOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body;
    const otpDoc = await OTP.findValidOTP(phone, "phone", "login");
    if (!otpDoc || otpDoc.otp !== otp)
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });

    const user = await User.findOne({ phone }).select("+refreshToken");
    if (!user)
      return res.status(404).json({ success: false, message: "No account found. Please register." });
    if (!user.isActive)
      return res.status(403).json({ success: false, message: "Account deactivated" });

    otpDoc.isUsed = true;
    await otpDoc.save();

    const accessToken = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    sendRefreshCookie(res, refreshToken);

    return res.status(200).json({ success: true, message: "Login successful", accessToken, user: sanitizeUser(user) });
  } catch (err) {
    console.error("loginWithOTP:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Refresh access token
const refreshAccessToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token)
      return res.status(401).json({ success: false, message: "No refresh token" });

    let decoded;
    try { decoded = verifyRefreshToken(token); }
    catch { return res.status(401).json({ success: false, message: "Invalid or expired refresh token" }); }

    const user = await User.findById(decoded.id).select("+refreshToken");
    if (!user || user.refreshToken !== token)
      return res.status(401).json({ success: false, message: "Token mismatch. Login again." });

    const newAccess = signAccessToken(user._id);
    const newRefresh = signRefreshToken(user._id);
    user.refreshToken = newRefresh;
    await user.save({ validateBeforeSave: false });
    sendRefreshCookie(res, newRefresh);

    return res.status(200).json({ success: true, accessToken: newAccess });
  } catch (err) {
    console.error("refreshAccessToken:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { phone, email } = req.body;
    const contact = phone || email;
    const contactType = phone ? "phone" : "email";
    const user = await User.findOne(phone ? { phone } : { email });

    // Always 200 to prevent user enumeration
    if (!user)
      return res.status(200).json({ success: true, message: "If account exists, OTP sent." });

    await OTP.invalidatePrevious(contact, contactType, "password_reset");
    const otp = generateOTP();
    await OTP.create({ [contactType]: contact, otp, purpose: "password_reset" });
    await dispatchOTP({ phone, email, otp, purpose: "password_reset" });

    return res.status(200).json({
      success: true,
      message: "OTP sent for password reset",
      ...(process.env.NODE_ENV === "development" && { otp }),
    });
  } catch (err) {
    console.error("forgotPassword:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { phone, email, otp, newPassword } = req.body;
    const contactType = phone ? "phone" : "email";
    const contact = phone || email;

    const otpDoc = await OTP.findValidOTP(contact, contactType, "password_reset");
    if (!otpDoc || otpDoc.otp !== otp)
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });

    const user = await User.findOne(phone ? { phone } : { email });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    user.password = newPassword;
    user.refreshToken = null;
    await user.save();
    otpDoc.isUsed = true;
    await otpDoc.save();
    res.clearCookie("refreshToken");

    return res.status(200).json({ success: true, message: "Password reset. Please login." });
  } catch (err) {
    console.error("resetPassword:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Change password (authenticated)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.comparePassword(currentPassword)))
      return res.status(401).json({ success: false, message: "Current password incorrect" });
    user.password = newPassword;
    await user.save();
    return res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    console.error("changePassword:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Get current user
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("farmProfile");
    return res.status(200).json({ success: true, user: { ...sanitizeUser(user), farmProfile: user.farmProfile } });
  } catch (err) {
    console.error("getMe:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Logout
const logout = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    res.clearCookie("refreshToken");
    return res.status(200).json({ success: true, message: "Logged out" });
  } catch (err) {
    console.error("logout:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  sendOTP, verifyOTP, register, login, loginWithOTP,
  refreshAccessToken, forgotPassword, resetPassword,
  changePassword, getMe, logout,
};
