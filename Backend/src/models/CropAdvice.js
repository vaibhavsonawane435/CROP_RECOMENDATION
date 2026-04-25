const mongoose = require("mongoose");

const cropAdviceSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", default: null },
    session: { type: mongoose.Schema.Types.ObjectId, ref: "AISession" },

    query: { type: String, required: true },
    response: { type: String, required: true },

    queryType: {
      type: String,
      enum: [
        "disease_diagnosis",
        "pest_control",
        "fertilizer_advice",
        "irrigation_advice",
        "general",
        "market_timing",
        "weather_impact",
      ],
      default: "general",
    },

    imageUrl: { type: String, default: null }, // for disease diagnosis via image
    isBookmarked: { type: Boolean, default: false },
    rating: { type: Number, min: 1, max: 5, default: null }, // farmer feedback
  },
  { timestamps: true }
);

cropAdviceSchema.index({ farmer: 1, createdAt: -1 });

module.exports = mongoose.model("CropAdvice", cropAdviceSchema);
