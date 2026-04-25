const { setUserSocket, removeUserSocket, subscribe, publish } = require("./redis.service");

let _io = null;

const initSocketBridge = (io) => {
  _io = io;

  // Subscribe to Redis channels published by cron jobs / workers
  subscribe("channel:market_prices", (data) => {
    io.of("/market").emit("market:price_update", data);
  });

  subscribe("channel:weather_alerts", (data) => {
    // data = { userId, alert }
    if (data.userId) {
      io.of("/weather").to(`user:${data.userId}`).emit("weather:alert", data.alert);
    } else {
      io.of("/weather").emit("weather:alert", data.alert);
    }
  });

  console.log("[SocketBridge] Redis pub/sub channels connected");
};

const getIO = () => {
  if (!_io) throw new Error("Socket.IO not initialised");
  return _io;
};

module.exports = { initSocketBridge, getIO };
