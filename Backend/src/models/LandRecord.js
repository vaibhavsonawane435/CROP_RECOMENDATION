const mongoose = require("mongoose");

const landRecordSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    surveyNumber: { type: String, required: true, trim: true },
    khataNumber: { type: String, trim: true },
    area: {
      value: { type: Number, required: true, min: 0 },
      unit: { type: String, enum: ["acres", "hectares", "bigha", "guntha"], default: "acres" },
    },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    address: {
      village: String,
      taluka: String,
      district: { type: String, required: true },
      state: { type: String, required: true },
      pincode: String,
    },
    soilType: {
      type: String,
      enum: ["alluvial", "black_cotton", "red_laterite", "arid_desert", "mountain", "saline", "peaty", "forest", "other"],
    },
    soilReportUrl: { type: String, default: null },
    documentUrls: [String], // 7/12 extract, mutation register, etc.
    landUse: {
      type: String,
      enum: ["agricultural", "horticultural", "fallow", "forest", "other"],
      default: "agricultural",
    },
    isVerified: { type: Boolean, default: false },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isForSale: { type: Boolean, default: false },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

landRecordSchema.index({ owner: 1 });
landRecordSchema.index({ location: "2dsphere" });
landRecordSchema.index({ "address.state": 1, "address.district": 1 });

module.exports = mongoose.model("LandRecord", landRecordSchema);
