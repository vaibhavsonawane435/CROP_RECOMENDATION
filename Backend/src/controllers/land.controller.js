const LandRecord = require("../models/LandRecord");
const { paginate } = require("../utils/paginateQuery");

const getMyLands = async (req, res) => {
  try {
    const result = await paginate(LandRecord, { owner: req.user._id }, {
      page: req.query.page || 1,
      limit: req.query.limit || 20,
      sort: { createdAt: -1 },
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getLandById = async (req, res) => {
  try {
    const land = await LandRecord.findById(req.params.id).populate("owner", "name phone");
    if (!land) return res.status(404).json({ success: false, message: "Land record not found" });
    // Only owner or admin can view private details
    if (land.owner._id.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "Access denied" });
    return res.status(200).json({ success: true, land });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const createLand = async (req, res) => {
  try {
    const { surveyNumber, khataNumber, area, address, soilType, landUse, location, notes } = req.body;
    if (!surveyNumber || !area?.value || !address?.district || !address?.state)
      return res.status(400).json({ success: false, message: "surveyNumber, area, district and state are required" });

    const land = await LandRecord.create({
      owner: req.user._id,
      surveyNumber, khataNumber, area, address, soilType, landUse, location, notes,
    });
    return res.status(201).json({ success: true, message: "Land record added", land });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateLand = async (req, res) => {
  try {
    const allowed = ["surveyNumber", "khataNumber", "area", "address", "soilType", "landUse", "location", "notes", "documentUrls", "soilReportUrl"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const land = await LandRecord.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!land) return res.status(404).json({ success: false, message: "Land not found" });
    return res.status(200).json({ success: true, land });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteLand = async (req, res) => {
  try {
    const land = await LandRecord.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!land) return res.status(404).json({ success: false, message: "Land not found" });
    return res.status(200).json({ success: true, message: "Land record deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Admin: verify a land record
const verifyLand = async (req, res) => {
  try {
    const land = await LandRecord.findByIdAndUpdate(
      req.params.id,
      { isVerified: true, verifiedBy: req.user._id },
      { new: true }
    ).populate("owner", "name phone");
    if (!land) return res.status(404).json({ success: false, message: "Land not found" });
    return res.status(200).json({ success: true, message: "Land record verified", land });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getMyLands, getLandById, createLand, updateLand, deleteLand, verifyLand };
