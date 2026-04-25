const Redis = require("ioredis");

let redisClient;
let redisSub; // separate subscriber connection for pub/sub

const connectRedis = () => {
  redisClient = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 100, 3000),
    lazyConnect: false,
  });

  redisClient.on("connect", () => console.log("[Redis] Connected"));
  redisClient.on("error", (err) => console.error("[Redis] Error:", err.message));
  redisClient.on("reconnecting", () => console.warn("[Redis] Reconnecting..."));

  // Separate connection for subscriptions
  redisSub = redisClient.duplicate();

  return redisClient;
};

const getRedis = () => {
  if (!redisClient) throw new Error("Redis not initialised. Call connectRedis() first.");
  return redisClient;
};

const getRedisSub = () => {
  if (!redisSub) throw new Error("Redis subscriber not initialised.");
  return redisSub;
};

module.exports = { connectRedis, getRedis, getRedisSub };
