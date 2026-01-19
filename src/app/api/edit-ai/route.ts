import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";

// Configure fal client
fal.config({
  credentials: process.env.FAL_KEY || "",
});

// App Store screenshot dimensions
const APP_STORE_WIDTH = 1242;
const APP_STORE_HEIGHT = 2688;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrls, prompt } = body;

    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0 || !prompt) {
      return NextResponse.json(
        { error: "Missing required fields: imageUrls (array) and prompt" },
        { status: 400 }
      );
    }

    // Filter out any null/empty values
    const validImageUrls = imageUrls.filter((url: string) => url && url.trim());

    if (validImageUrls.length === 0) {
      return NextResponse.json(
        { error: "At least one image URL is required" },
        { status: 400 }
      );
    }

    // Build the full prompt with image references and dimension awareness
    const fullPrompt = buildEditPrompt(prompt, validImageUrls.length);

    console.log(`AI Edit with ${validImageUrls.length} images...`);
    validImageUrls.forEach((url: string, i: number) => console.log(`@img${i + 1}: ${url}`));
    console.log(`Prompt: ${fullPrompt}`);

    // Call Nano Banana Pro for image editing with all images
    const result = await fal.subscribe("fal-ai/nano-banana-pro/edit", {
      input: {
        prompt: fullPrompt,
        image_urls: validImageUrls,
        aspect_ratio: "9:16",
        resolution: "2K",
        output_format: "jpeg",
        num_images: 1,
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS" && update.logs) {
          update.logs.map((log) => log.message).forEach(console.log);
        }
      },
    });

    const data = result.data as {
      images?: Array<{ url: string; width?: number; height?: number }>;
      description?: string;
    };

    if (!data.images || data.images.length === 0) {
      return NextResponse.json(
        { error: "No image generated" },
        { status: 500 }
      );
    }

    const generatedImageUrl = data.images[0].url;

    // Resize to App Store dimensions - AI was instructed about the aspect ratio
    // so minimal adjustment should be needed
    const resizedResult = await resizeToAppStore(generatedImageUrl);

    return NextResponse.json({
      success: true,
      originalUrl: generatedImageUrl,
      resizedUrl: resizedResult.url,
      width: APP_STORE_WIDTH,
      height: APP_STORE_HEIGHT,
      prompt: fullPrompt,
    });
  } catch (error) {
    console.error("AI Edit error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Edit failed" },
      { status: 500 }
    );
  }
}

function buildEditPrompt(userPrompt: string, imageCount: number): string {
  // App Store aspect ratio: 1242:2688 ≈ 0.462 (narrower than 9:16 which is 0.5625)
  // This means App Store is TALLER and NARROWER than standard 9:16
  
  // Build image reference guide
  const imageGuide = Array.from({ length: imageCount }, (_, i) => `@img${i + 1} = Image ${i + 1}`).join(", ");
  
  return `IMAGE REFERENCES: ${imageGuide}

USER PROMPT: ${userPrompt}

CRITICAL OUTPUT REQUIREMENTS:
- OUTPUT DIMENSIONS: Create the image for EXACT App Store dimensions: ${APP_STORE_WIDTH}x${APP_STORE_HEIGHT} pixels
- ASPECT RATIO: The target is approximately 1:2.16 (taller and narrower than standard phone screens)
- This is NARROWER than 9:16, so you have LESS horizontal space but MORE vertical space
- COMPOSITION RULES:
  * Keep ALL content (mockups, text, device frames) within safe margins (15% from edges)
  * Center important elements horizontally since width is limited
  * Use the extra vertical space for breathing room above and below content
  * Text should be sized for readability at this tall narrow format
  * Device mockups should be scaled to fit comfortably with margins
- DO NOT let any content touch or get cut off at edges
- The final output will be used directly without any resizing or cropping
- Make it look professional and ready for the iOS App Store`;
}

async function resizeToAppStore(imageUrl: string): Promise<{ url: string }> {
  try {
    // Fetch the image
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();

    // Use sharp to resize
    // Since AI was instructed about the correct aspect ratio, 
    // we use 'contain' with background padding if needed,
    // or 'cover' with 'north' position to preserve top content
    const sharp = (await import("sharp")).default;
    
    // Get original dimensions to check aspect ratio
    const metadata = await sharp(Buffer.from(imageBuffer)).metadata();
    const originalAspect = (metadata.width || 1) / (metadata.height || 1);
    const targetAspect = APP_STORE_WIDTH / APP_STORE_HEIGHT; // ~0.462
    
    let resizedBuffer: Buffer;
    
    // If AI generated close to the target aspect ratio, use contain with black padding
    // This preserves the full image without distortion
    if (Math.abs(originalAspect - targetAspect) < 0.1) {
      // Close enough - use contain to fit without cropping
      resizedBuffer = await sharp(Buffer.from(imageBuffer))
        .resize(APP_STORE_WIDTH, APP_STORE_HEIGHT, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 1 }, // Black padding if needed
        })
        .jpeg({ quality: 92 })
        .toBuffer();
    } else {
      // AI generated standard 9:16, use cover from top to preserve text/mockups
      resizedBuffer = await sharp(Buffer.from(imageBuffer))
        .resize(APP_STORE_WIDTH, APP_STORE_HEIGHT, {
          fit: "cover",
          position: "north", // Keep top content where text usually is
        })
        .jpeg({ quality: 92 })
        .toBuffer();
    }

    // Return as base64 data URI
    const base64 = resizedBuffer.toString("base64");
    const dataUri = `data:image/jpeg;base64,${base64}`;

    return { url: dataUri };
  } catch (error) {
    console.error("Resize error:", error);
    // If resize fails, return original
    return { url: imageUrl };
  }
}
