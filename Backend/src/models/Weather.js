const mongoose = require("mongoose");

const weatherSchema = new mongoose.Schema(
  {
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    city: String,
    state: String,
    current: {
      temperature: Number,    // celsius
      feelsLike: Number,
      humidity: Number,       // %
      windSpeed: Number,      // km/h
      windDirection: String,
      pressure: Number,       // hPa
      visibility: Number,     // km
      uvIndex: Number,
      condition: String,      // "Sunny", "Partly Cloudy" etc.
      icon: String,
    },
    forecast: [
      {
        date: Date,
        tempMin: Number,
        tempMax: Number,
        humidity: Number,
        rainfallMm: Number,
        condition: String,
        icon: String,
      },
    ],
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

weatherSchema.index({ location: "2dsphere" });
weatherSchema.index({ fetchedAt: -1 });

const Weather = mongoose.model("Weather", weatherSchema);

// ─── WeatherAlert ─────────────────────────────────────────────────────────
const weatherAlertSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    alertType: {
      type: String,
      enum: ["heavy_rain", "drought", "frost", "heatwave", "storm", "flood", "pest_risk", "general"],
      required: true,
    },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
    title: { type: String, required: true },
    message: { type: String, required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: [Number],
    },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date },
    isRead: { type: Boolean, default: false },
    source: { type: String, default: "system" },
  },
  { timestamps: true }
);

weatherAlertSchema.index({ farmer: 1, isRead: 1 });
weatherAlertSchema.index({ location: "2dsphere" });

const WeatherAlert = mongoose.model("WeatherAlert", weatherAlertSchema);

module.exports = { Weather, WeatherAlert };
