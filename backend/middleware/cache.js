const { getRedisClient, isRedisReady } = require("../config/redis");

const CACHE_KEY = "feeds:all";
const CACHE_TTL = 30; // Cache TTL in seconds

/**
 * Redis cache middleware for GET /feed.
 * - If Redis is available and cache hit → returns cached data.
 * - If Redis is unavailable or cache miss → proceeds to the route handler.
 * - Gracefully degrades without Redis.
 */
const cacheMiddleware = async (req, res, next) => {
  // Skip cache if Redis is not ready
  if (!isRedisReady()) {
    console.log("⚠️  Cache SKIP: Redis not available");
    return next();
  }

  try {
    const client = getRedisClient();
    const cachedData = await client.get(CACHE_KEY);

    if (cachedData) {
      console.log("✅ Cache HIT: Returning cached feeds");
      const parsed = JSON.parse(cachedData);
      return res.status(200).json({
        success: true,
        source: "cache",
        count: parsed.length,
        data: parsed,
      });
    }

    console.log("📭 Cache MISS: Fetching from database");
    next();
  } catch (error) {
    console.error("❌ Cache middleware error:", error.message);
    // On error, proceed without cache
    next();
  }
};

/**
 * Set feeds data in Redis cache.
 * @param {Array} feeds - Array of feed objects to cache.
 */
const setCache = async (feeds) => {
  if (!isRedisReady()) return;

  try {
    const client = getRedisClient();
    await client.setEx(CACHE_KEY, CACHE_TTL, JSON.stringify(feeds));
    console.log(`✅ Cache SET: ${feeds.length} feeds cached (TTL: ${CACHE_TTL}s)`);
  } catch (error) {
    console.error("❌ Cache SET error:", error.message);
  }
};

/**
 * Invalidate (delete) the feeds cache.
 * Called after a new feed is created to ensure fresh data.
 */
const invalidateCache = async () => {
  if (!isRedisReady()) return;

  try {
    const client = getRedisClient();
    await client.del(CACHE_KEY);
    console.log("🗑️  Cache INVALIDATED");
  } catch (error) {
    console.error("❌ Cache INVALIDATE error:", error.message);
  }
};

module.exports = { cacheMiddleware, setCache, invalidateCache };
