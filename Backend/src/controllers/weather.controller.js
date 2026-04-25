const axios = require("axios");
const { Weather, WeatherAlert } = require("../models/Weather");
const { getRedis } = require("../config/redis");

// GET /api/weather/current?latitude=18.52&longitude=73.85
const getCurrentWeather = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;
    if (!latitude || !longitude)
      return res.status(400).json({ success: false, message: "latitude and longitude required" });

    const cacheKey = `weather:${parseFloat(latitude).toFixed(2)}:${parseFloat(longitude).toFixed(2)}`;

    // Check Redis cache (30 min TTL)
    try {
      const cached = await getRedis().get(cacheKey);
      if (cached) return res.status(200).json({ success: true, source: "cache", weather: JSON.parse(cached) });
    } catch (_) {}

    const { data } = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric`
    );

    const weather = {
      city: data.name,
      current: {
        temperature: data.main.temp,
        feelsLike: data.main.feels_like,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed * 3.6, // m/s to km/h
        windDirection: data.wind.deg,
        pressure: data.main.pressure,
        visibility: (data.visibility || 0) / 1000,
        condition: data.weather[0].description,
        icon: data.weather[0].icon,
      },
      fetchedAt: new Date(),
    };

    try { await getRedis().setex(cacheKey, 1800, JSON.stringify(weather)); } catch (_) {}

    return res.status(200).json({ success: true, source: "api", weather });
  } catch (err) {
    console.error("getCurrentWeather:", err);
    return res.status(500).json({ success: false, message: "Weather service error" });
  }
};

// GET /api/weather/forecast?latitude=&longitude=&days=7
const getForecast = async (req, res) => {
  try {
    const { latitude, longitude, days = 7 } = req.query;
    if (!latitude || !longitude)
      return res.status(400).json({ success: false, message: "latitude and longitude required" });

    const cacheKey = `weather:forecast:${parseFloat(latitude).toFixed(2)}:${parseFloat(longitude).toFixed(2)}`;
    try {
      const cached = await getRedis().get(cacheKey);
      if (cached) return res.status(200).json({ success: true, source: "cache", forecast: JSON.parse(cached) });
    } catch (_) {}

    const { data } = await axios.get(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric&cnt=${parseInt(days) * 8}`
    );

    // Group by day
    const grouped = {};
    data.list.forEach((entry) => {
      const day = entry.dt_txt.split(" ")[0];
      if (!grouped[day]) grouped[day] = [];
      grouped[day].push(entry);
    });

    const forecast = Object.entries(grouped).slice(0, parseInt(days)).map(([date, entries]) => ({
      date,
      tempMin: Math.min(...entries.map((e) => e.main.temp_min)),
      tempMax: Math.max(...entries.map((e) => e.main.temp_max)),
      humidity: Math.round(entries.reduce((s, e) => s + e.main.humidity, 0) / entries.length),
      rainfallMm: entries.reduce((s, e) => s + (e.rain?.["3h"] || 0), 0),
      condition: entries[4]?.weather[0].description || entries[0].weather[0].description,
      icon: entries[4]?.weather[0].icon || entries[0].weather[0].icon,
    }));

    try { await getRedis().setex(cacheKey, 3600, JSON.stringify(forecast)); } catch (_) {}

    return res.status(200).json({ success: true, source: "api", forecast });
  } catch (err) {
    console.error("getForecast:", err);
    return res.status(500).json({ success: false, message: "Weather service error" });
  }
};

// GET /api/weather/alerts — alerts for logged-in farmer
const getAlerts = async (req, res) => {
  try {
    const alerts = await WeatherAlert.find({ farmer: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    return res.status(200).json({ success: true, alerts });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/weather/alerts/:id/read
const markAlertRead = async (req, res) => {
  try {
    await WeatherAlert.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id },
      { isRead: true }
    );
    return res.status(200).json({ success: true, message: "Alert marked as read" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getCurrentWeather, getForecast, getAlerts, markAlertRead };
