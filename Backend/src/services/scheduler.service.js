const cron = require("node-cron");
const { fetchCurrentWeather, fetchAndBroadcastAlerts } = require("./weather.service");
const { syncMarketPrices } = require("./market.service");

let _io = null;

const initScheduler = (io) => {
  _io = io;

  // Every 30 minutes — refresh weather cache for major cities
  cron.schedule("*/30 * * * *", async () => {
    console.log("[Scheduler] Running weather fetch job...");
    try {
      const cities = [
        { lat: 18.52, lng: 73.85, name: "Pune" },
        { lat: 28.61, lng: 77.20, name: "Delhi" },
        { lat: 19.07, lng: 72.87, name: "Mumbai" },
        { lat: 13.08, lng: 80.27, name: "Chennai" },
        { lat: 22.57, lng: 88.36, name: "Kolkata" },
      ];
      for (const city of cities) {
        await fetchCurrentWeather(city.lat, city.lng);
      }
      await fetchAndBroadcastAlerts(_io);
      console.log("[Scheduler] Weather fetch complete");
    } catch (err) {
      console.error("[Scheduler] Weather fetch failed:", err.message);
    }
  });

  // Every hour — sync market prices
  cron.schedule("0 * * * *", async () => {
    console.log("[Scheduler] Running market price sync...");
    try {
      await syncMarketPrices();
      console.log("[Scheduler] Market price sync complete");
    } catch (err) {
      console.error("[Scheduler] Market price sync failed:", err.message);
    }
  });

  // Every day at 8 AM — loan EMI due reminders
  cron.schedule("0 8 * * *", async () => {
    console.log("[Scheduler] Running loan reminder job...");
    try {
      const { runLoanReminders } = require("../jobs/loanReminder.job");
      await runLoanReminders(_io);
    } catch (err) {
      console.error("[Scheduler] Loan reminder failed:", err.message);
    }
  });

  // Every Monday 7 AM — weekly AI crop insights
  cron.schedule("0 7 * * 1", async () => {
    console.log("[Scheduler] Running weekly AI insight job...");
    try {
      const { runAIInsights } = require("../jobs/aiInsight.job");
      await runAIInsights(_io);
    } catch (err) {
      console.error("[Scheduler] AI insight job failed:", err.message);
    }
  });

  console.log("[Scheduler] All cron jobs registered");
};

module.exports = { initScheduler };
