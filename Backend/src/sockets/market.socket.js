const { MarketPrice } = require("../models/Market");

/**
 * /market namespace — public, no auth required
 *
 * Client events:
 *   market:subscribe   { commodity }   — subscribe to price updates for a commodity
 *   market:unsubscribe { commodity }
 *
 * Server events:
 *   market:price_update  { commodity, modalPrice, minPrice, maxPrice, market, date }
 *   market:snapshot      { prices[] }  — latest prices on initial connect
 */
module.exports = (marketNS) => {
  marketNS.on("connection", async (socket) => {
    console.log(`[Market] Client connected: ${socket.id}`);

    // Send snapshot of latest prices (top 20 commodities) on connect
    try {
      const snapshot = await MarketPrice.aggregate([
        { $sort: { date: -1 } },
        { $group: { _id: "$commodity", latestDoc: { $first: "$$ROOT" } } },
        { $replaceRoot: { newRoot: "$latestDoc" } },
        { $limit: 20 },
        {
          $lookup: {
            from: "markets",
            localField: "market",
            foreignField: "_id",
            as: "marketInfo",
          },
        },
        { $unwind: { path: "$marketInfo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            commodity: 1,
            variety: 1,
            minPrice: 1,
            maxPrice: 1,
            modalPrice: 1,
            unit: 1,
            date: 1,
            "marketInfo.name": 1,
            "marketInfo.state": 1,
          },
        },
      ]);
      socket.emit("market:snapshot", snapshot);
    } catch (err) {
      console.error("[Market] snapshot error:", err.message);
    }

    // Subscribe to a specific commodity room
    socket.on("market:subscribe", ({ commodity }) => {
      if (commodity) {
        socket.join(`commodity:${commodity.toLowerCase()}`);
        console.log(`[Market] ${socket.id} subscribed to ${commodity}`);
      }
    });

    socket.on("market:unsubscribe", ({ commodity }) => {
      if (commodity) socket.leave(`commodity:${commodity.toLowerCase()}`);
    });

    socket.on("disconnect", () => {
      console.log(`[Market] Client disconnected: ${socket.id}`);
    });
  });

  // Called by cron job when new prices are synced
  marketNS.broadcastPriceUpdate = (priceDoc) => {
    const room = `commodity:${priceDoc.commodity?.toLowerCase()}`;
    marketNS.to(room).emit("market:price_update", priceDoc);
    marketNS.emit("market:price_update", priceDoc); // also broadcast globally
  };
};
