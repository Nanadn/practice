import { useState } from "react";

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "motivation", label: "Motivation" },
  { value: "fitness", label: "Fitness" },
  { value: "nutrition", label: "Nutrition" },
  { value: "mindset", label: "Mindset" },
  { value: "recovery", label: "Recovery" },
];

/**
 * FeedForm - Form component for creating new feed items.
 * Features: tag input, category selection, loading state, validation.
 */
export default function FeedForm({ onSubmit, isSubmitting }) {
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    author: "",
    category: "general",
  });
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.content.trim()) newErrors.content = "Content is required";
    if (!formData.author.trim()) newErrors.author = "Author is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags((prev) => [...prev, tag]);
      setTagInput("");
    }
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const success = await onSubmit({ ...formData, tags });

    if (success) {
      setFormData({ title: "", content: "", author: "", category: "general" });
      setTags([]);
      setErrors({});
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-card" id="feed-form">
      <div className="form-group">
        <label className="form-label" htmlFor="title">Title</label>
        <input
          id="title" name="title" type="text" className="form-input"
          placeholder="Enter a compelling title..." value={formData.title}
          onChange={handleChange} maxLength={200}
        />
        {errors.title && <small style={{ color: "#ef4444", marginTop: 4, display: "block" }}>{errors.title}</small>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="content">Content</label>
        <textarea
          id="content" name="content" className="form-textarea"
          placeholder="Share your coaching insight..." value={formData.content}
          onChange={handleChange} maxLength={2000}
        />
        {errors.content && <small style={{ color: "#ef4444", marginTop: 4, display: "block" }}>{errors.content}</small>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="author">Author</label>
        <input
          id="author" name="author" type="text" className="form-input"
          placeholder="Your name..." value={formData.author}
          onChange={handleChange} maxLength={100}
        />
        {errors.author && <small style={{ color: "#ef4444", marginTop: 4, display: "block" }}>{errors.author}</small>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="category">Category</label>
        <select
          id="category" name="category" className="form-select"
          value={formData.category} onChange={handleChange}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>{cat.label}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">Tags (max 5)</label>
        <div className="form-tags-input-wrapper">
          <input
            type="text" className="form-input" placeholder="Add a tag..."
            value={tagInput} onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown} maxLength={30}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddTag}
            disabled={!tagInput.trim() || tags.length >= 5}>
            Add
          </button>
        </div>
        {tags.length > 0 && (
          <div className="form-tags">
            {tags.map((tag) => (
              <span key={tag} className="form-tag">
                #{tag}
                <button type="button" className="form-tag-remove" onClick={() => handleRemoveTag(tag)}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={isSubmitting} id="submit-feed-btn">
        {isSubmitting ? (
          <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></span> Publishing...</>
        ) : (
          <>🚀 Publish Feed</>
        )}
      </button>
    </form>
  );
}
