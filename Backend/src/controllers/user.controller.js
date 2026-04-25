const User = require("../models/user.model");
const Farm = require("../models/farm.model");

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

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
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
});

// ─────────────────────────────────────────────────────────────────────────────
// FARMER / BUYER — OWN PROFILE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/users/me
 * Get own profile with farm details
 * Access: farmer | buyer | admin
 */
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("farmProfile");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      user: {
        ...sanitizeUser(user),
        farmProfile: user.farmProfile || null,
      },
    });
  } catch (error) {
    console.error("getMyProfile error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/users/me
 * Update own profile (name, email, district, state, lang, profilePic)
 * Fields NOT updatable here: phone, role, password (use /auth/change-password)
 * Access: farmer | buyer | admin
 */
const updateMyProfile = async (req, res) => {
  try {
    // Whitelist updatable fields — never allow role/phone/password from here
    const allowed = ["name", "email", "district", "state", "lang", "profilePic"];
    const updates = {};

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    // If email is being changed, mark it unverified again
    if (updates.email && updates.email !== req.user.email) {
      updates.isEmailVerified = false;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("farmProfile");

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        ...sanitizeUser(user),
        farmProfile: user.farmProfile || null,
      },
    });
  } catch (error) {
    console.error("updateMyProfile error:", error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(409).json({ success: false, message: `${field} is already in use` });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * DELETE /api/users/me
 * Soft-delete own account (sets isActive = false)
 * Access: farmer | buyer
 */
const deactivateMyAccount = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      isActive: false,
      refreshToken: null,
    });

    res.clearCookie("refreshToken");

    return res.status(200).json({
      success: true,
      message: "Account deactivated. Contact support to reactivate.",
    });
  } catch (error) {
    console.error("deactivateMyAccount error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC — FARMER DIRECTORY
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/users/farmers
 * Public list of farmers (for buyers to browse)
 * Supports: ?state=Maharashtra&district=Pune&page=1&limit=20&crop=wheat
 * Access: Public (optionalAuth shows extra details if logged in)
 */
const listFarmers = async (req, res) => {
  try {
    const { state, district, crop, page = 1, limit = 20 } = req.query;

    // Build base query — only active, verified farmers
    const userQuery = { role: "farmer", isActive: true, isPhoneVerified: true };
    if (state) userQuery.state = new RegExp(state, "i");
    if (district) userQuery.district = new RegExp(district, "i");

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // If crop filter is applied we need to join through Farm
    let farmerIds = null;
    if (crop) {
      const farms = await Farm.find({
        cropType: { $elemMatch: { $regex: new RegExp(crop, "i") } },
      }).select("owner");
      farmerIds = farms.map((f) => f.owner);
      userQuery._id = { $in: farmerIds };
    }

    const [farmers, total] = await Promise.all([
      User.find(userQuery)
        .select("name district state lang profilePic createdAt")
        .populate({
          path: "farmProfile",
          select: "landSize cropType soilType irrigationType",
        })
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 }),
      User.countDocuments(userQuery),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      farmers,
    });
  } catch (error) {
    console.error("listFarmers error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/users/farmers/:id
 * Get a single farmer's public profile
 * Access: Public
 */
const getFarmerById = async (req, res) => {
  try {
    const farmer = await User.findOne({
      _id: req.params.id,
      role: "farmer",
      isActive: true,
    })
      .select("name district state lang profilePic createdAt")
      .populate({
        path: "farmProfile",
        select: "farmName landSize cropType soilType irrigationType address",
      });

    if (!farmer) {
      return res.status(404).json({ success: false, message: "Farmer not found" });
    }

    return res.status(200).json({ success: true, farmer });
  } catch (error) {
    console.error("getFarmerById error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/users
 * List all users with filters + pagination
 * Access: admin only
 * Query: ?role=farmer&state=UP&isActive=true&page=1&limit=20&search=ravi
 */
const getAllUsers = async (req, res) => {
  try {
    const {
      role,
      state,
      district,
      isActive,
      isPhoneVerified,
      search,
      page = 1,
      limit = 20,
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const query = {};

    if (role) query.role = role;
    if (state) query.state = new RegExp(state, "i");
    if (district) query.district = new RegExp(district, "i");
    if (isActive !== undefined) query.isActive = isActive === "true";
    if (isPhoneVerified !== undefined) query.isPhoneVerified = isPhoneVerified === "true";

    if (search) {
      query.$or = [
        { name: new RegExp(search, "i") },
        { phone: new RegExp(search, "i") },
        { email: new RegExp(search, "i") },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === "asc" ? 1 : -1;

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-refreshToken -passwordResetToken -passwordResetExpires")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      users,
    });
  } catch (error) {
    console.error("getAllUsers error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/users/:id
 * Get any single user by ID with their farm profile
 * Access: admin only
 */
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-refreshToken -passwordResetToken -passwordResetExpires")
      .populate("farmProfile");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("getUserById error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/users/:id
 * Admin update any user (including role, isActive)
 * Access: admin only
 */
const adminUpdateUser = async (req, res) => {
  try {
    const allowed = ["name", "email", "role", "district", "state", "lang", "isActive"];
    const updates = {};

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-refreshToken -password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    console.error("adminUpdateUser error:", error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(409).json({ success: false, message: `${field} is already in use` });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * DELETE /api/users/:id
 * Hard delete a user and their farm profile
 * Access: admin only
 */
const adminDeleteUser = async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Delete farm profile + user in parallel
    await Promise.all([
      Farm.findOneAndDelete({ owner: req.params.id }),
      User.findByIdAndDelete(req.params.id),
    ]);

    return res.status(200).json({
      success: true,
      message: `User "${user.name}" and their farm profile deleted permanently`,
    });
  } catch (error) {
    console.error("adminDeleteUser error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/users/:id/toggle-active
 * Admin activate / deactivate a user account
 * Access: admin only
 */
const toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "Cannot deactivate your own account" });
    }

    user.isActive = !user.isActive;

    // If deactivating, also invalidate their session
    if (!user.isActive) {
      user.refreshToken = null;
    }

    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: `User account ${user.isActive ? "activated" : "deactivated"} successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error("toggleUserActive error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/users/stats/summary
 * Admin dashboard stats
 * Access: admin only
 */
const getUserStats = async (req, res) => {
  try {
    const [total, farmers, buyers, admins, active, verified, thisMonth] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "farmer" }),
      User.countDocuments({ role: "buyer" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isPhoneVerified: true }),
      User.countDocuments({
        createdAt: { $gte: new Date(new Date().setDate(1)) }, // 1st of current month
      }),
    ]);

    // Top 5 states by farmer count
    const topStates = await User.aggregate([
      { $match: { role: "farmer", isActive: true, state: { $ne: null } } },
      { $group: { _id: "$state", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        total,
        byRole: { farmers, buyers, admins },
        active,
        inactive: total - active,
        phoneVerified: verified,
        newThisMonth: thisMonth,
        topStates,
      },
    });
  } catch (error) {
    console.error("getUserStats error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  // Own profile
  getMyProfile,
  updateMyProfile,
  deactivateMyAccount,
  // Public
  listFarmers,
  getFarmerById,
  // Admin
  getAllUsers,
  getUserById,
  adminUpdateUser,
  adminDeleteUser,
  toggleUserActive,
  getUserStats,
};
