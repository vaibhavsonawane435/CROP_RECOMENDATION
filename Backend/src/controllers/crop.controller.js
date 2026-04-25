const Crop = require("../models/Crop");
const { paginate } = require("../utils/paginateQuery");

// GET /api/crops/my — all crops for logged-in farmer
const getMyCrops = async (req, res) => {
  try {
    const { status, season, page = 1, limit = 20 } = req.query;
    const query = { farmer: req.user._id };
    if (status) query.status = status;
    if (season) query.season = season;

    const result = await paginate(Crop, query, {
      page,
      limit,
      sort: { createdAt: -1 },
      populate: { path: "farm", select: "farmName landSize" },
    });

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("getMyCrops:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

// GET /api/crops/:id — single crop detail
const getCropById = async (req, res) => {
  try {
    const crop = await Crop.findOne({
      _id: req.params.id,
      farmer: req.user._id,
    }).populate("farm", "farmName");
    if (!crop)
      return res
        .status(404)
        .json({ success: false, message: "Crop not found" });
    return res.status(200).json({ success: true, crop });
  } catch (err) {
    console.error("getCropById:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

// POST /api/crops — add new crop
const createCrop = async (req, res) => {
  try {
    const {
      farm,
      cropName,
      variety,
      season,
      sowingDate,
      expectedHarvestDate,
      areaUnderCrop,
      expectedYield,
      notes,
    } = req.body;
    const crop = await Crop.create({
      farm,
      farmer: req.user._id,
      cropName,
      variety: variety || null,
      season,
      sowingDate,
      expectedHarvestDate,
      areaUnderCrop,
      expectedYield:expectedYield ||null,
      notes:""|| notes,
    });
    return res.status(201).json({ success: true, message: "Crop added", crop });
  } catch (err) {
    console.error("createCrop:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/crops/:id — update crop
const updateCrop = async (req, res) => {
  try {
    const allowed = [
      "cropName",
      "variety",
      "season",
      "sowingDate",
      "expectedHarvestDate",
      "actualHarvestDate",
      "areaUnderCrop",
      "expectedYield",
      "actualYield",
      "status",
      "notes",
    ];
    const updates = {};
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });

    const crop = await Crop.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!crop)
      return res
        .status(404)
        .json({ success: false, message: "Crop not found" });
    return res
      .status(200)
      .json({ success: true, message: "Crop updated", crop });
  } catch (err) {
    console.error("updateCrop:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/crops/:id
const deleteCrop = async (req, res) => {
  try {
    const crop = await Crop.findOneAndDelete({
      _id: req.params.id,
      farmer: req.user._id,
    });
    if (!crop)
      return res
        .status(404)
        .json({ success: false, message: "Crop not found" });
    return res.status(200).json({ success: true, message: "Crop deleted" });
  } catch (err) {
    console.error("deleteCrop:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/crops/:id/schedule — add irrigation or fertilizer schedule entry
const addScheduleEntry = async (req, res) => {
  try {
    const { scheduleType, entry } = req.body; // scheduleType: "irrigationSchedule" | "fertilizerSchedule"
    const allowed = [
      "irrigationSchedule",
      "fertilizerSchedule",
      "pesticidesUsed",
    ];
    if (!allowed.includes(scheduleType))
      return res
        .status(400)
        .json({ success: false, message: "Invalid schedule type" });

    const crop = await Crop.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id },
      { $push: { [scheduleType]: entry } },
      { new: true },
    );
    if (!crop)
      return res
        .status(404)
        .json({ success: false, message: "Crop not found" });
    return res
      .status(200)
      .json({ success: true, message: "Schedule entry added", crop });
  } catch (err) {
    console.error("addScheduleEntry:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getMyCrops,
  getCropById,
  createCrop,
  updateCrop,
  deleteCrop,
  addScheduleEntry,
};
