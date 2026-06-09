const mongoose = require("mongoose");

/**
 * Feed Schema - represents a coaching feed item.
 * Each feed has a title, content, author, category, and timestamp.
 */
const feedSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
      maxlength: [2000, "Content cannot exceed 2000 characters"],
    },
    author: {
      type: String,
      required: [true, "Author is required"],
      trim: true,
      maxlength: [100, "Author name cannot exceed 100 characters"],
    },
    category: {
      type: String,
      enum: ["motivation", "fitness", "nutrition", "mindset", "recovery", "general"],
      default: "general",
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// Index for efficient querying by creation date (feeds are shown newest first)
feedSchema.index({ createdAt: -1 });

// Index for category-based filtering
feedSchema.index({ category: 1 });

const Feed = mongoose.model("Feed", feedSchema);

module.exports = Feed;
