const axios   = require("axios");
const { Market, MarketPrice } = require("../models/Market");
const { cacheSet, cacheGet }  = require("./redis.service");

// ─── data.gov.in Agmarknet API config ─────────────────────────────────────
const AGMARKNET_BASE = "https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24";
const API_KEY        = process.env.AGMARKNET_API_KEY || "579b464db66ec23bdd0000014b118832c5574cbb6f364b05d0a5078b";

// States to sync — add more as needed
const SYNC_STATES = [
  "Maharashtra",
  "Uttar Pradesh",
  "Punjab",
  "Madhya Pradesh",
  "Rajasthan",
  "Karnataka",
  "Gujarat",
  "Andhra Pradesh",
];

/**
 * Fetch prices from data.gov.in for a specific state
 * @param {string} state
 * @param {number} limit  - max records per request (API max is 100 per call)
 * @returns {Array}       - array of price records
 */
const fetchFromAPI = async (state, limit = 100) => {
  try {
    const response = await axios.get(AGMARKNET_BASE, {
      params: {
        "api-key":          API_KEY,
        format:             "json",
        limit:              limit,
        offset:             0,
        "filters[State]":   state,
      },
      timeout: 15000,
    });

    const data = response.data;

    // data.gov.in response shape:
    // { status: "ok", total: N, count: N, records: [ {...}, ... ] }
    if (data.status !== "ok" || !Array.isArray(data.records)) {
      console.warn(`[MarketService] Unexpected API response for ${state}:`, data.message || "no records");
      return [];
    }

    return data.records;
  } catch (err) {
    console.error(`[MarketService] API fetch failed for ${state}:`, err.message);
    return [];
  }
};

/**
 * Parse a single API record into our MarketPrice schema shape
 * API fields: State, District, Market, Commodity, Variety, Grade,
 *             Arrival_Date, Min_Price, Max_Price, Modal_Price, Commodity_Code
 */
const parseRecord = (record) => ({
  state:      record.State?.trim(),
  district:   record.District?.trim(),
  marketName: record.Market?.trim(),
  commodity:  record.Commodity?.trim().toLowerCase(),
  variety:    record.Variety?.trim() || "General",
  grade:      record.Grade?.trim() || "FAQ",
  date:       parseArrivalDate(record.Arrival_Date),
  minPrice:   parseFloat(record.Min_Price)   || 0,
  maxPrice:   parseFloat(record.Max_Price)   || 0,
  modalPrice: parseFloat(record.Modal_Price) || 0,
  unit:       "quintal",  // Agmarknet always uses quintal
});

/**
 * Parse Agmarknet date format "DD/MM/YYYY" → JS Date
 */
const parseArrivalDate = (dateStr) => {
  if (!dateStr) return new Date();
  // Format can be "15/04/2026" or "15-04-2026"
  const parts = dateStr.split(/[\/\-]/);
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return new Date(`${year}-${month.padStart(2,"0")}-${day.padStart(2,"0")}`);
  }
  return new Date(dateStr);
};

/**
 * Find or create a Market document for a given market name + location
 */
const upsertMarket = async (state, district, marketName) => {
  const cacheKey = `market:doc:${marketName}:${district}`;

  // Check memory cache first (avoids DB hit on every record)
  const cached = await cacheGet(cacheKey);
  if (cached) return cached._id;

  let market = await Market.findOne({
    name:     new RegExp(`^${marketName}$`, "i"),
    district: new RegExp(`^${district}$`,  "i"),
    state:    new RegExp(`^${state}$`,     "i"),
  });

  if (!market) {
    market = await Market.create({
      name:     marketName,
      state:    state,
      district: district,
      isActive: true,
    });
    console.log(`[MarketService] Created new market: ${marketName}, ${district}`);
  }

  await cacheSet(cacheKey, { _id: market._id.toString() }, 3600);
  return market._id;
};

/**
 * Main sync function — fetches from API and upserts into DB
 * Called by the hourly cron job
 */
const syncMarketPrices = async () => {
  console.log("[MarketService] Starting price sync from data.gov.in...");
  let totalSynced = 0;
  let totalSkipped = 0;

  for (const state of SYNC_STATES) {
    try {
      const records = await fetchFromAPI(state, 100);

      if (records.length === 0) {
        console.log(`[MarketService] No records for ${state}`);
        continue;
      }

      console.log(`[MarketService] Processing ${records.length} records for ${state}`);

      for (const raw of records) {
        try {
          const parsed = parseRecord(raw);

          // Skip records with zero prices
          if (!parsed.modalPrice && !parsed.minPrice) {
            totalSkipped++;
            continue;
          }

          // Find or create the Market document
          const marketId = await upsertMarket(parsed.state, parsed.district, parsed.marketName);

          // Upsert price — avoid duplicates for same commodity+market+date
          await MarketPrice.findOneAndUpdate(
            {
              market:    marketId,
              commodity: parsed.commodity,
              variety:   parsed.variety,
              date: {
                $gte: new Date(parsed.date.setHours(0, 0, 0, 0)),
                $lte: new Date(parsed.date.setHours(23, 59, 59, 999)),
              },
            },
            {
              $set: {
                market:     marketId,
                commodity:  parsed.commodity,
                variety:    parsed.variety,
                unit:       parsed.unit,
                minPrice:   parsed.minPrice,
                maxPrice:   parsed.maxPrice,
                modalPrice: parsed.modalPrice,
                date:       parsed.date,
                source:     "agmarknet",
              },
            },
            { upsert: true, new: true }
          );

          totalSynced++;
        } catch (recordErr) {
          console.error("[MarketService] Record error:", recordErr.message);
          totalSkipped++;
        }
      }

      // Small delay between states to avoid rate limiting
      await new Promise((r) => setTimeout(r, 500));

    } catch (stateErr) {
      console.error(`[MarketService] Failed for ${state}:`, stateErr.message);
    }
  }

  console.log(`[MarketService] Sync complete — synced: ${totalSynced}, skipped: ${totalSkipped}`);
  return { totalSynced, totalSkipped };
};

/**
 * Fetch prices for a specific state + optional district on demand
 * Used by the market controller for fresh data
 */
const fetchPricesForLocation = async (state, district = null, commodity = null) => {
  try {
    const params = {
      "api-key":          API_KEY,
      format:             "json",
      limit:              100,
      offset:             0,
      "filters[State]":   state,
    };

    if (district)  params["filters[District]"]  = district;
    if (commodity) params["filters[Commodity]"] = commodity;

    const response = await axios.get(AGMARKNET_BASE, { params, timeout: 15000 });
    return response.data?.records || [];
  } catch (err) {
    console.error("[MarketService] fetchPricesForLocation error:", err.message);
    return [];
  }
};

/**
 * Get the latest stored price for a commodity
 */
const getLatestPriceForCommodity = async (commodity) =>
  MarketPrice.findOne({ commodity: new RegExp(commodity, "i") })
    .sort({ date: -1 })
    .populate("market", "name state district");

module.exports = {
  syncMarketPrices,
  fetchFromAPI,
  fetchPricesForLocation,
  getLatestPriceForCommodity,
};
