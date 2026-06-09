const { createClient } = require("redis");

let redisClient = null;
let isRedisConnected = false;

/**
 * Create and connect Redis client with reconnection strategy.
 * Gracefully degrades if Redis is unavailable (cache miss → DB fallback).
 */
const connectRedis = async () => {
  try {
    redisClient = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.warn("⚠️  Redis: Max reconnect attempts reached. Giving up.");
            return new Error("Max reconnect attempts reached");
          }
          // Exponential backoff: 100ms, 200ms, 400ms, ... up to 3s
          const delay = Math.min(retries * 100, 3000);
          console.log(`🔄 Redis reconnecting in ${delay}ms (attempt ${retries})...`);
          return delay;
        },
      },
    });

    redisClient.on("connect", () => {
      console.log("✅ Redis connected");
      isRedisConnected = true;
    });

    redisClient.on("error", (err) => {
      console.error("❌ Redis error:", err.message);
      isRedisConnected = false;
    });

    redisClient.on("reconnecting", () => {
      console.log("🔄 Redis reconnecting...");
      isRedisConnected = false;
    });

    redisClient.on("end", () => {
      console.warn("⚠️  Redis connection closed");
      isRedisConnected = false;
    });

    await redisClient.connect();
  } catch (error) {
    console.error("❌ Redis connection failed:", error.message);
    console.warn("⚠️  Application will run without Redis caching");
    isRedisConnected = false;
  }
};

/**
 * Get the Redis client instance.
 */
const getRedisClient = () => redisClient;

/**
 * Check if Redis is currently connected and usable.
 */
const isRedisReady = () => isRedisConnected && redisClient?.isReady;

module.exports = { connectRedis, getRedisClient, isRedisReady };
