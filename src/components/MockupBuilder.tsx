"use client";

import { useState, useRef, useEffect } from "react";

interface MockupBuilderProps {
  screenshotUrl: string;
  onComplete: (mockupDataUrl: string, text: string) => void;
  onBack: () => void;
}

const BACKGROUND_PRESETS = [
  { name: "Midnight", colors: ["#0f0f0f", "#1a1a2e"] },
  { name: "Ocean", colors: ["#0077b6", "#00b4d8"] },
  { name: "Sunset", colors: ["#ff6b35", "#f7931e"] },
  { name: "Forest", colors: ["#2d6a4f", "#40916c"] },
  { name: "Purple", colors: ["#7b2cbf", "#9d4edd"] },
  { name: "Rose", colors: ["#e63946", "#f4a261"] },
  { name: "Sky", colors: ["#4cc9f0", "#4361ee"] },
  { name: "Mint", colors: ["#06d6a0", "#118ab2"] },
  { name: "Coral", colors: ["#ff6b6b", "#feca57"] },
  { name: "Slate", colors: ["#2c3e50", "#4a5568"] },
  { name: "Gold", colors: ["#f59e0b", "#d97706"] },
  { name: "Pink", colors: ["#ec4899", "#f472b6"] },
];

const DEVICE_FRAMES = [
  { id: "iphone-15-pro", name: "iPhone 15 Pro", cornerRadius: 55, bezelWidth: 12 },
  { id: "iphone-14", name: "iPhone 14", cornerRadius: 47, bezelWidth: 10 },
  { id: "iphone-se", name: "iPhone SE", cornerRadius: 20, bezelWidth: 8 },
];

