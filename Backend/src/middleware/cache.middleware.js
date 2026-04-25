const { cacheGet, cacheSet } = require("../services/redis.service");

/**
 * Redis cache middleware
 * Caches GET responses by URL key for `ttl` seconds
 *
 * Usage:
 *   router.get("/prices", cacheMiddleware(900), getPrices)
 */
const cacheMiddleware = (ttlSeconds = 300) => async (req, res, next) => {
  // Only cache GET requests
  if (req.method !== "GET") return next();

  const key = `http:cache:${req.originalUrl}`;
  try {
    const cached = await cacheGet(key);
    if (cached) {
      return res.status(200).json({ ...cached, source: "cache" });
    }
  } catch (_) {}

  // Intercept res.json to cache the response
  const originalJson = res.json.bind(res);
  res.json = async (body) => {
    if (res.statusCode === 200 && body?.success) {
      try { await cacheSet(key, body, ttlSeconds); } catch (_) {}
    }
    return originalJson(body);
  };

  next();
};

module.exports = { cacheMiddleware };
