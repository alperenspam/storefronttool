"use client";

import { useState, useCallback } from "react";

interface UploadedImage {
  id: string;
  url: string;
  file: File;
  preview: string;
}

interface MultiImageUploaderProps {
  onImagesChange: (images: UploadedImage[]) => void;
  images: UploadedImage[];
  maxImages?: number;
  disabled?: boolean;
}

export default function MultiImageUploader({
  onImagesChange,
  images,
  maxImages = 8,
  disabled,
}: MultiImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    async (files: FileList) => {
      if (disabled) return;

      const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
      const newFiles: File[] = [];

      // Filter valid files
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!validTypes.includes(file.type)) {
          setError("Some files were skipped. Only PNG, JPEG, or WebP allowed.");
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setError("Some files were skipped. Max size is 10MB.");
          continue;
        }
        newFiles.push(file);
      }

      // Check max limit
      const remainingSlots = maxImages - images.length;
      if (newFiles.length > remainingSlots) {
        setError(`Only ${remainingSlots} more image(s) can be added.`);
        newFiles.splice(remainingSlots);
      }

      if (newFiles.length === 0) return;

      setIsUploading(true);
      setError(null);

      try {
        const uploadPromises = newFiles.map(async (file) => {
          const formData = new FormData();
          formData.append("file", file);

          const response = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Upload failed");
          }

          return {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            url: data.url,
            file,
            preview: URL.createObjectURL(file),
          };
        });

        const uploadedImages = await Promise.all(uploadPromises);
        onImagesChange([...images, ...uploadedImages]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setIsUploading(false);
      }
    },
    [disabled, images, maxImages, onImagesChange]
  );

  const handleRemove = useCallback(
    (id: string) => {
      const imageToRemove = images.find((img) => img.id === id);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
      }
      onImagesChange(images.filter((img) => img.id !== id));
    },
    [images, onImagesChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files);
      }
    },
    [handleFiles]
  );

  const canAddMore = images.length < maxImages;

  return (
    <div className="w-full space-y-4">
      {/* Image Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[var(--bg-tertiary)] border border-[var(--border-color)] group"
            >
              <img
                src={image.preview}
                alt={`Screenshot ${index + 1}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 rounded-md text-xs text-white font-medium">
                #{index + 1}
              </div>
              <button
                onClick={() => handleRemove(image.id)}
                className="absolute top-2 right-2 w-7 h-7 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          ))}

          {/* Add More Button */}
          {canAddMore && !isUploading && (
            <label
              className={`
                relative aspect-[9/16] rounded-xl overflow-hidden
                border-2 border-dashed cursor-pointer
                flex flex-col items-center justify-center gap-2
                transition-all
                ${
                  isDragging
                    ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                    : "border-[var(--border-color)] hover:border-[var(--border-hover)] bg-[var(--bg-secondary)]"
                }
              `}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <input
                type="file"
                className="hidden"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleInputChange}
                multiple
                disabled={disabled || isUploading}
              />
              <svg
                className="w-8 h-8 text-[var(--text-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span className="text-xs text-[var(--text-muted)]">Add more</span>
            </label>
          )}
        </div>
      )}

      {/* Upload Area (when empty) */}
      {images.length === 0 && (
        <label
          className={`
            relative flex flex-col items-center justify-center
            w-full min-h-[300px]
            border-2 border-dashed rounded-2xl
            transition-all duration-300 cursor-pointer
            ${
              isDragging
                ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                : "border-[var(--border-color)] hover:border-[var(--border-hover)]"
            }
            ${disabled ? "opacity-50 cursor-not-allowed" : ""}
            bg-[var(--bg-secondary)]
          `}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <input
            type="file"
            className="hidden"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={handleInputChange}
            multiple
            disabled={disabled || isUploading}
          />

          {isUploading ? (
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-3 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
              <p className="text-[var(--text-secondary)]">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-[var(--text-muted)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-[var(--text-primary)] font-medium mb-1">
                  Drop your screenshots here
                </p>
                <p className="text-[var(--text-muted)] text-sm">
                  or click to browse (up to {maxImages} images)
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="px-2 py-1 bg-[var(--bg-tertiary)] rounded">PNG</span>
                <span className="px-2 py-1 bg-[var(--bg-tertiary)] rounded">JPEG</span>
                <span className="px-2 py-1 bg-[var(--bg-tertiary)] rounded">WebP</span>
              </div>
            </div>
          )}
        </label>
      )}

      {/* Status */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-[var(--text-muted)]">
          {images.length} / {maxImages} screenshots
        </span>
        {images.length > 0 && (
          <button
            onClick={() => {
              images.forEach((img) => URL.revokeObjectURL(img.preview));
              onImagesChange([]);
            }}
            className="text-[var(--error)] hover:underline text-sm"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-[var(--error)] flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

