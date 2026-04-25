const express = require("express");
const router  = express.Router();
const {
  getPrices,
  getPriceTrend,
  getNearbyMarkets,
  getCommodities,
  getLivePrices,
  triggerSync,
  addPrice,
} = require("../controllers/market.controller");
const { protect }   = require("../middleware/auth.middleware");
const { adminOnly } = require("../middleware/role.middleware");

// ─── Public routes ────────────────────────────────────────────────────────

// GET /api/market/prices?commodity=wheat&state=Maharashtra&page=1&limit=20
router.get("/prices", getPrices);

// GET /api/market/prices/wheat/trend?days=30
router.get("/prices/:commodity/trend", getPriceTrend);

// GET /api/market/nearby?longitude=73.85&latitude=18.52&radius=100
router.get("/nearby", getNearbyMarkets);

// GET /api/market/commodities
router.get("/commodities", getCommodities);

// GET /api/market/live?state=Maharashtra&district=Pune&commodity=onion
// Fetches LIVE from data.gov.in API directly — no DB needed
router.get("/live", getLivePrices);

// ─── Admin routes ─────────────────────────────────────────────────────────

// POST /api/market/sync — trigger manual price sync from data.gov.in
router.post("/sync", protect, adminOnly, triggerSync);

// POST /api/market/prices — manually add a price entry
router.post("/prices", protect, adminOnly, addPrice);

module.exports = router;
