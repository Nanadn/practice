import { useState, useCallback } from "react";
import Head from "next/head";
import FeedForm from "../components/FeedForm";

/**
 * Admin Page - Create new coaching feed items.
 * Posts to POST /feed API which triggers:
 * - MongoDB save
 * - Redis cache invalidation
 * - Socket.IO broadcast to all clients
 */
export default function Admin() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleSubmit = useCallback(async (feedData) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(feedData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to create feed");
      }

      if (data.success) {
        showToast("success", `✅ "${feedData.title}" published successfully!`);
        return true; // Signal form to reset
      } else {
        throw new Error(data.message || "Something went wrong");
      }
    } catch (err) {
      console.error("❌ Submit error:", err.message);
      showToast("error", `❌ ${err.message}`);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [showToast]);

  return (
    <>
      <Head>
        <title>CoachFeed - Admin</title>
        <meta name="description" content="Create new coaching feed posts" />
      </Head>

      <div className="admin-container">
        <div className="page-header">
          <h1 className="page-title">Create Feed</h1>
          <p className="page-subtitle">
            Publish a new coaching insight. It will appear in realtime for all users.
          </p>
        </div>

        <FeedForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
      </div>

      {/* Toast notifications */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        </div>
      )}
    </>
  );
}
