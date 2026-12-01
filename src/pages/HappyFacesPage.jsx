import { useState, useEffect, useCallback } from "react";
import { FaStar, FaPen, FaTimes, FaCheckCircle, FaGoogle } from "react-icons/fa";
import "./HappyFacesPage.css";

const API_BASE = import.meta.env.VITE_API_URL || "";
const MEAL_PLANS = [
  "Daily Subscription",
  "Corporate Catering",
  "Custom Meal",
  "Event Catering",
];
const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

const HappyFacesPage = () => {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(5.0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Write a Review Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [mealPlan, setMealPlan] = useState("Daily Subscription");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/reviews`);
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;
      const data = await res.json();
      if (res.ok) {
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating ?? 5.0);
        setTotalCount(data.totalCount ?? 0);
      }
    } catch {
      // Keep empty state gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setSubmitError("");
    setSubmitted(false);
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen, closeModal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!name.trim() || !comment.trim()) {
      setSubmitError("Please enter your name and review.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mealPlan,
          rating,
          comment: comment.trim(),
          source: "Website",
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unable to submit right now. Please try again later.");
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit review.");
      }

      setSubmitted(true);
      setName("");
      setComment("");
      setRating(5);
      setMealPlan("Daily Subscription");
    } catch (err) {
      setSubmitError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeStars = hoverRating || rating;

  return (
    <div className="happy-faces-page">
      {/* Centered Hero Header */}
      <section className="hf-hero">
        <div className="hf-hero-glow" />
        <div className="container hf-hero-content">
          <span className="hf-tag">HAPPY FACES</span>
          <h1>What Our Customers Say</h1>
          <p className="hf-subtitle">
            Discover how freshly prepared, hygienic daily meals and catering
            have delighted families, students, and corporate teams across
            Agartala.
          </p>

          <div className="hf-hero-actions">
            {totalCount > 0 && (
              <div className="hf-rating-pill">
                <span className="hf-rating-score">
                  {Number(averageRating).toFixed(1)}
                </span>
                <div className="hf-rating-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FaStar
                      key={i}
                      className={
                        i < Math.round(averageRating) ? "star-on" : "star-off"
                      }
                    />
                  ))}
                </div>
                <span className="hf-rating-count">
                  ({totalCount} {totalCount === 1 ? "review" : "reviews"})
                </span>
              </div>
            )}

            <button
              type="button"
              className="hf-write-btn"
              onClick={() => setIsModalOpen(true)}
            >
              <FaPen />
              <span>Write a Review</span>
            </button>
          </div>
        </div>
      </section>

      {/* Masonry Reviews Grid */}
      <section className="hf-grid-section">
        <div className="container">
          {loading ? (
            <div className="hf-masonry">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="hf-skeleton-card" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="hf-empty-card">
              <div className="hf-empty-stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FaStar key={i} />
                ))}
              </div>
              <h3>No reviews published yet</h3>
              <p>
                Tried our daily meal subscription or event catering? Be the
                first to share your experience!
              </p>
              <button
                type="button"
                className="hf-write-btn"
                onClick={() => setIsModalOpen(true)}
              >
                <FaPen />
                <span>Write the First Review</span>
              </button>
            </div>
          ) : (
            <div className="hf-masonry">
              {reviews.map((rev) => (
                <article key={rev._id} className="hf-card">
                  <div className="hf-card-top">
                    <div className="hf-card-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <FaStar
                          key={i}
                          className={i < rev.rating ? "star-on" : "star-off"}
                        />
                      ))}
                    </div>
                    {rev.source === "Google" && (
                      <span className="hf-google-pill">
                        <FaGoogle /> Google
                      </span>
                    )}
                  </div>

                  <p className="hf-card-quote">{rev.comment}</p>

                  <div className="hf-card-author">
                    <div className="hf-avatar">{getInitials(rev.name)}</div>
                    <div>
                      <h4>{rev.name}</h4>
                      <span>{rev.mealPlan}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Write a Review Modal */}
      {isModalOpen && (
        <div className="hf-modal-backdrop" onClick={closeModal}>
          <div
            className="hf-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hf-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="hf-modal-close"
              onClick={closeModal}
              aria-label="Close modal"
            >
              <FaTimes />
            </button>

            {submitted ? (
              <div className="hf-modal-success">
                <div className="hf-success-icon">
                  <FaCheckCircle />
                </div>
                <h3>Thank You for Your Review!</h3>
                <p>
                  Your feedback has been submitted and will appear on Happy
                  Faces once approved by our team.
                </p>
                <button
                  type="button"
                  className="hf-submit-btn"
                  onClick={closeModal}
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="hf-modal-header">
                  <span className="hf-tag">SHARE YOUR FEEDBACK</span>
                  <h3 id="hf-modal-title">Write a Review</h3>
                  <p>
                    Tell us about the food quality, packaging, and delivery
                    experience.
                  </p>
                </div>

                <form className="hf-modal-form" onSubmit={handleSubmit}>
                  <div className="hf-form-group">
                    <label>Your Rating</label>
                    <div className="hf-star-picker-row">
                      <div
                        className="hf-star-picker"
                        onMouseLeave={() => setHoverRating(0)}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`hf-star-pick-btn ${
                              star <= activeStars ? "active" : ""
                            }`}
                            onMouseEnter={() => setHoverRating(star)}
                            onClick={() => setRating(star)}
                            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                          >
                            <FaStar />
                          </button>
                        ))}
                      </div>
                      <span className="hf-star-picker-label">
                        {RATING_LABELS[activeStars]}
                      </span>
                    </div>
                  </div>

                  <div className="hf-form-row">
                    <div className="hf-form-group">
                      <label htmlFor="hf-review-name">Your Name</label>
                      <input
                        id="hf-review-name"
                        type="text"
                        placeholder="e.g., Rahul Debbarma"
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="hf-form-group">
                      <label htmlFor="hf-review-plan">
                        Service / Meal Plan
                      </label>
                      <select
                        id="hf-review-plan"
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
                  </div>

                  <div className="hf-form-group">
                    <div className="hf-label-row">
                      <label htmlFor="hf-review-comment">Your Review</label>
                      <span className="hf-char-count">
                        {comment.length} / 600
                      </span>
                    </div>
                    <textarea
                      id="hf-review-comment"
                      rows={4}
                      maxLength={600}
                      placeholder="What did you enjoy most about YAMKITCH?"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      required
                    />
                  </div>

                  {submitError && (
                    <div className="hf-form-error">{submitError}</div>
                  )}

                  <div className="hf-modal-actions">
                    <button
                      type="button"
                      className="hf-cancel-btn"
                      onClick={closeModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="hf-submit-btn"
                      disabled={submitting}
                    >
                      {submitting ? "Submitting..." : "Submit Review"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HappyFacesPage;
