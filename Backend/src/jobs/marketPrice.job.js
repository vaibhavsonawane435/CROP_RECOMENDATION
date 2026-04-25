// marketPrice.job.js
// Called by the scheduler every hour
// Fetches latest commodity prices from data.gov.in and saves to DB

const { syncMarketPrices }      = require("../services/market.service");
const { publish }               = require("../services/redis.service");

const runMarketPriceSync = async () => {
  try {
    console.log("[MarketPriceJob] Starting commodity price sync from data.gov.in...");

    const { totalSynced, totalSkipped } = await syncMarketPrices();

    if (totalSynced > 0) {
      // Publish to Redis — market socket subscribes to this channel
      // and broadcasts the update to all connected clients
      await publish("channel:market_prices", {
        updatedAt:    new Date(),
        totalSynced,
        message:      `${totalSynced} prices updated`,
      });
      console.log(`[MarketPriceJob] Done — synced: ${totalSynced}, skipped: ${totalSkipped}`);
    } else {
      console.log("[MarketPriceJob] No new prices to sync (API may have no data for today)");
    }

  } catch (err) {
    console.error("[MarketPriceJob] error:", err.message);
  }
};

module.exports = { runMarketPriceSync };
