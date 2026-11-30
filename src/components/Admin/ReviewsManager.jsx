import { useState, useEffect, useCallback } from "react";
import {
  FaStar,
  FaCheck,
  FaEyeSlash,
  FaTrash,
  FaPlus,
  FaSyncAlt,
  FaGoogle,
  FaGlobe,
} from "react-icons/fa";
import "./ReviewsManager.css";

const MEAL_PLANS = [
  "Daily Subscription",
  "Corporate Catering",
  "Custom Meal",
  "Event Catering",
];

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const ReviewsManager = ({ apiBase = "", showToast }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all"); // all | pending | approved

  // Add review form (e.g. importing Google Reviews)
  const [name, setName] = useState("");
  const [mealPlan, setMealPlan] = useState("Daily Subscription");
  const [rating, setRating] = useState(5);
  const [source, setSource] = useState("Google");
  const [comment, setComment] = useState("");
  const [adding, setAdding] = useState(false);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/reviews?all=true`);
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        showToast?.("Backend server is unreachable.");
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setReviews(data.reviews || []);
      }
    } catch {
      showToast?.("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [apiBase, showToast]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) return;
    setAdding(true);
    try {
      const res = await fetch(`${apiBase}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mealPlan,
          rating: Number(rating),
          comment: comment.trim(),
          source,
          isApproved: true,
        }),
      });
      if (res.ok) {
        showToast?.("Review added and published!");
        setName("");
        setComment("");
        setRating(5);
        fetchReviews();
      } else {
        const data = await res.json();
        showToast?.(data.error || "Failed to add review");
      }
    } catch {
      showToast?.("Failed to add review");
    } finally {
      setAdding(false);
    }
  };

  const handleToggleApprove = async (rev) => {
    const nextVal = !rev.isApproved;
    try {
      const res = await fetch(`${apiBase}/api/reviews/${rev._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: nextVal }),
      });
      if (res.ok) {
        showToast?.(nextVal ? "Review approved & live!" : "Review hidden");
        fetchReviews();
      }
    } catch {
      showToast?.("Failed to update review");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      const res = await fetch(`${apiBase}/api/reviews/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast?.("Review deleted");
        fetchReviews();
      }
    } catch {
      showToast?.("Failed to delete review");
    }
  };

  const pendingCount = reviews.filter((r) => !r.isApproved).length;
  const approvedCount = reviews.filter((r) => r.isApproved).length;

  const filteredReviews = reviews.filter((r) => {
    if (filter === "pending") return !r.isApproved;
    if (filter === "approved") return r.isApproved;
    return true;
  });

  return (
    <div className="reviews-manager">
      {/* Add / Import Review Card */}
      <form className="rm-add-card" onSubmit={handleAddReview}>
        <div className="rm-card-header">
          <div>
            <h3>
              <FaPlus /> Add or Import Review
            </h3>
            <p>
              Publish a customer review or copy over an existing Google Review
              to show on the homepage.
            </p>
          </div>
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={fetchReviews}
            disabled={loading}
          >
            <FaSyncAlt /> Refresh
          </button>
        </div>

        <div className="rm-form-grid">
          <div className="rm-field">
            <label>Customer Name</label>
            <input
              type="text"
              placeholder="e.g., Ananya Roy"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="rm-field">
            <label>Meal Plan</label>
            <select
              value={mealPlan}
              onChange={(e) => setMealPlan(e.target.value)}
            >
              {MEAL_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </div>

          <div className="rm-field">
            <label>Rating</label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="rm-field">
            <label>Source</label>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="Google">Google</option>
              <option value="Website">Website</option>
            </select>
          </div>
        </div>

        <div className="rm-comment-row">
          <textarea
            rows={2}
            placeholder="Paste or write the review comment..."
            maxLength={600}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <button type="submit" className="rm-add-btn" disabled={adding}>
            <FaPlus /> {adding ? "Publishing..." : "Publish Review"}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="rm-filter-bar">
        <div className="rm-filter-pills">
          <button
            type="button"
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            All ({reviews.length})
          </button>
          <button
            type="button"
            className={filter === "pending" ? "active" : ""}
            onClick={() => setFilter("pending")}
          >
            Pending Approval ({pendingCount})
          </button>
          <button
            type="button"
            className={filter === "approved" ? "active" : ""}
            onClick={() => setFilter("approved")}
          >
            Approved ({approvedCount})
          </button>
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="admin-empty">Loading reviews...</div>
      ) : filteredReviews.length === 0 ? (
        <div className="admin-empty">No reviews in this view yet.</div>
      ) : (
        <div className="rm-grid">
          {filteredReviews.map((rev) => (
            <div
              key={rev._id}
              className={`rm-card ${!rev.isApproved ? "is-pending" : ""}`}
            >
              <div className="rm-card-top">
                <div className="rm-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FaStar
                      key={i}
                      className={i < rev.rating ? "star-on" : "star-off"}
                    />
                  ))}
                </div>
                <div className="rm-badges">
                  <span className="rm-source-badge">
                    {rev.source === "Google" ? <FaGoogle /> : <FaGlobe />}{" "}
                    {rev.source}
                  </span>
                  <span
                    className={`rm-status-pill ${
                      rev.isApproved ? "approved" : "pending"
                    }`}
                  >
                    {rev.isApproved ? "Approved" : "Pending"}
                  </span>
                </div>
              </div>

              <p className="rm-comment">“{rev.comment}”</p>

              <div className="rm-card-footer">
                <div className="rm-author">
                  <div className="rm-avatar">{getInitials(rev.name)}</div>
                  <div>
                    <strong>{rev.name}</strong>
                    <span>
                      {rev.mealPlan}
                      {rev.createdAt ? ` • ${formatDate(rev.createdAt)}` : ""}
                    </span>
                  </div>
                </div>

                <div className="rm-actions">
                  <button
                    type="button"
                    className={`rm-approve-btn ${
                      rev.isApproved ? "is-hide" : "is-approve"
                    }`}
                    onClick={() => handleToggleApprove(rev)}
                  >
                    {rev.isApproved ? (
                      <>
                        <FaEyeSlash /> Hide
                      </>
                    ) : (
                      <>
                        <FaCheck /> Approve
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="icon-danger-btn"
                    onClick={() => handleDelete(rev._id)}
                    title="Delete review"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsManager;
