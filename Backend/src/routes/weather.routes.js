const express = require("express");
const router = express.Router();
const { getCurrentWeather, getForecast, getAlerts, markAlertRead } = require("../controllers/weather.controller");
const { protect } = require("../middleware/auth.middleware");

// Public
router.get("/current", getCurrentWeather);
router.get("/forecast", getForecast);

// Authenticated
router.get("/alerts", protect, getAlerts);
router.patch("/alerts/:id/read", protect, markAlertRead);

module.exports = router;
