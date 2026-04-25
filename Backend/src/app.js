const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const path = require("path");

const { generalLimiter, authLimiter, otpLimiter, aiLimiter } = require("./middleware/rateLimit.middleware");
const { errorMiddleware } = require("./middleware/error.middleware");

// ─── Route imports ────────────────────────────────────────────────────────
const authRoutes         = require("./routes/auth.routes");
const userRoutes         = require("./routes/user.routes");
const farmRoutes         = require("./routes/farm.routes");
const cropRoutes         = require("./routes/crop.routes");
const aiRoutes           = require("./routes/ai.routes");
const financeRoutes      = require("./routes/finance.routes");
const marketRoutes       = require("./routes/market.routes");
const communityRoutes    = require("./routes/community.routes");
const landRoutes         = require("./routes/land.routes");
const landSaleRoutes     = require("./routes/landSale.routes");
const equipmentRoutes    = require("./routes/equipment.routes");
const weatherRoutes      = require("./routes/weather.routes");
const notificationRoutes = require("./routes/notification.routes");
const chatRoutes         = require("./routes/chat.routes");

const app = express();

// ─── CORS ─────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Body parsers ─────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// ─── Static files (uploaded images in dev) ───────────────────────────────
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// ─── HTTP logger ──────────────────────────────────────────────────────────
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// ─── Global rate limiter ──────────────────────────────────────────────────
app.use("/api", generalLimiter);

// ─── Health check ─────────────────────────────────────────────────────────
app.get("/health", (req, res) =>
  res.status(200).json({
    success: true,
    service: "Farmer Connect API",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  })
);

// ─── API Routes ───────────────────────────────────────────────────────────
app.use("/api/auth",          authLimiter,  authRoutes);
app.use("/api/users",                       userRoutes);
app.use("/api/farms",                       farmRoutes);
app.use("/api/crops",                       cropRoutes);
app.use("/api/ai",            aiLimiter,    aiRoutes);
app.use("/api/finance",                     financeRoutes);
app.use("/api/market",                      marketRoutes);
app.use("/api/community",                   communityRoutes);
app.use("/api/land",                        landRoutes);
app.use("/api/land-sale",                   landSaleRoutes);
app.use("/api/equipment",                   equipmentRoutes);
app.use("/api/weather",                     weatherRoutes);
app.use("/api/notifications",               notificationRoutes);
app.use("/api/chat",                        chatRoutes);

// ─── 404 ──────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ─── Global error handler ─────────────────────────────────────────────────
app.use(errorMiddleware);

module.exports = app;
