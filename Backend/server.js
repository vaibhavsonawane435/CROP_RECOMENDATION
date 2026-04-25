require("dotenv").config();
const http = require("http");

const app          = require("./src/app");
const connectDB    = require("./src/config/db");
const { connectRedis }     = require("./src/config/redis");
const { initSockets }      = require("./src/sockets/index");
const { initSocketBridge } = require("./src/services/socket.service");
const { initScheduler }    = require("./src/services/scheduler.service");

// ─── Validate required env vars ───────────────────────────────────────────
const REQUIRED = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
const missing = REQUIRED.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`\n[FATAL] Missing env vars: ${missing.join(", ")}`);
  console.error("Copy .env.example → .env and fill in the values.\n");
  process.exit(1);
}

const PORT = process.env.PORT || 4000;

// ─── Bootstrap ────────────────────────────────────────────────────────────
const bootstrap = async () => {
  // 1. MongoDB
  await connectDB();

  // 2. Redis
  connectRedis();

  // 3. HTTP server
  const httpServer = http.createServer(app);

  // 4. Socket.IO (returns io instance)
  const io = initSockets(httpServer);

  // 5. Attach io to app so controllers can emit events
  app.set("io", io);

  // 6. Redis → Socket.IO bridge (pub/sub → emit)
  initSocketBridge(io);

  // 7. Cron jobs
  initScheduler(io);

  // 8. Start listening
  httpServer.listen(PORT, () => {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("   🌾  FARMER CONNECT API");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`   Mode    : ${process.env.NODE_ENV || "development"}`);
    console.log(`   Port    : ${PORT}`);
    console.log(`   REST    : http://localhost:${PORT}/api`);
    console.log(`   Health  : http://localhost:${PORT}/health`);
    console.log(`   WS Chat : ws://localhost:${PORT}/chat`);
    console.log(`   WS Mkt  : ws://localhost:${PORT}/market`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  });
};

bootstrap().catch((err) => {
  console.error("[Bootstrap] Fatal error:", err);
  process.exit(1);
});

// ─── Graceful shutdown ────────────────────────────────────────────────────
const shutdown = async (signal) => {
  console.log(`\n[Server] ${signal} received — shutting down gracefully...`);
  const mongoose = require("mongoose");
  await mongoose.connection.close();
  console.log("[MongoDB] Connection closed");
  process.exit(0);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("[UnhandledRejection]", reason);
  if (process.env.NODE_ENV === "production") process.exit(1);
});

process.on("uncaughtException", (err) => {
  console.error("[UncaughtException]", err);
  process.exit(1);
});
