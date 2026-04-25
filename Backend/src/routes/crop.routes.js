// ─── crop.routes.js ───────────────────────────────────────────────────────
const express = require("express");
const cropRouter = express.Router();
const { getMyCrops, getCropById, createCrop, updateCrop, deleteCrop, addScheduleEntry } = require("../controllers/crop.controller");
const { protect } = require("../middleware/auth.middleware");
const { farmerOnly } = require("../middleware/role.middleware");

cropRouter.use(protect, farmerOnly);
cropRouter.get("/", getMyCrops);
cropRouter.get("/:id", getCropById);
cropRouter.post("/", createCrop);
cropRouter.patch("/:id", updateCrop);
cropRouter.delete("/:id", deleteCrop);
cropRouter.patch("/:id/schedule", addScheduleEntry);

module.exports = cropRouter;
