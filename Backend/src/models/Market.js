const mongoose = require("mongoose");

const marketSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    commoditiesTraded: [String],
    contactPhone: String,
    operatingDays: [
      {
        type: String,
        enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

marketSchema.index({ location: "2dsphere" });
marketSchema.index({ state: 1, district: 1 });

const Market = mongoose.model("Market", marketSchema);

// ─── MarketPrice ──────────────────────────────────────────────────────────
const marketPriceSchema = new mongoose.Schema(
  {
    market: { type: mongoose.Schema.Types.ObjectId, ref: "Market", required: true },
    commodity: { type: String, required: true, trim: true },
    variety: { type: String, trim: true },
    unit: { type: String, default: "quintal" },
    minPrice: { type: Number, required: true },
    maxPrice: { type: Number, required: true },
    modalPrice: { type: Number, required: true },
    date: { type: Date, required: true, default: Date.now },
    source: { type: String, enum: ["agmarknet", "manual", "api"], default: "manual" },
  },
  { timestamps: true }
);

marketPriceSchema.index({ commodity: 1, date: -1 });
marketPriceSchema.index({ market: 1, date: -1 });

const MarketPrice = mongoose.model("MarketPrice", marketPriceSchema);

module.exports = { Market, MarketPrice };
