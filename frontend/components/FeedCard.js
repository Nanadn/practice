/**
 * FeedCard - Displays a single feed item with category badge,
 * author avatar, relative time, and optional "NEW" badge.
 */
export default function FeedCard({ feed, isNew = false }) {
  const getInitials = (name) => {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRelativeTime = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 5) return "Just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString();
  };

  const categoryEmojis = {
    motivation: "🔥",
    fitness: "💪",
    nutrition: "🥗",
    mindset: "🧠",
    recovery: "🧘",
    general: "📌",
  };

  return (
    <div className={`feed-card ${isNew ? "new-feed" : ""}`} id={`feed-${feed._id}`}>
      {isNew && <span className="new-badge">✨ NEW</span>}

      <div className="feed-card-header">
        <h3 className="feed-card-title">{feed.title}</h3>
        <span className={`feed-card-category ${feed.category}`}>
          {categoryEmojis[feed.category] || "📌"} {feed.category}
        </span>
      </div>

      <p className="feed-card-content">{feed.content}</p>

      {feed.tags && feed.tags.length > 0 && (
        <div className="feed-card-tags">
          {feed.tags.map((tag, i) => (
            <span key={i} className="feed-tag">#{tag}</span>
          ))}
        </div>
      )}

      <div className="feed-card-footer">
        <div className="feed-card-author">
          <div className="feed-card-author-avatar">
            {getInitials(feed.author)}
          </div>
          <span>{feed.author}</span>
        </div>
        <span className="feed-card-time">
          {getRelativeTime(feed.createdAt)}
        </span>
      </div>
    </div>
  );
}
