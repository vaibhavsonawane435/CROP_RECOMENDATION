const mongoose = require("mongoose");

const farmSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one farm profile per user
    },

    farmName: {
      type: String,
      trim: true,
      default: null,
    },

    landSize: {
      value: {
        type: Number,
        required: [true, "Land size value is required"],
        min: [0, "Land size cannot be negative"],
      },
      unit: {
        type: String,
        enum: ["acres", "hectares", "bigha", "guntha", "square_feet"],
        default: "acres",
      },
    },

    cropType: [
      {
        type: String,
        trim: true,
      },
    ],
    // e.g. ["wheat", "rice", "sugarcane", "cotton"]

    soilType: {
      type: String,
      enum: [
        "alluvial",
        "black_cotton",
        "red_laterite",
        "arid_desert",
        "mountain",
        "saline",
        "peaty",
        "forest",
        "other",
      ],
      default: "alluvial",
    },

    irrigationType: {
      type: String,
      enum: ["rain_fed", "canal", "borewell", "drip", "sprinkler", "none"],
      default: "rain_fed",
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },

    address: {
      village: { type: String, trim: true },
      taluka: { type: String, trim: true },
      district: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
    },

    farmImages: [
      {
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    soilReportUrl: {
      type: String,
      default: null,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    notes: {
      type: String,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Geo index for location-based queries ─────────────────────────────────
farmSchema.index({ location: "2dsphere" });

const Farm = mongoose.model("Farm", farmSchema);
module.exports = Farm;
