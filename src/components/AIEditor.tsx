"use client";

import { useState, useCallback } from "react";
import { Sparkles, Upload, X, Wand2 } from "lucide-react";

interface UploadedImage {
  url: string;
  preview: string;
  file: File;
}

interface AIEditorProps {
  onGenerate: (images: (string | null)[], prompt: string) => Promise<void>;
  onBack: () => void;
  isGenerating: boolean;
  result?: {
    originalUrl?: string;
    resizedUrl?: string;
  };
}

type ImageSlot = "img1" | "img2" | "img3";

export default function AIEditor({
  onGenerate,
  onBack,
  isGenerating,
  result,
}: AIEditorProps) {
  const [images, setImages] = useState<Record<ImageSlot, UploadedImage | null>>({
    img1: null,
    img2: null,
    img3: null,
  });
  const [prompt, setPrompt] = useState("");
  const [dragging, setDragging] = useState<ImageSlot | null>(null);
  const [uploading, setUploading] = useState<ImageSlot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(async (file: File, slot: ImageSlot) => {
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setError("Only PNG, JPEG, or WebP allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Max file size is 10MB.");
      return;
    }

    setUploading(slot);
    setError(null);

    try {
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

      setImages(prev => ({
        ...prev,
        [slot]: {
          url: data.url,
          preview: URL.createObjectURL(file),
          file,
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }, []);

  const handleRemove = useCallback((slot: ImageSlot) => {
    const img = images[slot];
    if (img) {
      URL.revokeObjectURL(img.preview);
    }
    setImages(prev => ({ ...prev, [slot]: null }));
  }, [images]);

  const handleDrop = useCallback((e: React.DragEvent, slot: ImageSlot) => {
    e.preventDefault();
    setDragging(null);
    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files[0], slot);
    }
  }, [handleUpload]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>, slot: ImageSlot) => {
    if (e.target.files && e.target.files.length > 0) {
      handleUpload(e.target.files[0], slot);
    }
  }, [handleUpload]);

  const handleGenerate = useCallback(async () => {
    // At least one image required
    const hasAnyImage = images.img1 || images.img2 || images.img3;
    if (!hasAnyImage || !prompt.trim()) return;
    
    const imageUrls = [
      images.img1?.url || null,
      images.img2?.url || null,
      images.img3?.url || null,
    ];
    await onGenerate(imageUrls, prompt);
  }, [images, prompt, onGenerate]);

  const insertTag = useCallback((tag: string) => {
    setPrompt(prev => prev + ` ${tag} `);
  }, []);

  const handleDownload = useCallback((url: string, name: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const hasAnyImage = images.img1 || images.img2 || images.img3;
  const canGenerate = hasAnyImage && prompt.trim() && !isGenerating;
  
  const imageSlots: { key: ImageSlot; label: string; color: string }[] = [
    { key: "img1", label: "@img1", color: "var(--accent-primary)" },
    { key: "img2", label: "@img2", color: "var(--accent-secondary)" },
    { key: "img3", label: "@img3", color: "#a855f7" },
  ];

  return (
    <div className="space-y-8">
      {/* Image Upload Section - 3 slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {imageSlots.map((slot) => {
          const img = images[slot.key];
          const isUploading = uploading === slot.key;
          const isDraggingThis = dragging === slot.key;

          return (
            <div key={slot.key} className="card">
              <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                <span 
                  className="px-2 py-1 rounded-lg text-white text-xs font-mono font-bold"
                  style={{ backgroundColor: slot.color }}
                >
                  {slot.label}
                </span>
              </h3>
              <p className="text-sm text-[var(--text-muted)] mb-4">
                Use <code className="px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--accent-primary)]">{slot.label}</code> in your prompt
              </p>

              {img ? (
                <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
                  <img
                    src={img.preview}
                    alt={slot.label}
                    className="w-full h-full object-cover"
                  />
                  <div 
                    className="absolute top-2 left-2 px-2 py-1 rounded-lg text-white text-xs font-mono font-bold"
                    style={{ backgroundColor: slot.color }}
                  >
                    {slot.label}
                  </div>
                  <button
                    onClick={() => handleRemove(slot.key)}
                    className="absolute top-2 right-2 w-8 h-8 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              ) : (
                <label
                  className={`
                    relative flex flex-col items-center justify-center
                    aspect-[9/16] rounded-xl
                    border-2 border-dashed transition-all cursor-pointer
                    ${isDraggingThis
                      ? "bg-[var(--accent-glow)]"
                      : "border-[var(--border-color)] hover:border-[var(--border-hover)] bg-[var(--bg-tertiary)]"
                    }
                  `}
                  style={{ borderColor: isDraggingThis ? slot.color : undefined }}
                  onDrop={(e) => handleDrop(e, slot.key)}
                  onDragOver={(e) => { e.preventDefault(); setDragging(slot.key); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragging(null); }}
                >
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={(e) => handleFileChange(e, slot.key)}
                    disabled={isUploading}
                  />
                  {isUploading ? (
                    <div className="flex flex-col items-center gap-3">
                      <div 
                        className="w-10 h-10 border-3 border-t-transparent rounded-full animate-spin"
                        style={{ borderColor: slot.color, borderTopColor: 'transparent' }}
                      />
                      <p className="text-sm text-[var(--text-muted)]">Uploading...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 p-6 text-center">
                      <Upload className="w-10 h-10 text-[var(--text-muted)]" />
                      <p className="text-sm text-[var(--text-secondary)]">
                        Drop image here
                      </p>
                    </div>
                  )}
                </label>
              )}
            </div>
          );
        })}
      </div>

      {/* Prompt Section */}
      <div className="card">
        <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
          Your Prompt
        </h3>
        <p className="text-sm text-[var(--text-muted)] mb-4">
          Use tags to reference your images. Click a tag to insert it.
        </p>
        
        {/* Tag buttons */}
        <div className="flex gap-2 mb-4">
          {imageSlots.map((slot) => {
            const hasImage = !!images[slot.key];
            return (
              <button
                key={slot.key}
                onClick={() => insertTag(slot.label)}
                disabled={!hasImage}
                className={`
                  px-3 py-1.5 rounded-lg text-sm font-mono font-bold transition-all
                  ${hasImage 
                    ? "text-white hover:scale-105 hover:shadow-lg" 
                    : "bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-not-allowed opacity-50"
                  }
                `}
                style={{ backgroundColor: hasImage ? slot.color : undefined }}
              >
                {slot.label}
              </button>
            );
          })}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Example: Take the phone mockup from @img1 and apply the background style from @img2. Add the text style from @img3. Make it look professional..."
          rows={5}
          className="input font-mono text-sm"
        />
        <p className="text-xs text-[var(--text-muted)] mt-2">
          💡 Tip: Reference images with @img1, @img2, @img3. Example: &quot;Use @img1 as base, apply style from @img2&quot;
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
          <p className="text-sm text-red-500">{error}</p>
        </div>
      )}

      {/* Generate Button */}
      <div className="flex items-center justify-between p-4 bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border-color)]">
        <div>
          <p className="text-[var(--text-primary)] font-medium">
            Ready to generate?
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            {hasAnyImage && prompt.trim()
              ? `Using ${[images.img1, images.img2, images.img3].filter(Boolean).length} image(s). Click generate!`
              : "Upload at least one image and write a prompt."}
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={!canGenerate}
          className="btn-primary flex items-center gap-2"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              Generate with AI
            </>
          )}
        </button>
      </div>

      {/* Result */}
      {result && result.resizedUrl && (
        <div className="card">
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />
            Generated Result
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Original from AI */}
            {result.originalUrl && (
              <div>
                <p className="text-sm text-[var(--text-muted)] mb-2">AI Output (9:16)</p>
                <div className="aspect-[9/16] rounded-xl overflow-hidden bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
                  <img
                    src={result.originalUrl}
                    alt="AI Output"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => handleDownload(result.originalUrl!, "ai-output-9x16.jpg")}
                  className="mt-2 btn-secondary w-full text-sm"
                >
                  Download 9:16
                </button>
              </div>
            )}

            {/* Resized for App Store */}
            <div>
              <p className="text-sm text-[var(--text-muted)] mb-2">App Store Ready (1242×2688)</p>
              <div className="aspect-[9/19.5] rounded-xl overflow-hidden bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
                <img
                  src={result.resizedUrl}
                  alt="App Store Ready"
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                onClick={() => handleDownload(result.resizedUrl!, "screenshot-1242x2688.jpg")}
                className="mt-2 btn-primary w-full text-sm"
              >
                Download App Store Size
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Back button */}
      <div className="text-center">
        <button
          onClick={onBack}
          className="text-sm text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
        >
          ← Back to home
        </button>
      </div>
    </div>
  );
}
