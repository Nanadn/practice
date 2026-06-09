import { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { useSocket } from "../context/SocketContext";
import FeedCard from "../components/FeedCard";

/**
 * Home Page - Displays all coaching feeds in realtime.
 * - Fetches feeds from GET /feed on mount
 * - Listens for 'feed:new' Socket.IO events for live updates
 * - Handles 'feed:refresh' for full refresh after reconnection
 * - Deduplicates events using eventId tracking
 */
export default function Home() {
  const [feeds, setFeeds] = useState([]);
  const [newFeedIds, setNewFeedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { socket, isConnected, isNewEvent } = useSocket();

  // Fetch feeds from API
  const fetchFeeds = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/feed");
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      if (data.success) {
        setFeeds(data.data);
      } else {
        throw new Error(data.message || "Failed to fetch feeds");
      }
    } catch (err) {
      console.error("❌ Fetch feeds error:", err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchFeeds();
  }, [fetchFeeds]);

  // Socket.IO event listeners for realtime updates
  useEffect(() => {
    if (!socket) return;

    // Handle new feed event (realtime)
    const handleNewFeed = (payload) => {
      // Deduplicate using eventId
      if (!isNewEvent(payload.eventId)) return;

      console.log("📡 New feed received:", payload.feed.title);
      setFeeds((prev) => {
        // Prevent duplicate feeds by checking _id
        if (prev.some((f) => f._id === payload.feed._id)) return prev;
        return [payload.feed, ...prev];
      });

      // Mark as new for animation
      setNewFeedIds((prev) => new Set([...prev, payload.feed._id]));
      // Remove "new" badge after animation
      setTimeout(() => {
        setNewFeedIds((prev) => {
          const next = new Set(prev);
          next.delete(payload.feed._id);
          return next;
        });
      }, 3500);
    };

    // Handle full refresh (after reconnection)
    const handleRefresh = (payload) => {
      if (!isNewEvent(payload.eventId)) return;
      console.log("🔄 Full feed refresh received");
      setFeeds(payload.feeds);
    };

    // Handle errors from server
    const handleError = (payload) => {
      console.error("❌ Socket error:", payload.message);
    };

    socket.on("feed:new", handleNewFeed);
    socket.on("feed:refresh", handleRefresh);
    socket.on("feed:error", handleError);

    return () => {
      socket.off("feed:new", handleNewFeed);
      socket.off("feed:refresh", handleRefresh);
      socket.off("feed:error", handleError);
    };
  }, [socket, isNewEvent]);

  // Render loading state
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p className="loading-text">Loading coaching feeds...</p>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="error-container">
        <div className="error-icon">⚠️</div>
        <h2 className="error-title">Failed to Load Feeds</h2>
        <p className="error-message">{error}</p>
        <button className="btn btn-primary" onClick={() => { setLoading(true); fetchFeeds(); }}>
          🔄 Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>CoachFeed - Home</title>
        <meta name="description" content="View realtime coaching feeds with live updates" />
      </Head>

      <div className="page-header">
        <h1 className="page-title">Coaching Feed</h1>
        <p className="page-subtitle">
          Realtime coaching insights — {feeds.length} post{feeds.length !== 1 ? "s" : ""}
          {isConnected && " • 🟢 Live updates active"}
        </p>
      </div>

      {feeds.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <p className="empty-state-text">
            No feeds yet. Head to the Admin page to create your first coaching post!
          </p>
        </div>
      ) : (
        <div className="feed-grid" id="feed-grid">
          {feeds.map((feed) => (
            <FeedCard
              key={feed._id}
              feed={feed}
              isNew={newFeedIds.has(feed._id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
