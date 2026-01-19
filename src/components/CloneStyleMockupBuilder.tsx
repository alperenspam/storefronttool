"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export interface StyleConfig {
  backgroundColor1: string;
  backgroundColor2: string;
  gradientDirection: "to bottom" | "to top" | "to right" | "to left" | "135deg" | "45deg";
  textColor: string;
  textShadow: boolean;
  textShadowColor: string;
  fontWeight: "400" | "500" | "600" | "700" | "800" | "900";
  deviceFrameColor: string;
  deviceShadow: boolean;
  textPosition: "top" | "middle" | "bottom";
  hasSubtitle: boolean;
  subtitleColor: string;
  mood: string;
}

interface CloneStyleMockupBuilderProps {
  screenshotUrl: string;
  styleConfig: StyleConfig;
  mainTitle: string;
  subtitle?: string;
  onMockupReady: (dataUrl: string) => void;
}

export default function CloneStyleMockupBuilder({
  screenshotUrl,
  styleConfig,
  mainTitle,
  subtitle,
  onMockupReady,
}: CloneStyleMockupBuilderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isRendering, setIsRendering] = useState(false);

  const renderMockup = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !screenshotUrl) return;

    setIsRendering(true);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // App Store dimensions
    const width = 1242;
    const height = 2688;
    canvas.width = width;
    canvas.height = height;

    // Parse gradient direction
    let gradientCoords: [number, number, number, number];
    switch (styleConfig.gradientDirection) {
      case "to bottom":
        gradientCoords = [0, 0, 0, height];
        break;
      case "to top":
        gradientCoords = [0, height, 0, 0];
        break;
      case "to right":
        gradientCoords = [0, 0, width, 0];
        break;
      case "to left":
        gradientCoords = [width, 0, 0, 0];
        break;
      case "135deg":
        gradientCoords = [0, 0, width, height];
        break;
      case "45deg":
        gradientCoords = [0, height, width, 0];
        break;
      default:
        gradientCoords = [0, 0, 0, height];
    }

    // Draw gradient background
    const gradient = ctx.createLinearGradient(...gradientCoords);
    gradient.addColorStop(0, styleConfig.backgroundColor1);
    gradient.addColorStop(1, styleConfig.backgroundColor2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Calculate device dimensions
    const deviceWidth = width * 0.75;
    const deviceHeight = deviceWidth * 2.17; // iPhone aspect ratio
    const deviceX = (width - deviceWidth) / 2;
    
    // Position device based on text position
    let deviceY: number;
    if (styleConfig.textPosition === "top") {
      deviceY = (height - deviceHeight) / 2 + 280;
    } else if (styleConfig.textPosition === "bottom") {
      deviceY = 100;
    } else {
      deviceY = (height - deviceHeight) / 2 + 100;
    }

    const bezelWidth = 12;
    const cornerRadius = 55;

    // Draw device shadow if enabled
    if (styleConfig.deviceShadow) {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = styleConfig.deviceFrameColor;
      roundRect(
        ctx,
        deviceX - bezelWidth,
        deviceY - bezelWidth,
        deviceWidth + bezelWidth * 2,
        deviceHeight + bezelWidth * 2,
        cornerRadius + bezelWidth
      );
      ctx.fill();
      ctx.restore();
    }

    // Draw device frame (bezel)
    ctx.fillStyle = styleConfig.deviceFrameColor;
    roundRect(
      ctx,
      deviceX - bezelWidth,
      deviceY - bezelWidth,
      deviceWidth + bezelWidth * 2,
      deviceHeight + bezelWidth * 2,
      cornerRadius + bezelWidth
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
        roundRect(ctx, deviceX, deviceY, deviceWidth, deviceHeight, cornerRadius);
        ctx.clip();
        
        // Draw image to fill the device screen
        ctx.drawImage(img, deviceX, deviceY, deviceWidth, deviceHeight);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = screenshotUrl;
    });

    // Draw dynamic island
    ctx.fillStyle = "#000000";
    const islandWidth = 126;
    const islandHeight = 37;
    const islandX = deviceX + (deviceWidth - islandWidth) / 2;
    const islandY = deviceY + 20;
    roundRect(ctx, islandX, islandY, islandWidth, islandHeight, islandHeight / 2);
    ctx.fill();

    // Calculate text area
    const topAreaHeight = deviceY - bezelWidth;
    const bottomAreaStart = deviceY + deviceHeight + bezelWidth;
    const bottomAreaHeight = height - bottomAreaStart;

    // Font sizes
    const mainFontSize = 110;
    const subtitleFontSize = 60;
    const mainLineHeight = mainFontSize * 1.2;
    const subtitleLineHeight = subtitleFontSize * 1.3;
    const gapBetweenTexts = 30;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Draw text based on position
    if (mainTitle) {
      // Set up text shadow if enabled
      if (styleConfig.textShadow) {
        ctx.shadowColor = styleConfig.textShadowColor;
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
      }

      ctx.fillStyle = styleConfig.textColor;
      ctx.font = `${styleConfig.fontWeight} ${mainFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
      
      const mainLines = getTextLines(ctx, mainTitle, width * 0.85);
      const mainTotalHeight = mainLines.length * mainLineHeight;
      const subtitleLines = subtitle ? getTextLines(ctx, subtitle, width * 0.85) : [];
      const subtitleTotalHeight = subtitleLines.length * subtitleLineHeight;
      const totalTextHeight = mainTotalHeight + (subtitle ? gapBetweenTexts + subtitleTotalHeight : 0);

      let textAreaHeight: number;
      let textStartY: number;

      if (styleConfig.textPosition === "top") {
        textAreaHeight = topAreaHeight;
        textStartY = (textAreaHeight - totalTextHeight) / 2 + mainLineHeight / 2;
      } else if (styleConfig.textPosition === "bottom") {
        textAreaHeight = bottomAreaHeight;
        textStartY = bottomAreaStart + (textAreaHeight - totalTextHeight) / 2 + mainLineHeight / 2;
      } else {
        // Middle - text goes above device
        textAreaHeight = topAreaHeight;
        textStartY = (textAreaHeight - totalTextHeight) / 2 + mainLineHeight / 2;
      }

      // Draw main title
      wrapText(ctx, mainTitle, width / 2, textStartY, width * 0.85, mainLineHeight);

      // Draw subtitle
      if (subtitle) {
        ctx.shadowBlur = 6;
        ctx.fillStyle = styleConfig.subtitleColor || styleConfig.textColor;
        ctx.globalAlpha = 0.85;
        ctx.font = `500 ${subtitleFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
        const subtitleY = textStartY + mainTotalHeight + gapBetweenTexts;
        wrapText(ctx, subtitle, width / 2, subtitleY, width * 0.85, subtitleLineHeight);
        ctx.globalAlpha = 1;
      }

      // Reset shadow
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }

    // Generate preview
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPreviewUrl(dataUrl);
    onMockupReady(dataUrl);
    setIsRendering(false);
  }, [screenshotUrl, styleConfig, mainTitle, subtitle, onMockupReady]);

  // Render mockup whenever inputs change
  useEffect(() => {
    renderMockup();
  }, [renderMockup]);

  return (
    <div className="relative">
      {previewUrl ? (
        <img
          src={previewUrl}
          alt="Mockup preview"
          className="w-full h-full object-contain rounded-xl"
        />
      ) : (
        <div className="w-full aspect-[9/19.5] flex items-center justify-center bg-[var(--bg-tertiary)] rounded-xl">
          <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {isRendering && (
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-xl">
          <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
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

  const totalHeight = lines.length * lineHeight;
  const startY = y - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight);
  });
}

