const express = require("express");
const { v4: uuidv4 } = require("uuid");
const Feed = require("../models/Feed");
const { cacheMiddleware, setCache, invalidateCache } = require("../middleware/cache");

const router = express.Router();

/**
 * GET /feed
 * Fetch all feeds, newest first.
 * Uses Redis cache middleware — returns cached data if available.
 */
router.get("/", cacheMiddleware, async (req, res) => {
  try {
    let feeds;
    if (global.useInMemoryDB) {
      console.log("📝 In-Memory DB: Fetching feeds");
      feeds = [...(global.inMemoryFeeds || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      feeds = await Feed.find().sort({ createdAt: -1 }).lean();
    }

    // Cache the result for subsequent requests
    await setCache(feeds);

    return res.status(200).json({
      success: true,
      source: global.useInMemoryDB ? "memory" : "database",
      count: feeds.length,
      data: feeds,
    });
  } catch (error) {
    console.error("❌ GET /feed error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch feeds",
      message: error.message,
    });
  }
});

/**
 * POST /feed
 * Create a new feed item.
 * - Validates input
 * - Saves to MongoDB (or In-Memory DB)
 * - Invalidates Redis cache
 * - Emits Socket.IO event for realtime updates
 */
router.post("/", async (req, res) => {
  try {
    const { title, content, author, category, tags } = req.body;

    // Input validation
    if (!title || !content || !author) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        message: "Title, content, and author are required fields",
      });
    }

    let feed;
    if (global.useInMemoryDB) {
      console.log("📝 In-Memory DB: Creating new feed");
      feed = {
        _id: `mem-feed-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        title: title.trim(),
        content: content.trim(),
        author: author.trim(),
        category: category || "general",
        tags: tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (!global.inMemoryFeeds) global.inMemoryFeeds = [];
      global.inMemoryFeeds.push(feed);
    } else {
      const createdFeed = await Feed.create({
        title: title.trim(),
        content: content.trim(),
        author: author.trim(),
        category: category || "general",
        tags: tags || [],
      });
      feed = createdFeed.toObject();
    }

    // Invalidate Redis cache so next GET fetches fresh data
    await invalidateCache();

    // Emit realtime event via Socket.IO
    const io = req.app.get("io");
    if (io) {
      const eventPayload = {
        eventId: uuidv4(), // Unique ID for deduplication on the client
        feed: feed,
        timestamp: Date.now(),
      };
      io.emit("feed:new", eventPayload);
      console.log(`📡 Socket.IO: Emitted 'feed:new' (eventId: ${eventPayload.eventId})`);
    }

    return res.status(201).json({
      success: true,
      message: "Feed created successfully",
      data: feed,
    });
  } catch (error) {
    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        message: messages.join(", "),
      });
    }

    console.error("❌ POST /feed error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Failed to create feed",
      message: error.message,
    });
  }
});

module.exports = router;
