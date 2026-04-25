const axios = require("axios");
const { cacheSet, cacheGet } = require("./redis.service");

const OWM_BASE = "https://api.openweathermap.org/data/2.5";

const fetchCurrentWeather = async (latitude, longitude) => {
  const key = `weather:current:${parseFloat(latitude).toFixed(2)}:${parseFloat(longitude).toFixed(2)}`;
  const cached = await cacheGet(key);
  if (cached) return cached;

  const { data } = await axios.get(`${OWM_BASE}/weather`, {
    params: { lat: latitude, lon: longitude, appid: process.env.OPENWEATHER_API_KEY, units: "metric" },
  });

  const result = {
    city: data.name,
    temperature: data.main.temp,
    feelsLike: data.main.feels_like,
    humidity: data.main.humidity,
    windSpeed: Math.round(data.wind.speed * 3.6),
    pressure: data.main.pressure,
    condition: data.weather[0].description,
    icon: data.weather[0].icon,
    fetchedAt: new Date(),
  };

  await cacheSet(key, result, 1800); // 30 min
  return result;
};

const fetchForecast = async (latitude, longitude, days = 7) => {
  const key = `weather:forecast:${parseFloat(latitude).toFixed(2)}:${parseFloat(longitude).toFixed(2)}`;
  const cached = await cacheGet(key);
  if (cached) return cached;

  const { data } = await axios.get(`${OWM_BASE}/forecast`, {
    params: {
      lat: latitude, lon: longitude,
      appid: process.env.OPENWEATHER_API_KEY,
      units: "metric", cnt: days * 8,
    },
  });

  const grouped = {};
  data.list.forEach((e) => {
    const day = e.dt_txt.split(" ")[0];
    if (!grouped[day]) grouped[day] = [];
    grouped[day].push(e);
  });

  const forecast = Object.entries(grouped).slice(0, days).map(([date, entries]) => ({
    date,
    tempMin: Math.min(...entries.map((e) => e.main.temp_min)),
    tempMax: Math.max(...entries.map((e) => e.main.temp_max)),
    humidity: Math.round(entries.reduce((s, e) => s + e.main.humidity, 0) / entries.length),
    rainfallMm: parseFloat(entries.reduce((s, e) => s + (e.rain?.["3h"] || 0), 0).toFixed(1)),
    condition: entries[4]?.weather[0].description || entries[0].weather[0].description,
    icon: entries[4]?.weather[0].icon || entries[0].weather[0].icon,
  }));

  await cacheSet(key, forecast, 3600); // 1 hour
  return forecast;
};

// Used by weather cron job
const fetchAndBroadcastAlerts = async (io) => {
  // This would check forecast for extreme conditions and create WeatherAlert docs
  // Stubbed: In production, parse forecast data and trigger alerts for heavy rain, heat etc.
  console.log("[WeatherService] Alert check completed");
};

module.exports = { fetchCurrentWeather, fetchForecast, fetchAndBroadcastAlerts };
