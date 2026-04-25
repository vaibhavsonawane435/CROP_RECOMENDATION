const { getRedis, getRedisSub } = require("../config/redis");

// ─── Generic cache helpers ─────────────────────────────────────────────────

const cacheGet = async (key) => {
  try {
    const val = await getRedis().get(key);
    return val ? JSON.parse(val) : null;
  } catch (_) { return null; }
};

const cacheSet = async (key, data, ttlSeconds = 300) => {
  try {
    await getRedis().setex(key, ttlSeconds, JSON.stringify(data));
  } catch (_) {}
};

const cacheDel = async (...keys) => {
  try {
    await getRedis().del(...keys);
  } catch (_) {}
};

// ─── Rate limiting (Redis-backed) ─────────────────────────────────────────

const incrementRateLimit = async (key, windowSeconds = 60) => {
  const redis = getRedis();
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, windowSeconds);
  return count;
};

// ─── Pub/Sub ──────────────────────────────────────────────────────────────

const publish = async (channel, data) => {
  try {
    await getRedis().publish(channel, JSON.stringify(data));
  } catch (err) {
    console.error("[Redis] publish error:", err.message);
  }
};

const subscribe = (channel, handler) => {
  const sub = getRedisSub();
  sub.subscribe(channel, (err) => {
    if (err) console.error(`[Redis] subscribe error on ${channel}:`, err.message);
    else console.log(`[Redis] Subscribed to channel: ${channel}`);
  });
  sub.on("message", (ch, message) => {
    if (ch === channel) {
      try { handler(JSON.parse(message)); }
      catch (e) { console.error("[Redis] message parse error:", e); }
    }
  });
};

// ─── Session helpers ──────────────────────────────────────────────────────

const setUserSocket = async (userId, socketId) => {
  await cacheSet(`socket:user:${userId}`, socketId, 86400); // 24h
};

const getUserSocket = async (userId) => {
  return cacheGet(`socket:user:${userId}`);
};

const removeUserSocket = async (userId) => {
  await cacheDel(`socket:user:${userId}`);
};

module.exports = {
  cacheGet, cacheSet, cacheDel,
  incrementRateLimit,
  publish, subscribe,
  setUserSocket, getUserSocket, removeUserSocket,
};
