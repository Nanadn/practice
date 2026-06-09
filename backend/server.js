require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const { connectRedis } = require("./config/redis");
const feedRoutes = require("./routes/feed");

// ─── App Setup ───────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

// ─── Socket.IO Setup ─────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
  // Performance & reliability settings
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ["websocket", "polling"],
});

// Attach io instance to Express app so routes can access it
app.set("io", io);

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json({ limit: "10kb" })); // Limit body size for security
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} | ${req.method} ${req.originalUrl}`);
  next();
});

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/feed", feedRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err.message);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ─── Socket.IO Connection Handling ───────────────────────────────────────────
const connectedClients = new Set();

io.on("connection", (socket) => {
  connectedClients.add(socket.id);
  console.log(
    `🔌 Client connected: ${socket.id} (Total: ${connectedClients.size})`
  );

  // Send connection confirmation to the client
  socket.emit("connection:established", {
    socketId: socket.id,
    timestamp: Date.now(),
    message: "Connected to coaching feed server",
  });

  // Handle client requesting feed refresh
  socket.on("feed:request-refresh", async () => {
    console.log(`🔄 Client ${socket.id} requested feed refresh`);
    // Client can request a full refresh if they detect missed events
    const Feed = require("./models/Feed");
    try {
      const feeds = await Feed.find().sort({ createdAt: -1 }).lean();
      socket.emit("feed:refresh", {
        eventId: require("uuid").v4(),
        feeds,
        timestamp: Date.now(),
      });
    } catch (error) {
      socket.emit("feed:error", { message: "Failed to refresh feeds" });
    }
  });

  // Handle disconnect
  socket.on("disconnect", (reason) => {
    connectedClients.delete(socket.id);
    console.log(
      `🔌 Client disconnected: ${socket.id} (Reason: ${reason}, Total: ${connectedClients.size})`
    );
  });

  // Handle errors on individual sockets
  socket.on("error", (error) => {
    console.error(`❌ Socket error [${socket.id}]:`, error.message);
  });
});

// ─── Server Startup ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Connect to Redis (non-blocking — app works without it)
    await connectRedis();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════╗
║   🚀 Coaching Feed Server                    ║
║   Port:       ${PORT}                            ║
║   Socket.IO:  Enabled                        ║
║   Redis:      Caching layer active           ║
║   MongoDB:    Connected                      ║
╚══════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error.message);
    process.exit(1);
  }
};

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n⚠️  Received ${signal}. Shutting down gracefully...`);

  // Close Socket.IO connections
  io.close(() => {
    console.log("🔌 Socket.IO connections closed");
  });

  // Close HTTP server
  server.close(() => {
    console.log("🌐 HTTP server closed");
  });

  // Close MongoDB connection
  const mongoose = require("mongoose");
  await mongoose.connection.close();
  console.log("🍃 MongoDB connection closed");

  process.exit(0);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Rejection:", reason);
});

startServer();
