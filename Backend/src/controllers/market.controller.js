const { Market, MarketPrice } = require("../models/Market");
const { getRedis }            = require("../config/redis");
const { paginate }            = require("../utils/paginateQuery");
const { fetchPricesForLocation, syncMarketPrices } = require("../services/market.service");

// ─── GET /api/market/prices ───────────────────────────────────────────────
// Query: commodity, state, district, date, page, limit
const getPrices = async (req, res) => {
  try {
    const { commodity, state, district, date, page = 1, limit = 20 } = req.query;
    const cacheKey = `market:prices:${commodity || "all"}:${state || "all"}:${district || "all"}`;

    // Try Redis cache first (15 min TTL)
    try {
      const cached = await getRedis().get(cacheKey);
      if (cached && !date) {
        return res.status(200).json({ success: true, source: "cache", ...JSON.parse(cached) });
      }
    } catch (_) {}

    const query = {};
    if (commodity) query.commodity = new RegExp(commodity, "i");
    if (date) {
      const d = new Date(date);
      query.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    // Filter by market's state/district
    if (state || district) {
      const mQuery = {};
      if (state)    mQuery.state    = new RegExp(state,    "i");
      if (district) mQuery.district = new RegExp(district, "i");
      const markets = await Market.find(mQuery).select("_id");
      query.market = { $in: markets.map((m) => m._id) };
    }

    let result = await paginate(MarketPrice, query, {
      page, limit,
      sort:     { date: -1 },
      populate: { path: "market", select: "name state district" },
    });

    // If DB has no data AND a state filter is provided, fetch live from API
    if (result.total === 0 && state) {
      console.log(`[MarketCtrl] No DB data for ${state} — fetching live from API`);
      await syncMarketPrices();

      // Re-query after sync
      result = await paginate(MarketPrice, query, {
        page, limit,
        sort:     { date: -1 },
        populate: { path: "market", select: "name state district" },
      });
    }

    // Cache result
    try {
      await getRedis().setex(cacheKey, 900, JSON.stringify(result));
    } catch (_) {}

    return res.status(200).json({ success: true, source: "db", ...result });
  } catch (err) {
    console.error("getPrices:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── GET /api/market/prices/:commodity/trend ──────────────────────────────
const getPriceTrend = async (req, res) => {
  try {
    const { commodity } = req.params;
    const { marketId, days = 30 } = req.query;

    const match = {
      commodity: new RegExp(commodity, "i"),
      date: { $gte: new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000) },
    };
    if (marketId) match.market = marketId;

    const trend = await MarketPrice.aggregate([
      { $match: match },
      {
        $group: {
          _id:      { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          avgModal: { $avg: "$modalPrice" },
          avgMin:   { $avg: "$minPrice"   },
          avgMax:   { $avg: "$maxPrice"   },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.status(200).json({ success: true, commodity, trend });
  } catch (err) {
    console.error("getPriceTrend:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── GET /api/market/nearby ───────────────────────────────────────────────
const getNearbyMarkets = async (req, res) => {
  try {
    const { longitude, latitude, radius = 100 } = req.query;
    if (!longitude || !latitude)
      return res.status(400).json({ success: false, message: "longitude and latitude required" });

    const markets = await Market.find({
      isActive: true,
      location: {
        $near: {
          $geometry: {
            type:        "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseFloat(radius) * 1000,
        },
      },
    }).limit(20);

    return res.status(200).json({ success: true, count: markets.length, markets });
  } catch (err) {
    console.error("getNearbyMarkets:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── GET /api/market/commodities ──────────────────────────────────────────
const getCommodities = async (req, res) => {
  try {
    const cacheKey = "market:commodities";
    try {
      const cached = await getRedis().get(cacheKey);
      if (cached) return res.status(200).json({ success: true, commodities: JSON.parse(cached) });
    } catch (_) {}

    const commodities = await MarketPrice.distinct("commodity");
    commodities.sort();

    try { await getRedis().setex(cacheKey, 3600, JSON.stringify(commodities)); } catch (_) {}

    return res.status(200).json({ success: true, commodities });
  } catch (err) {
    console.error("getCommodities:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── POST /api/market/sync ────────────────────────────────────────────────
// Admin-triggered manual sync from data.gov.in API
const triggerSync = async (req, res) => {
  try {
    console.log("[MarketCtrl] Manual sync triggered by admin");
    const result = await syncMarketPrices();
    return res.status(200).json({
      success: true,
      message: `Sync complete — ${result.totalSynced} prices updated`,
      ...result,
    });
  } catch (err) {
    console.error("triggerSync:", err);
    return res.status(500).json({ success: false, message: "Sync failed" });
  }
};

// ─── GET /api/market/live ─────────────────────────────────────────────────
// Fetch LIVE prices directly from data.gov.in for a state (no DB caching)
const getLivePrices = async (req, res) => {
  try {
    const { state, district, commodity } = req.query;

    if (!state)
      return res.status(400).json({ success: false, message: "state is required" });

    const records = await fetchPricesForLocation(state, district, commodity);

    if (records.length === 0) {
      return res.status(200).json({
        success: true,
        count:   0,
        message: "No live data available for the given filters",
        prices:  [],
      });
    }

    // Format records to match our standard price shape
    const prices = records.map((r) => ({
      state:      r.State,
      district:   r.District,
      market:     r.Market,
      commodity:  r.Commodity?.toLowerCase(),
      variety:    r.Variety,
      grade:      r.Grade,
      date:       r.Arrival_Date,
      minPrice:   parseFloat(r.Min_Price)   || 0,
      maxPrice:   parseFloat(r.Max_Price)   || 0,
      modalPrice: parseFloat(r.Modal_Price) || 0,
      unit:       "quintal",
    }));

    return res.status(200).json({
      success: true,
      source:  "live_api",
      count:   prices.length,
      prices,
    });
  } catch (err) {
    console.error("getLivePrices:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── POST /api/market/prices (admin manual entry) ─────────────────────────
const addPrice = async (req, res) => {
  try {
    const { market, commodity, variety, unit, minPrice, maxPrice, modalPrice, date } = req.body;
    const price = await MarketPrice.create({
      market, commodity, variety, unit, minPrice, maxPrice, modalPrice, date,
      source: "manual",
    });
    try { await getRedis().del(`market:prices:${commodity?.toLowerCase()}:all:all`); } catch (_) {}
    return res.status(201).json({ success: true, price });
  } catch (err) {
    console.error("addPrice:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getPrices,
  getPriceTrend,
  getNearbyMarkets,
  getCommodities,
  getLivePrices,
  triggerSync,
  addPrice,
};
