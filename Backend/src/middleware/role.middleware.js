const Farm = require("../models/farm.model");

// ─────────────────────────────────────────────────────────────────────────────
// ROLE-BASED ACCESS CONTROL
// ─────────────────────────────────────────────────────────────────────────────

/**
 * restrictTo(...roles)
 * Block any user whose role is NOT in the allowed list.
 * Must always be used AFTER protect middleware.
 *
 * Usage:
 *   router.delete('/users/:id', protect, restrictTo('admin'), deleteUser)
 *   router.post('/farms',       protect, restrictTo('farmer'), createFarm)
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires one of the following roles: ${roles.join(", ")}. Your role: ${req.user.role}`,
      });
    }

    next();
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// SHORTHAND ROLE GUARDS (cleaner route definitions)
// ─────────────────────────────────────────────────────────────────────────────

/** Only farmers */
const farmerOnly = restrictTo("farmer");

/** Only buyers */
const buyerOnly = restrictTo("buyer");

/** Only admins */
const adminOnly = restrictTo("admin");

/** Farmers and admins (e.g. farm data) */
const farmerOrAdmin = restrictTo("farmer", "admin");

/** Buyers and admins (e.g. market listings) */
const buyerOrAdmin = restrictTo("buyer", "admin");

/** Any authenticated user regardless of role */
const anyRole = restrictTo("farmer", "buyer", "admin");

// ─────────────────────────────────────────────────────────────────────────────
// OWNERSHIP GUARDS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * isSelf
 * Ensures req.user is operating on their own account.
 * Route must have :userId or :id param matching the user's own _id.
 * Admins bypass this check.
 *
 * Usage:
 *   router.patch('/users/:userId', protect, isSelf, updateUser)
 */
const isSelf = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }

  const targetId = req.params.userId || req.params.id;

  // Admins can operate on any user
  if (req.user.role === "admin") return next();

  if (!targetId || req.user._id.toString() !== targetId.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only modify your own account",
    });
  }

  next();
};

/**
 * isFarmOwner
 * Ensures the logged-in farmer owns the farm in :farmId param.
 * Admins bypass this check.
 * Attaches the farm document to req.farm.
 *
 * Usage:
 *   router.patch('/farms/:farmId', protect, isFarmOwner, updateFarm)
 */
const isFarmOwner = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const farmId = req.params.farmId || req.params.id;

    if (!farmId) {
      return res.status(400).json({ success: false, message: "Farm ID is required" });
    }

    const farm = await Farm.findById(farmId);

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm not found" });
    }

    // Admins can access any farm
    if (req.user.role === "admin") {
      req.farm = farm;
      return next();
    }

    if (farm.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You do not own this farm",
      });
    }

    req.farm = farm; // attach for downstream use
    next();
  } catch (error) {
    console.error("isFarmOwner error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// VERIFICATION GUARDS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * requirePhoneVerified
 * Blocks access if the logged-in user has not verified their phone.
 * Must be used AFTER protect.
 *
 * Usage:
 *   router.post('/equipment', protect, requirePhoneVerified, createEquipment)
 */
const requirePhoneVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }

  if (!req.user.isPhoneVerified) {
    return res.status(403).json({
      success: false,
      message: "Phone verification required. Please verify your mobile number first.",
      code: "PHONE_NOT_VERIFIED",
    });
  }

  next();
};

/**
 * requireEmailVerified
 * Blocks access if the logged-in user has not verified their email.
 * Must be used AFTER protect.
 */
const requireEmailVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }

  if (!req.user.isEmailVerified) {
    return res.status(403).json({
      success: false,
      message: "Email verification required. Please verify your email address first.",
      code: "EMAIL_NOT_VERIFIED",
    });
  }

  next();
};

/**
 * requireVerifiedFarm
 * Blocks access if the farmer's farm profile is not yet admin-verified.
 * Useful for sensitive actions (land sales, equipment renting).
 * Must be used AFTER protect.
 */
const requireVerifiedFarm = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    // Only applies to farmers — buyers/admins pass through
    if (req.user.role !== "farmer") return next();

    const farm = await Farm.findOne({ owner: req.user._id });

    if (!farm) {
      return res.status(403).json({
        success: false,
        message: "Please complete your farm profile setup first.",
        code: "NO_FARM_PROFILE",
      });
    }

    if (!farm.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Your farm profile is pending admin verification. You will be notified once approved.",
        code: "FARM_NOT_VERIFIED",
      });
    }

    req.farm = farm;
    next();
  } catch (error) {
    console.error("requireVerifiedFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  // Flexible
  restrictTo,
  // Shorthand role guards
  farmerOnly,
  buyerOnly,
  adminOnly,
  farmerOrAdmin,
  buyerOrAdmin,
  anyRole,
  // Ownership
  isSelf,
  isFarmOwner,
  // Verification
  requirePhoneVerified,
  requireEmailVerified,
  requireVerifiedFarm,
};
