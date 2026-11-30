import { useState, useEffect, useCallback } from "react";
import {
  FaStar,
  FaQuoteLeft,
  FaGoogle,
  FaCheckCircle,
  FaPen,
  FaTimes,
} from "react-icons/fa";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import "./ReviewsSection.css";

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

const ReviewsSection = () => {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(5.0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [mealPlan, setMealPlan] = useState("Daily Subscription");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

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
      // Silently keep empty state if backend is unreachable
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
    <section className="reviews-section" id="reviews">
      <div className="reviews-glow" />
      <div className="container">
        <div className="reviews-header">
          <div className="reviews-header-left">
            <span className="reviews-tag">CUSTOMER REVIEWS</span>
            <h2>Loved by Families &amp; Teams Across Agartala</h2>
            <div className="reviews-gold-bar" />
          </div>

          <div className="reviews-header-right">
            {totalCount > 0 && (
              <div className="reviews-summary-pill">
                <span className="reviews-summary-score">
                  {Number(averageRating).toFixed(1)}
                </span>
                <div className="reviews-summary-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FaStar
                      key={i}
                      className={
                        i < Math.round(averageRating) ? "star-filled" : "star-muted"
                      }
                    />
                  ))}
                </div>
                <span className="reviews-summary-count">
                  ({totalCount} {totalCount === 1 ? "review" : "reviews"})
                </span>
              </div>
            )}

            <button
              type="button"
              className="reviews-write-btn"
              onClick={() => setIsModalOpen(true)}
            >
              <FaPen />
              <span>Write a Review</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="reviews-skeleton-row">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="reviews-skeleton-card" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="reviews-empty-card">
            <div className="reviews-empty-stars">
              {Array.from({ length: 5 }).map((_, i) => (
                <FaStar key={i} />
              ))}
            </div>
            <h3>Share Your Experience With YAMKITCH</h3>
            <p>
              Tried our daily meal subscription or event catering? Be the first
              to leave a review!
            </p>
            <button
              type="button"
              className="reviews-write-btn"
              onClick={() => setIsModalOpen(true)}
            >
              <FaPen />
              <span>Write the First Review</span>
            </button>
          </div>
        ) : (
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={22}
            slidesPerView={1}
            pagination={{ clickable: true }}
            autoplay={{ delay: 4500, disableOnInteraction: false }}
            breakpoints={{
              768: { slidesPerView: 2 },
              1080: { slidesPerView: 3 },
            }}
            className="reviews-swiper"
          >
            {reviews.map((rev) => (
              <SwiperSlide key={rev._id}>
                <article className="testimonial-card">
                  <div className="testimonial-top">
                    <div className="testimonial-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <FaStar
                          key={i}
                          className={
                            i < rev.rating ? "star-filled" : "star-muted"
                          }
                        />
                      ))}
                    </div>
                    <FaQuoteLeft className="testimonial-quote-icon" />
                  </div>

                  <p className="testimonial-comment">“{rev.comment}”</p>

                  <div className="testimonial-footer">
                    <div className="testimonial-author">
                      <div className="testimonial-avatar">
                        {getInitials(rev.name)}
                      </div>
                      <div>
                        <h4>{rev.name}</h4>
                        <span>{rev.mealPlan}</span>
                      </div>
                    </div>

                    <span
                      className={`testimonial-source ${
                        rev.source === "Google" ? "is-google" : ""
                      }`}
                    >
                      {rev.source === "Google" ? (
                        <>
                          <FaGoogle /> Google
                        </>
                      ) : (
                        <>
                          <FaCheckCircle /> Verified
                        </>
                      )}
                    </span>
                  </div>
                </article>
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>

      {/* Write a Review Modal */}
      {isModalOpen && (
        <div className="review-modal-backdrop" onClick={closeModal}>
          <div
            className="review-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="review-modal-close"
              onClick={closeModal}
              aria-label="Close modal"
            >
              <FaTimes />
            </button>

            {submitted ? (
              <div className="review-modal-success">
                <div className="review-success-icon">
                  <FaCheckCircle />
                </div>
                <h3>Thank You for Your Review!</h3>
                <p>
                  Your feedback has been submitted and will appear on our
                  homepage once approved by our team.
                </p>
                <button
                  type="button"
                  className="review-submit-btn"
                  onClick={closeModal}
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="review-modal-header">
                  <span className="reviews-tag">SHARE YOUR FEEDBACK</span>
                  <h3 id="review-modal-title">Write a Review</h3>
                  <p>
                    Tell us about the food quality, packaging, and delivery
                    experience.
                  </p>
                </div>

                <form className="review-modal-form" onSubmit={handleSubmit}>
                  <div className="review-form-group">
                    <label>Your Rating</label>
                    <div className="star-picker-row">
                      <div
                        className="star-picker"
                        onMouseLeave={() => setHoverRating(0)}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`star-pick-btn ${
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
                      <span className="star-picker-label">
                        {RATING_LABELS[activeStars]}
                      </span>
                    </div>
                  </div>

                  <div className="review-form-row">
                    <div className="review-form-group">
                      <label htmlFor="review-name">Your Name</label>
                      <input
                        id="review-name"
                        type="text"
                        placeholder="e.g., Rahul Debbarma"
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="review-form-group">
                      <label htmlFor="review-plan">Service / Meal Plan</label>
                      <select
                        id="review-plan"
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

                  <div className="review-form-group">
                    <div className="review-label-row">
                      <label htmlFor="review-comment">Your Review</label>
                      <span className="review-char-count">
                        {comment.length} / 600
                      </span>
                    </div>
                    <textarea
                      id="review-comment"
                      rows={4}
                      maxLength={600}
                      placeholder="What did you enjoy most about YAMKITCH?"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      required
                    />
                  </div>

                  {submitError && (
                    <div className="review-form-error">{submitError}</div>
                  )}

                  <div className="review-modal-actions">
                    <button
                      type="button"
                      className="review-cancel-btn"
                      onClick={closeModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="review-submit-btn"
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
    </section>
  );
};

export default ReviewsSection;
