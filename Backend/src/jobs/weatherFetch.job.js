// weatherFetch.job.js
// Called by scheduler every 30 minutes
const { fetchCurrentWeather, fetchAndBroadcastAlerts } = require("../services/weather.service");
const { WeatherAlert } = require("../models/Weather");
const User = require("../models/user.model");

const runWeatherFetch = async (io) => {
  try {
    // Fetch weather for active farmers' locations
    const farmers = await User.find({ role: "farmer", isActive: true, state: { $ne: null } })
      .select("_id state district")
      .limit(200);

    console.log(`[WeatherJob] Checking weather for ${farmers.length} farmers`);
    // In production: batch by coordinates from their Farm profiles
    await fetchAndBroadcastAlerts(io);
  } catch (err) {
    console.error("[WeatherJob] error:", err.message);
  }
};

module.exports = { runWeatherFetch };
