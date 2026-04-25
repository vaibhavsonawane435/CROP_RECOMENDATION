const Farm = require("../models/farm.model");
const User = require("../models/user.model");

// ─────────────────────────────────────────────────────────────────────────────
// FARMER — OWN FARM PROFILE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/farms/my
 * Get the logged-in farmer's own farm profile
 * Access: farmer
 */
const getMyFarm = async (req, res) => {
  try {
    const farm = await Farm.findOne({ owner: req.user._id }).populate(
      "owner",
      "name phone district state lang profilePic"
    );

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm profile not found. Please complete your farm setup.",
      });
    }

    return res.status(200).json({ success: true, farm });
  } catch (error) {
    console.error("getMyFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * POST /api/farms/my
 * Create farm profile (only if one doesn't exist yet)
 * Normally auto-created on registration — this is a fallback
 * Access: farmer
 */
const createMyFarm = async (req, res) => {
  try {
    const existing = await Farm.findOne({ owner: req.user._id });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Farm profile already exists. Use PATCH /farms/my to update it.",
      });
    }

    const {
      farmName,
      landSize,
      cropType,
      soilType,
      irrigationType,
      location,
      address,
      notes,
    } = req.body;

    if (!landSize?.value) {
      return res.status(400).json({ success: false, message: "Land size is required" });
    }

    const farm = await Farm.create({
      owner: req.user._id,
      farmName,
      landSize,
      cropType: cropType || [],
      soilType: soilType || "alluvial",
      irrigationType: irrigationType || "rain_fed",
      location,
      address,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Farm profile created successfully",
      farm,
    });
  } catch (error) {
    console.error("createMyFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/farms/my
 * Update the logged-in farmer's own farm profile
 * Supports partial updates — only send fields you want to change
 * Access: farmer
 */
const updateMyFarm = async (req, res) => {
  try {
    const allowed = [
      "farmName",
      "landSize",
      "cropType",
      "soilType",
      "irrigationType",
      "location",
      "address",
      "notes",
    ];

    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No valid fields provided for update" });
    }

    const farm = await Farm.findOneAndUpdate(
      { owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("owner", "name phone district state");

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm profile not found. Please create one first.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Farm profile updated successfully",
      farm,
    });
  } catch (error) {
    console.error("updateMyFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/farms/my/crops
 * Add or remove crops from cropType array
 * Body: { action: "add" | "remove", crops: ["wheat", "rice"] }
 * Access: farmer
 */
const manageCrops = async (req, res) => {
  try {
    const { action, crops } = req.body;

    if (!action || !crops || !Array.isArray(crops) || crops.length === 0) {
      return res.status(400).json({
        success: false,
        message: "action ('add' or 'remove') and crops array are required",
      });
    }

    if (!["add", "remove"].includes(action)) {
      return res.status(400).json({ success: false, message: "action must be 'add' or 'remove'" });
    }

    const update =
      action === "add"
        ? { $addToSet: { cropType: { $each: crops } } }  // addToSet avoids duplicates
        : { $pull: { cropType: { $in: crops } } };

    const farm = await Farm.findOneAndUpdate({ owner: req.user._id }, update, { new: true });

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm profile not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Crops ${action === "add" ? "added" : "removed"} successfully`,
      cropType: farm.cropType,
    });
  } catch (error) {
    console.error("manageCrops error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/farms/my/location
 * Update farm GPS coordinates
 * Body: { longitude, latitude }
 * Access: farmer
 */
const updateFarmLocation = async (req, res) => {
  try {
    const { longitude, latitude } = req.body;

    if (longitude === undefined || latitude === undefined) {
      return res.status(400).json({ success: false, message: "longitude and latitude are required" });
    }

    if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
      return res.status(400).json({ success: false, message: "Invalid coordinates" });
    }

    const farm = await Farm.findOneAndUpdate(
      { owner: req.user._id },
      { $set: { location: { type: "Point", coordinates: [longitude, latitude] } } },
      { new: true }
    );

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm profile not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Farm location updated",
      location: farm.location,
    });
  } catch (error) {
    console.error("updateFarmLocation error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC — BROWSE FARMS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/farms
 * Browse all farms (public)
 * Query: ?state=MH&district=Pune&soilType=black_cotton&crop=cotton&page=1&limit=20
 * Access: Public
 */
const listFarms = async (req, res) => {
  try {
    const {
      state,
      district,
      soilType,
      irrigationType,
      crop,
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    if (soilType) query.soilType = soilType;
    if (irrigationType) query.irrigationType = irrigationType;
    if (crop) query.cropType = { $elemMatch: { $regex: new RegExp(crop, "i") } };

    // Filter by owner's state/district via a $lookup (handled via populate + filter below)
    // For state/district filters we first find matching user IDs
    if (state || district) {
      const userQuery = { role: "farmer", isActive: true };
      if (state) userQuery.state = new RegExp(state, "i");
      if (district) userQuery.district = new RegExp(district, "i");
      const matchingUsers = await User.find(userQuery).select("_id");
      query.owner = { $in: matchingUsers.map((u) => u._id) };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [farms, total] = await Promise.all([
      Farm.find(query)
        .populate("owner", "name district state lang profilePic")
        .select("-farmImages -soilReportUrl -notes")
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 }),
      Farm.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      farms,
    });
  } catch (error) {
    console.error("listFarms error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/farms/nearby
 * Find farms near given coordinates (geo query)
 * Query: ?longitude=73.85&latitude=18.52&radius=50 (radius in km, default 50)
 * Access: Public
 */
const getNearbyFarms = async (req, res) => {
  try {
    const { longitude, latitude, radius = 50 } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: "longitude and latitude are required" });
    }

    const farms = await Farm.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseFloat(radius) * 1000, // convert km to metres
        },
      },
    })
      .populate("owner", "name district state profilePic")
      .select("farmName landSize cropType soilType irrigationType location address owner")
      .limit(50);

    return res.status(200).json({
      success: true,
      count: farms.length,
      farms,
    });
  } catch (error) {
    console.error("getNearbyFarms error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/farms/:id
 * Get a single farm by ID (public)
 * Access: Public
 */
const getFarmById = async (req, res) => {
  try {
    const farm = await Farm.findById(req.params.id).populate(
      "owner",
      "name phone district state lang profilePic"
    );

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm not found" });
    }

    return res.status(200).json({ success: true, farm });
  } catch (error) {
    console.error("getFarmById error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — FARM MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/farms/admin/all
 * Admin: list all farms with full details
 * Query: ?soilType=&crop=&verified=false&page=1
 * Access: admin
 */
const adminListFarms = async (req, res) => {
  try {
    const { soilType, crop, isVerified, page = 1, limit = 20 } = req.query;

    const query = {};
    if (soilType) query.soilType = soilType;
    if (isVerified !== undefined) query.isVerified = isVerified === "true";
    if (crop) query.cropType = { $elemMatch: { $regex: new RegExp(crop, "i") } };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [farms, total] = await Promise.all([
      Farm.find(query)
        .populate("owner", "name phone email district state isActive")
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 }),
      Farm.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      farms,
    });
  } catch (error) {
    console.error("adminListFarms error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * PATCH /api/farms/admin/:id/verify
 * Admin marks a farm as verified (e.g. after document check)
 * Access: admin
 */
const verifyFarm = async (req, res) => {
  try {
    const farm = await Farm.findByIdAndUpdate(
      req.params.id,
      { $set: { isVerified: true } },
      { new: true }
    ).populate("owner", "name phone");

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Farm belonging to ${farm.owner.name} has been verified`,
      farm,
    });
  } catch (error) {
    console.error("verifyFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * DELETE /api/farms/admin/:id
 * Admin hard-delete a farm profile
 * Access: admin
 */
const adminDeleteFarm = async (req, res) => {
  try {
    const farm = await Farm.findByIdAndDelete(req.params.id);

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Farm profile deleted permanently",
    });
  } catch (error) {
    console.error("adminDeleteFarm error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * GET /api/farms/stats/summary
 * Admin: farm stats for dashboard
 * Access: admin
 */
const getFarmStats = async (req, res) => {
  try {
    const [total, verified, bySoilType, topCrops] = await Promise.all([
      Farm.countDocuments(),
      Farm.countDocuments({ isVerified: true }),

      // Group by soil type
      Farm.aggregate([
        { $group: { _id: "$soilType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Most commonly grown crops
      Farm.aggregate([
        { $unwind: "$cropType" },
        { $group: { _id: "$cropType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        total,
        verified,
        unverified: total - verified,
        bySoilType,
        topCrops,
      },
    });
  } catch (error) {
    console.error("getFarmStats error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  // Own farm
  getMyFarm,
  createMyFarm,
  updateMyFarm,
  manageCrops,
  updateFarmLocation,
  // Public
  listFarms,
  getNearbyFarms,
  getFarmById,
  // Admin
  adminListFarms,
  verifyFarm,
  adminDeleteFarm,
  getFarmStats,
};
