import { useState, useEffect, useCallback, useRef } from "react";
import {
  FaCloudUploadAlt,
  FaTrash,
  FaSave,
  FaEye,
  FaEyeSlash,
  FaSyncAlt,
  FaImages,
  FaTimes,
} from "react-icons/fa";
import "./GalleryManager.css";

const GALLERY_CATEGORIES = [
  "Meals",
  "Kitchen & Hygiene",
  "Catering & Events",
  "Packaging & Delivery",
];

const GalleryManager = ({ apiBase = "", showToast }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Upload state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [uploadCategory, setUploadCategory] = useState("Meals");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Draft edits per item
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/gallery?all=true`);
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        showToast?.("Backend server is unreachable. Please start the API server.");
        return;
      }
      const data = await res.json();
      if (res.ok) {
        const list = data.items || [];
        setItems(list);
        const initialDrafts = {};
        for (const item of list) {
          initialDrafts[item._id] = {
            title: item.title || "",
            category: item.category || "Meals",
            caption: item.caption || "",
            isPublished: item.isPublished !== false,
          };
        }
        setDrafts(initialDrafts);
      }
    } catch {
      showToast?.("Failed to load gallery items");
    } finally {
      setLoading(false);
    }
  }, [apiBase, showToast]);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  useEffect(() => {
    const urls = selectedFiles.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPreviews(urls);
    return () => {
      urls.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [selectedFiles]);

  const handleFilesSelected = (fileList) => {
    const validImages = Array.from(fileList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (validImages.length === 0) {
      showToast?.("Please select valid image files");
      return;
    }
    setSelectedFiles((prev) => [...prev, ...validImages]);
  };

  const removeSelectedFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      showToast?.("Select at least one image to upload");
      return;
    }

    setUploading(true);
    let uploadedCount = 0;

    try {
      // Request a Cloudinary signature from backend
      const sigRes = await fetch(`${apiBase}/api/gallery/signature`, {
        method: "POST",
      });
      const sigData = await sigRes.json();
      if (!sigRes.ok) {
        throw new Error(sigData.error || "Failed to get upload signature");
      }

      const { timestamp, signature, cloudName, apiKey, folder } = sigData;

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setUploadProgress(`Uploading ${i + 1} of ${selectedFiles.length}...`);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", String(timestamp));
        formData.append("signature", signature);
        formData.append("folder", folder);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          {
            method: "POST",
            body: formData,
          }
        );
        const cloudData = await cloudRes.json();
        if (!cloudRes.ok) {
          throw new Error(cloudData.error?.message || "Cloudinary upload failed");
        }

        const saveRes = await fetch(`${apiBase}/api/gallery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title:
              selectedFiles.length === 1
                ? uploadTitle.trim()
                : uploadTitle.trim() || file.name.replace(/\.[^/.]+$/, ""),
            category: uploadCategory,
            caption: uploadCaption.trim(),
            imageUrl: cloudData.secure_url,
            publicId: cloudData.public_id,
            width: cloudData.width || 0,
            height: cloudData.height || 0,
            isPublished: true,
          }),
        });

        if (!saveRes.ok) {
          const saveErr = await saveRes.json();
          throw new Error(saveErr.error || "Failed to save gallery metadata");
        }
        uploadedCount++;
      }

      showToast?.(
        `Uploaded ${uploadedCount} image${uploadedCount > 1 ? "s" : ""} to Cloudinary!`
      );
      setSelectedFiles([]);
      setUploadTitle("");
      setUploadCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchGallery();
    } catch (err) {
      showToast?.(err.message || "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  };

  const handleDraftChange = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleSaveItem = async (id) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    try {
      const res = await fetch(`${apiBase}/api/gallery/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        showToast?.("Gallery item updated");
        fetchGallery();
      } else {
        const data = await res.json();
        showToast?.(data.error || "Failed to update");
      }
    } catch {
      showToast?.("Failed to update item");
    } finally {
      setSavingId(null);
    }
  };

  const handleTogglePublish = async (item) => {
    const nextVal = !item.isPublished;
    try {
      const res = await fetch(`${apiBase}/api/gallery/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: nextVal }),
      });
      if (res.ok) {
        showToast?.(nextVal ? "Image published" : "Image hidden from gallery");
        fetchGallery();
      }
    } catch {
      showToast?.("Failed to toggle visibility");
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm("Delete this image from the gallery and Cloudinary?")) {
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/gallery/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast?.("Image deleted");
        fetchGallery();
      } else {
        showToast?.("Failed to delete image");
      }
    } catch {
      showToast?.("Failed to delete image");
    }
  };

  const filteredItems =
    categoryFilter === "All"
      ? items
      : items.filter((item) => item.category === categoryFilter);

  return (
    <div className="gallery-manager">
      {/* Upload Card */}
      <form className="gm-upload-card" onSubmit={handleUpload}>
        <div className="gm-card-header">
          <div>
            <h3>
              <FaCloudUploadAlt /> Upload Gallery Images
            </h3>
            <p>Images are uploaded directly to Cloudinary and published to Our Gallery.</p>
          </div>
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={fetchGallery}
            disabled={loading}
          >
            <FaSyncAlt /> Refresh
          </button>
        </div>

        <div
          className={`gm-dropzone ${isDragging ? "is-dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <FaImages className="gm-drop-icon" />
          <strong>Drag &amp; drop images here, or click to browse</strong>
          <span>Supports JPG, PNG, WebP (single or multiple images)</span>
        </div>

        {previews.length > 0 && (
          <div className="gm-preview-strip">
            {previews.map((p, idx) => (
              <div key={`${p.name}-${idx}`} className="gm-preview-item">
                <img src={p.url} alt={p.name} />
                <button
                  type="button"
                  className="gm-preview-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSelectedFile(idx);
                  }}
                  title="Remove"
                >
                  <FaTimes />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="gm-upload-fields">
          <div className="gm-field">
            <label>Category</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
            >
              {GALLERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="gm-field">
            <label>Title (optional)</label>
            <input
              type="text"
              placeholder="e.g., Executive Veg Thali"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
            />
          </div>

          <div className="gm-field gm-field-wide">
            <label>Caption (optional)</label>
            <input
              type="text"
              placeholder="Short description shown in gallery lightbox"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="gm-upload-btn"
            disabled={uploading || selectedFiles.length === 0}
          >
            <FaCloudUploadAlt />{" "}
            {uploading
              ? uploadProgress || "Uploading..."
              : `Upload ${selectedFiles.length > 0 ? `(${selectedFiles.length})` : ""}`}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="gm-filter-bar">
        <div className="gm-filter-pills">
          {["All", ...GALLERY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              className={categoryFilter === cat ? "active" : ""}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="gm-count">
          Showing {filteredItems.length} of {items.length} images
        </span>
      </div>

      {/* Existing Gallery Grid */}
      {loading ? (
        <div className="admin-empty">Loading gallery images...</div>
      ) : filteredItems.length === 0 ? (
        <div className="admin-empty">
          No gallery images yet. Upload your first photo above!
        </div>
      ) : (
        <div className="gm-grid">
          {filteredItems.map((item) => {
            const draft = drafts[item._id] || item;
            const hasChanges =
              (draft.title || "") !== (item.title || "") ||
              (draft.category || "Meals") !== (item.category || "Meals") ||
              (draft.caption || "") !== (item.caption || "");

            return (
              <div
                key={item._id}
                className={`gm-card ${!item.isPublished ? "is-hidden" : ""}`}
              >
                <div className="gm-thumb-wrap">
                  <img src={item.imageUrl} alt={item.title || "Gallery"} loading="lazy" />
                  <div className="gm-thumb-gradient" />
                  <span
                    className={`gm-status-badge ${
                      item.isPublished ? "published" : "hidden"
                    }`}
                  >
                    <span className="gm-status-dot" />
                    {item.isPublished ? "Published" : "Hidden"}
                  </span>
                </div>

                <div className="gm-card-body">
                  <div className="gm-card-field">
                    <label>Title</label>
                    <input
                      type="text"
                      className="gm-input"
                      placeholder="Add a title..."
                      value={draft.title}
                      onChange={(e) =>
                        handleDraftChange(item._id, "title", e.target.value)
                      }
                    />
                  </div>

                  <div className="gm-card-field">
                    <label>Category</label>
                    <select
                      className="gm-select"
                      value={draft.category}
                      onChange={(e) =>
                        handleDraftChange(item._id, "category", e.target.value)
                      }
                    >
                      {GALLERY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="gm-card-field">
                    <label>Caption</label>
                    <input
                      type="text"
                      className="gm-input"
                      placeholder="Add a short caption..."
                      value={draft.caption}
                      onChange={(e) =>
                        handleDraftChange(item._id, "caption", e.target.value)
                      }
                    />
                  </div>

                  <div className="gm-card-footer">
                    <button
                      type="button"
                      className={`gm-visibility-btn ${
                        item.isPublished ? "is-visible" : "is-muted"
                      }`}
                      onClick={() => handleTogglePublish(item)}
                      title={item.isPublished ? "Hide from gallery" : "Publish to gallery"}
                    >
                      {item.isPublished ? <FaEyeSlash /> : <FaEye />}
                      <span>{item.isPublished ? "Hide" : "Publish"}</span>
                    </button>

                    <div className="gm-card-actions">
                      <button
                        type="button"
                        className={`gm-save-btn ${hasChanges ? "has-changes" : ""}`}
                        onClick={() => handleSaveItem(item._id)}
                        disabled={savingId === item._id || !hasChanges}
                        title={hasChanges ? "Save changes" : "No unsaved changes"}
                      >
                        <FaSave />
                        <span>{savingId === item._id ? "Saving..." : "Save"}</span>
                      </button>
                      <button
                        type="button"
                        className="gm-delete-btn"
                        onClick={() => handleDeleteItem(item._id)}
                        title="Delete image"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GalleryManager;
