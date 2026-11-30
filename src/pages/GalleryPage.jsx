import { useState, useEffect, useCallback } from "react";
import { FaTimes, FaChevronLeft, FaChevronRight, FaImages, FaExpandAlt } from "react-icons/fa";
import "./GalleryPage.css";

const API_BASE = import.meta.env.VITE_API_URL || "";
const CATEGORIES = [
  "All",
  "Meals",
  "Kitchen & Hygiene",
  "Catering & Events",
  "Packaging & Delivery",
];

// Optimize Cloudinary delivery URLs on the fly
function optimizeCloudinaryUrl(url, width = 900) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
}

const GalleryPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/gallery`);
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "We're having trouble connecting to our kitchen gallery right now. Please try again in a moment."
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Unable to load our gallery photos right now."
        );
      }
      setItems(data.items || []);
    } catch (err) {
      const isSyntaxOrNetwork =
        err instanceof SyntaxError || err.name === "TypeError";
      setError(
        isSyntaxOrNetwork
          ? "We're having trouble connecting to our kitchen gallery right now. Please try again in a moment."
          : err.message || "Unable to load our gallery photos right now."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  const filteredItems =
    activeCategory === "All"
      ? items
      : items.filter((item) => item.category === activeCategory);

  const getCategoryCount = (cat) =>
    cat === "All" ? items.length : items.filter((i) => i.category === cat).length;

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
    );
  }, [filteredItems.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % filteredItems.length
    );
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  const activeItem =
    lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

  return (
    <div className="gallery-page">
      {/* Hero Banner */}
      <section className="gallery-hero">
        <div className="gallery-hero-glow" />
        <div className="container gallery-hero-content">
          <span className="gallery-tag">OUR GALLERY</span>
          <h1>Fresh From Our Kitchen &amp; Events</h1>
          <div className="gallery-gold-bar" />
          <p>
            A closer look at our freshly prepared daily meals, hygienic kitchen
            standards, packaging, and corporate catering setups across Agartala.
          </p>
        </div>
      </section>

      {/* Filter & Grid Section */}
      <section className="gallery-section">
        <div className="container">
          <div className="gallery-filters-wrap">
            <div className="gallery-filters">
              {CATEGORIES.map((cat) => {
                const count = getCategoryCount(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={activeCategory === cat ? "active" : ""}
                    onClick={() => {
                      setActiveCategory(cat);
                      setLightboxIndex(null);
                    }}
                  >
                    <span>{cat}</span>
                    {!loading && <span className="gallery-filter-count">{count}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="gallery-skeleton-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="gallery-skeleton-card" />
              ))}
            </div>
          ) : error ? (
            <div className="gallery-empty">
              <FaImages className="gallery-empty-icon" />
              <h3>Gallery is temporarily unavailable</h3>
              <p>{error}</p>
              <button
                type="button"
                className="gallery-retry-btn"
                onClick={fetchGallery}
              >
                Try Again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="gallery-empty">
              <FaImages className="gallery-empty-icon" />
              <h3>No photos in this category yet</h3>
              <p>Check back soon for fresh updates from YAMKITCH.</p>
            </div>
          ) : (
            <div className="gallery-grid">
              {filteredItems.map((item, idx) => (
                <article
                  key={item._id}
                  className="gallery-card"
                  onClick={() => setLightboxIndex(idx)}
                >
                  <div className="gallery-card-media">
                    <img
                      src={optimizeCloudinaryUrl(item.imageUrl, 900)}
                      alt={item.title || item.category || "YAMKITCH Gallery"}
                      loading="lazy"
                    />
                    <div className="gallery-card-top">
                      <span className="gallery-card-badge">{item.category}</span>
                      <span className="gallery-card-expand" aria-hidden="true">
                        <FaExpandAlt />
                      </span>
                    </div>
                  </div>

                  {(item.title || item.caption) && (
                    <div className="gallery-card-body">
                      {item.title && <h3>{item.title}</h3>}
                      {item.caption && <p>{item.caption}</p>}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activeItem && (
        <div className="gallery-lightbox" onClick={closeLightbox}>
          <button
            type="button"
            className="lightbox-close"
            onClick={closeLightbox}
            aria-label="Close lightbox"
          >
            <FaTimes />
          </button>

          {filteredItems.length > 1 && (
            <>
              <button
                type="button"
                className="lightbox-nav lightbox-prev"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous image"
              >
                <FaChevronLeft />
              </button>
              <button
                type="button"
                className="lightbox-nav lightbox-next"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next image"
              >
                <FaChevronRight />
              </button>
            </>
          )}

          <div
            className="lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={optimizeCloudinaryUrl(activeItem.imageUrl, 1600)}
              alt={activeItem.title || "YAMKITCH Gallery"}
            />
            <div className="lightbox-caption">
              <div className="lightbox-meta-row">
                <span className="gallery-card-badge">{activeItem.category}</span>
                <span className="lightbox-counter">
                  {lightboxIndex + 1} / {filteredItems.length}
                </span>
              </div>
              {activeItem.title && <h3>{activeItem.title}</h3>}
              {activeItem.caption && <p>{activeItem.caption}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryPage;
