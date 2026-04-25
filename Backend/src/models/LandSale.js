const mongoose = require("mongoose");

const landSaleSchema = new mongoose.Schema(
  {
    land: { type: mongoose.Schema.Types.ObjectId, ref: "LandRecord", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    askingPrice: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, enum: ["total", "per_acre", "per_hectare"], default: "total" },
    description: { type: String, maxlength: 1000 },
    images: [String],
    status: {
      type: String,
      enum: ["listed", "under_negotiation", "sold", "withdrawn"],
      default: "listed",
    },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    finalPrice: { type: Number, default: null },
    soldAt: { type: Date, default: null },
    negotiationMessages: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        message: String,
        offeredPrice: Number,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    views: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

landSaleSchema.index({ seller: 1, status: 1 });
landSaleSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("LandSale", landSaleSchema);
