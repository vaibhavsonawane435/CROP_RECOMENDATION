// aiInsight.job.js
// Runs every Monday — generates a weekly AI tip for each active farmer with crops
const Crop = require("../models/Crop");
const Notification = require("../models/Notification");
const { generateWeeklyCropInsight } = require("../services/ai.service");
const { getUserSocket } = require("../services/redis.service");

const runAIInsights = async (io) => {
  try {
    // Get all growing crops with their farmer info
    const crops = await Crop.find({ status: { $in: ["sowing", "growing"] } })
      .populate("farmer", "_id name state")
      .limit(100); // process in batches to avoid OpenAI rate limits

    console.log(`[AIInsightJob] Generating insights for ${crops.length} crops`);

    for (const crop of crops) {
      try {
        const insight = await generateWeeklyCropInsight(crop.farmer, crop);

        const notification = await Notification.create({
          recipient: crop.farmer._id,
          type: "ai_insight",
          title: `Weekly tip for your ${crop.cropName}`,
          message: insight,
          data: { cropId: crop._id },
        });

        // Push to online users
        if (io) {
          const socketId = await getUserSocket(crop.farmer._id.toString());
          if (socketId) {
            io.of("/notification").to(socketId).emit("notification:new", notification);
          }
        }

        // Rate limit: 1 request per second to avoid OpenAI throttle
        await new Promise((r) => setTimeout(r, 1000));
      } catch (err) {
        console.error(`[AIInsightJob] Failed for crop ${crop._id}:`, err.message);
      }
    }

    console.log("[AIInsightJob] Weekly AI insights done");
  } catch (err) {
    console.error("[AIInsightJob] error:", err.message);
  }
};

module.exports = { runAIInsights };
