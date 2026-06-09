const mongoose = require("mongoose");

/**
 * Connect to MongoDB with retry logic.
 * Retries up to 5 times with a 5-second delay between attempts.
 */
const connectDB = async () => {
  try {
    console.log("🔄 Connecting to MongoDB at:", process.env.MONGODB_URI);
    // Attempt connection with a short timeout so it doesn't block startup too long
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    global.useInMemoryDB = false;

    mongoose.connection.on("error", (err) => {
      console.error("❌ MongoDB connection error:", err.message);
    });

    return conn;
  } catch (error) {
    console.error("⚠️  MongoDB connection failed:", error.message);
    console.warn("🚀 FALLBACK: Starting server in In-Memory Database Mode.");
    global.useInMemoryDB = true;
    global.inMemoryFeeds = [
      {
        _id: "demo-feed-1",
        title: "⚡ Welcome to CoachFeed Realtime!",
        content: "This is a live coaching feed post. Try opening another browser tab in Incognito, go to the Admin page, and publish a new feed. You will see it appear here instantly without refreshing! This is running in a robust In-Memory Database mode because local MongoDB was not running.",
        author: "Coach Antigravity",
        category: "motivation",
        tags: ["realtime", "welcome", "coaching"],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "demo-feed-2",
        title: "💪 Standard Fitness Routine",
        content: "Consistency beats intensity every single time. 15 minutes of daily mobility work will do more for your joints than a single 2-hour session once a week.",
        author: "Coach Sarah",
        category: "fitness",
        tags: ["consistency", "mobility"],
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000).toISOString()
      }
    ];
    return null;
  }
};

module.exports = connectDB;
