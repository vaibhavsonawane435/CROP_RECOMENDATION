const { WeatherAlert } = require("../models/Weather");
const { setUserSocket, removeUserSocket } = require("../services/redis.service");

/**
 * /weather namespace — authenticated
 *
 * Client events:
 *   weather:subscribe { latitude, longitude }  — watch a location for alerts
 *
 * Server events:
 *   weather:alert      { alert doc }
 *   weather:alerts_history  [alerts]
 */
module.exports = (weatherNS) => {
  weatherNS.on("connection", async (socket) => {
    const user = socket.user;
    socket.join(`user:${user._id}`);
    console.log(`[Weather] ${user.name} connected`);

    // Send unread alerts on connect
    try {
      const alerts = await WeatherAlert.find({ farmer: user._id, isRead: false })
        .sort({ createdAt: -1 })
        .limit(10);
      if (alerts.length > 0) socket.emit("weather:alerts_history", alerts);
    } catch (err) {
      console.error("[Weather] alert load error:", err.message);
    }

    socket.on("disconnect", () => {
      console.log(`[Weather] ${user.name} disconnected`);
    });
  });
};
