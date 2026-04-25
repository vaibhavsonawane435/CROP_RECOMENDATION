const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { setUserSocket, removeUserSocket } = require("../services/redis.service");

const initSockets = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // ── JWT auth middleware for all namespaces ────────────────────────────
  const authMiddleware = async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(" ")[1];

      if (!token) return next(new Error("No token provided"));

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.id).select("name role isActive");

      if (!user || !user.isActive) return next(new Error("Unauthorized"));

      socket.user = user;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  };

  // ── Namespaces ────────────────────────────────────────────────────────
  const chatNS         = io.of("/chat");
  const marketNS       = io.of("/market");
  const weatherNS      = io.of("/weather");
  const notificationNS = io.of("/notification");

  // Apply auth to protected namespaces
  chatNS.use(authMiddleware);
  notificationNS.use(authMiddleware);
  weatherNS.use(authMiddleware);
  // market is public — no auth middleware

  // ── Load namespace handlers ───────────────────────────────────────────
  require("./chat.socket")(chatNS);
  require("./market.socket")(marketNS);
  require("./weather.socket")(weatherNS);
  require("./notification.socket")(notificationNS);

  // ── Track connected users in Redis ───────────────────────────────────
  // Done inside each namespace handler for per-namespace socket IDs

  console.log("[Socket.IO] All namespaces ready: /chat /market /weather /notification");

  return io;
};

module.exports = { initSockets };
