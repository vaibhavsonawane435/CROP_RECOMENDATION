const mongoose = require("mongoose");

const cropSchema = new mongoose.Schema(
  {
    farm: { type: mongoose.Schema.Types.ObjectId, ref: "Farm", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    cropName: { type: String, required: true, trim: true },
    variety: { type: String, trim: true },

    season: {
      type: String,
      enum: ["kharif", "rabi", "zaid", "perennial"],
      required: true,
    },

    sowingDate: { type: Date },
    expectedHarvestDate: { type: Date },
    actualHarvestDate: { type: Date },

    areaUnderCrop: {
      value: { type: Number, required: true, min: 0 },
      unit: { type: String, enum: ["acres", "hectares", "bigha"], default: "acres" },
    },

    expectedYield: {
      value: { type: Number },
      unit: { type: String, default: "kg" },
    },
    actualYield: {
      value: { type: Number },
      unit: { type: String, default: "kg" },
    },

    status: {
      type: String,
      enum: ["planned", "sowing", "growing", "harvesting", "harvested", "failed"],
      default: "planned",
    },

    irrigationSchedule: [
      {
        date: Date,
        type: { type: String, enum: ["flood", "drip", "sprinkler", "manual"] },
        done: { type: Boolean, default: false },
      },
    ],

    fertilizerSchedule: [
      {
        date: Date,
        name: String,
        quantity: String,
        done: { type: Boolean, default: false },
      },
    ],

    pesticidesUsed: [{ name: String, date: Date, quantity: String }],

    notes: { type: String, maxlength: 1000 },
    images: [{ url: String, uploadedAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

cropSchema.index({ farm: 1 });
cropSchema.index({ farmer: 1, status: 1 });

module.exports = mongoose.model("Crop", cropSchema);
