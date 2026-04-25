const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

// ─── protect ──────────────────────────────────────────────────────────────
/**
 * Verifies the Bearer JWT from Authorization header.
 * Attaches the full user document to req.user.
 *
 * Usage: router.get('/profile', protect, controller)
 */
const protect = async (req, res, next) => {
  try {
    // 1. Extract token
    let token;

    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.accessToken) {
      // Optional: also accept from cookie
      token = req.cookies.accessToken;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    // 2. Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Token expired. Please refresh your session.",
          code: "TOKEN_EXPIRED",
        });
      }
      return res.status(401).json({
        success: false,
        message: "Invalid token.",
        code: "TOKEN_INVALID",
      });
    }

    // 3. Check user still exists
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User belonging to this token no longer exists.",
      });
    }

    // 4. Check if user account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact support.",
      });
    }

    // 5. Check if password was changed after token was issued
    if (user.passwordChangedAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: "Password was recently changed. Please log in again.",
      });
    }

    // 6. Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("protect middleware error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── restrictTo ───────────────────────────────────────────────────────────
/**
 * Role-based access control.
 * Must be used AFTER protect.
 *
 * Usage: router.delete('/user/:id', protect, restrictTo('admin'), controller)
 *
 * @param  {...string} roles - Allowed roles e.g. 'admin', 'farmer', 'buyer'
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action is restricted to: ${roles.join(", ")}`,
      });
    }
    next();
  };
};

// ─── optionalAuth ─────────────────────────────────────────────────────────
/**
 * Tries to authenticate but does NOT block if no token is present.
 * Useful for public routes that show different data to logged-in users.
 *
 * Usage: router.get('/posts', optionalAuth, controller)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.id);
      req.user = user || null;
    } catch {
      req.user = null;
    }

    next();
  } catch (error) {
    console.error("optionalAuth error:", error);
    next(); // never block the request
  }
};

// ─── verifyPhoneVerified ──────────────────────────────────────────────────
/**
 * Ensures the logged-in user has a verified phone number.
 * Must be used AFTER protect.
 */
const verifyPhoneVerified = (req, res, next) => {
  if (!req.user.isPhoneVerified) {
    return res.status(403).json({
      success: false,
      message: "Phone number not verified. Please complete phone verification.",
      code: "PHONE_NOT_VERIFIED",
    });
  }
  next();
};

// ─── verifySelf ───────────────────────────────────────────────────────────
/**
 * Ensures the logged-in user is accessing their own resource
 * OR is an admin. Requires the route param to be :userId.
 *
 * Usage: router.patch('/user/:userId', protect, verifySelf, controller)
 */
const verifySelf = (req, res, next) => {
  const targetId = req.params.userId || req.params.id;

  if (req.user.role === "admin") return next();

  if (!targetId || req.user._id.toString() !== targetId.toString()) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to perform this action on another user's account.",
    });
  }

  next();
};

module.exports = {
  protect,
  restrictTo,
  optionalAuth,
  verifyPhoneVerified,
  verifySelf,
};