export default function MockupBuilder({
  screenshotUrl,
  onComplete,
  onBack,
}: MockupBuilderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [backgroundColor, setBackgroundColor] = useState(BACKGROUND_PRESETS[0].colors);
  const [customColor1, setCustomColor1] = useState("#0f0f0f");
  const [customColor2, setCustomColor2] = useState("#1a1a2e");
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(DEVICE_FRAMES[0]);
  
  // Text settings
  const [mainTitle, setMainTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [textColor, setTextColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large">("large");
  
  // Preview state
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isRendering, setIsRendering] = useState(false);

  const activeColors = useCustomColors ? [customColor1, customColor2] : backgroundColor;

  // Render mockup whenever settings change
  useEffect(() => {
    renderMockup();
  }, [screenshotUrl, activeColors, selectedDevice, mainTitle, subtitle, textColor, fontSize]);

  const renderMockup = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsRendering(true);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // App Store dimensions
    const width = 1242;
    const height = 2688;
    canvas.width = width;
    canvas.height = height;

    // Draw gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, activeColors[0]);
    gradient.addColorStop(1, activeColors[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Calculate device dimensions
    const deviceWidth = width * 0.75;
    const deviceHeight = deviceWidth * 2.17; // iPhone aspect ratio
    const deviceX = (width - deviceWidth) / 2;
    const deviceY = (height - deviceHeight) / 2 + 280; // Offset for text - pushed down more

    // Draw device frame (bezel)
    ctx.fillStyle = "#1a1a1a";
    roundRect(
      ctx,
      deviceX - selectedDevice.bezelWidth,
      deviceY - selectedDevice.bezelWidth,
      deviceWidth + selectedDevice.bezelWidth * 2,
      deviceHeight + selectedDevice.bezelWidth * 2,
      selectedDevice.cornerRadius + selectedDevice.bezelWidth
    );
    ctx.fill();

    // Load and draw screenshot
    const img = new Image();
    img.crossOrigin = "anonymous";
    
    await new Promise<void>((resolve) => {
      img.onload = () => {
        // Clip to rounded rectangle for screen
        ctx.save();
        ctx.beginPath();
        roundRect(ctx, deviceX, deviceY, deviceWidth, deviceHeight, selectedDevice.cornerRadius);
        ctx.clip();
        
        // Draw image to fill the device screen
        ctx.drawImage(img, deviceX, deviceY, deviceWidth, deviceHeight);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = screenshotUrl;
    });

    // Draw dynamic island (for iPhone 15 Pro)
    if (selectedDevice.id === "iphone-15-pro") {
      ctx.fillStyle = "#000000";
      const islandWidth = 126;
      const islandHeight = 37;
      const islandX = deviceX + (deviceWidth - islandWidth) / 2;
      const islandY = deviceY + 20;
      roundRect(ctx, islandX, islandY, islandWidth, islandHeight, islandHeight / 2);
      ctx.fill();
    }

    // Calculate available space for text (above device)
    const topAreaHeight = deviceY - selectedDevice.bezelWidth;

    // Font sizes
    const mainFontSizeMap = {
      small: 72,
      medium: 96,
      large: 120,
    };
    const subtitleFontSizeMap = {
      small: 40,
      medium: 52,
      large: 64,
    };
    const mainFontSize = mainFontSizeMap[fontSize];
    const subtitleFontSize = subtitleFontSizeMap[fontSize];

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Calculate total text height to center both texts together
    const mainLineHeight = mainFontSize * 1.2;
    const subtitleLineHeight = subtitleFontSize * 1.3;
    const gapBetweenTexts = 30;

    // Draw main title and subtitle centered together in top area
    if (mainTitle || subtitle) {
      // Estimate lines for main title
      ctx.font = `700 ${mainFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
      const mainLines = getTextLines(ctx, mainTitle, width * 0.85);
      const mainTotalHeight = mainLines.length * mainLineHeight;

      // Estimate lines for subtitle
      ctx.font = `500 ${subtitleFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
      const subtitleLines = subtitle ? getTextLines(ctx, subtitle, width * 0.85) : [];
      const subtitleTotalHeight = subtitleLines.length * subtitleLineHeight;

      // Total height of both texts
      const totalTextHeight = mainTotalHeight + (subtitle ? gapBetweenTexts + subtitleTotalHeight : 0);
      
      // Start Y position to center everything in top area
      const startY = (topAreaHeight - totalTextHeight) / 2 + mainLineHeight / 2;

      // Draw main title
      if (mainTitle) {
        ctx.fillStyle = textColor;
        ctx.font = `700 ${mainFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
        wrapText(ctx, mainTitle, width / 2, startY, width * 0.85, mainLineHeight);
      }

      // Draw subtitle below main title
      if (subtitle) {
        const subtitleY = startY + mainTotalHeight + gapBetweenTexts;
        ctx.fillStyle = textColor;
        ctx.globalAlpha = 0.8; // Slightly transparent for subtitle
        ctx.font = `500 ${subtitleFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
        wrapText(ctx, subtitle, width / 2, subtitleY, width * 0.85, subtitleLineHeight);
        ctx.globalAlpha = 1;
      }
    }

    // Generate preview
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setPreviewUrl(dataUrl);
    setIsRendering(false);
  };

  const handleComplete = () => {
    const fullText = [mainTitle, subtitle].filter(Boolean).join("\n");
    onComplete(previewUrl, fullText);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Preview */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            Live Preview
          </h3>
          <div className="relative aspect-[9/19.5] max-h-[600px] rounded-2xl overflow-hidden bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Mockup preview"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {isRendering && (
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Settings */}
        <div className="space-y-6">
          {/* Background Color */}
          <div className="card">
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
              Background Color
            </h4>
            
            {/* Presets */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {BACKGROUND_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => {
                    setBackgroundColor(preset.colors);
                    setUseCustomColors(false);
                  }}
                  className={`
                    h-12 rounded-lg border-2 transition-all
                    ${!useCustomColors && backgroundColor === preset.colors
                      ? "border-[var(--accent-primary)] scale-105"
                      : "border-transparent hover:border-[var(--border-hover)]"
                    }
                  `}
                  style={{
                    background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]})`,
                  }}
                  title={preset.name}
                />
              ))}
            </div>

            {/* Custom colors */}
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustomColors}
                  onChange={(e) => setUseCustomColors(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent-primary)]"
                />
                <span className="text-sm text-[var(--text-secondary)]">Custom</span>
              </label>
              {useCustomColors && (
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customColor1}
                    onChange={(e) => setCustomColor1(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer"
                  />
                  <input
                    type="color"
                    value={customColor2}
                    onChange={(e) => setCustomColor2(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Device Frame */}
          <div className="card">
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
              Device Frame
            </h4>
            <div className="flex gap-2">
              {DEVICE_FRAMES.map((device) => (
                <button
                  key={device.id}
                  onClick={() => setSelectedDevice(device)}
                  className={`
                    flex-1 px-3 py-2 rounded-lg border text-sm transition-all
                    ${selectedDevice.id === device.id
                      ? "bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                      : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                    }
                  `}
                >
                  {device.name}
                </button>
              ))}
            </div>
          </div>

          {/* Text Settings */}
          <div className="card">
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
              Screenshot Text (English)
            </h4>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">
                  Main Title
                </label>
                <input
                  type="text"
                  value={mainTitle}
                  onChange={(e) => setMainTitle(e.target.value)}
                  placeholder="Your amazing feature"
                  className="input"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">
                  Subtitle (Optional)
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="A short description"
                  className="input text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[var(--text-muted)] mb-1 block">
                    Text Color
                  </label>
                  <div className="flex gap-2">
                    {["#ffffff", "#000000", "#f5f5f5", "#1a1a1a"].map((color) => (
                      <button
                        key={color}
                        onClick={() => setTextColor(color)}
                        className={`
                          w-8 h-8 rounded-lg border-2 transition-all
                          ${textColor === color ? "border-[var(--accent-primary)]" : "border-transparent"}
                        `}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-8 h-8 rounded cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-[var(--text-muted)] mb-1 block">
                    Font Size
                  </label>
                  <div className="flex gap-2">
                    {(["small", "medium", "large"] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => setFontSize(size)}
                        className={`
                          flex-1 px-2 py-1.5 rounded-lg border text-xs capitalize transition-all
                          ${fontSize === size
                            ? "bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                            : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-secondary)]"
                          }
                        `}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button onClick={onBack} className="btn-secondary flex-1">
              ← Back
            </button>
            <button
              onClick={handleComplete}
              disabled={!previewUrl || !mainTitle}
              className="btn-primary flex-1"
            >
              Continue to Localize →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper function to get text lines (for height calculation)
function getTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      lines.push(line.trim());
      line = words[i] + " ";
    } else {
      line = testLine;
    }
  }
  lines.push(line.trim());
  return lines;
}

// Helper function to draw rounded rectangles
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Helper function to wrap text
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let lines: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      lines.push(line.trim());
      line = words[i] + " ";
    } else {
      line = testLine;
    }
  }
  lines.push(line.trim());

  const totalHeight = lines.length * lineHeight;
  const startY = y - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight);
  });
}

