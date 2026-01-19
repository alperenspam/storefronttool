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
    const { imageUrl, imageUrls, prompt, targetLang, targetLangName, mode } = body;

    // Support both single imageUrl and multiple imageUrls
    const finalImageUrls = imageUrls || [imageUrl];

    if ((!imageUrl && !imageUrls) || !prompt) {
      return NextResponse.json(
        { error: "Missing required fields: imageUrl/imageUrls and prompt" },
        { status: 400 }
      );
    }

    // Build the full prompt for Nano Banana Pro
    // If mode is "without-text", the prompt already contains all styling info from frontend
    // If mode is "with-text", we add our standard wrapper
    // If imageUrls has multiple images (clone-style), use the prompt as-is with dimension context
    const isCloneStyle = finalImageUrls.length > 1;
    const fullPrompt = isCloneStyle
      ? addCloneStyleContext(prompt, targetLang)
      : mode === "without-text" 
      ? addDimensionContext(prompt, targetLang)
      : buildImageEditPrompt(prompt, targetLang, targetLangName);

    console.log(`Generating screenshot for ${targetLangName} (mode: ${isCloneStyle ? "clone-style" : mode || "with-text"})...`);
    console.log(`Using ${finalImageUrls.length} image(s)`);
    console.log(`Prompt: ${fullPrompt}`);

    // Call Nano Banana Pro for image editing
    const result = await fal.subscribe("fal-ai/nano-banana-pro/edit", {
      input: {
        prompt: fullPrompt,
        image_urls: finalImageUrls,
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

    return NextResponse.json({
      success: true,
      imageUrl: generatedImageUrl,
      targetLang,
      targetLangName,
      originalPrompt: prompt,
      fullPrompt,
      description: data.description,
    });
  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Generation failed" },
      { status: 500 }
    );
  }
}

// For "without-text" mode - add dimension context to the already detailed prompt
function addDimensionContext(prompt: string, targetLang: string): string {
  const rtlLanguages = ["ar", "he"];
  const isRTL = rtlLanguages.includes(targetLang);

  let contextPrompt = prompt;
  
  // Add dimension awareness - inform AI about the EXACT target dimensions
  contextPrompt += `\n\nCRITICAL OUTPUT DIMENSIONS:
- TARGET: ${APP_STORE_WIDTH}x${APP_STORE_HEIGHT} pixels (iOS App Store format)
- ASPECT RATIO: approximately 1:2.16 (TALLER and NARROWER than standard 9:16)
- This means you have LESS horizontal space but MORE vertical space than usual
- COMPOSITION:
  * Center content horizontally (limited width)
  * Use extra vertical space for breathing room
  * Keep all elements within 15% safe margins from edges
  * Size text for readability at this tall narrow format
- The output should work directly at this aspect ratio without distortion`;

  if (isRTL) {
    contextPrompt += `\n- This is a RIGHT-TO-LEFT language - text must flow from right to left`;
  }

  return contextPrompt;
}

// For "clone-style" mode - add dimension context to style cloning prompt
function addCloneStyleContext(prompt: string, targetLang: string): string {
  const rtlLanguages = ["ar", "he"];
  const isRTL = rtlLanguages.includes(targetLang);

  let contextPrompt = prompt;
  
  // Add dimension awareness - inform AI about the EXACT target dimensions
  contextPrompt += `\n\nCRITICAL OUTPUT DIMENSIONS:
- TARGET: ${APP_STORE_WIDTH}x${APP_STORE_HEIGHT} pixels (iOS App Store format)
- ASPECT RATIO: approximately 1:2.16 (TALLER and NARROWER than standard 9:16)
- This means you have LESS horizontal space but MORE vertical space than usual
- COMPOSITION:
  * Center content horizontally (limited width)
  * Use extra vertical space for breathing room above and below
  * Keep all elements within 15% safe margins from edges
  * Mockups and text should fit comfortably without touching edges
- Generate content that works directly at this aspect ratio`;

  if (isRTL) {
    contextPrompt += `\n- This is a RIGHT-TO-LEFT language - text must flow from right to left`;
  }

  return contextPrompt;
}

// For "with-text" mode - standard text replacement
function buildImageEditPrompt(
  translatedText: string,
  targetLang: string,
  targetLangName: string
): string {
  const rtlLanguages = ["ar", "he"];
  const isRTL = rtlLanguages.includes(targetLang);

  let prompt = `Edit this App Store screenshot image for iOS. `;
  
  prompt += `TARGET DIMENSIONS: ${APP_STORE_WIDTH}x${APP_STORE_HEIGHT} pixels (iOS App Store format). `;
  prompt += `ASPECT RATIO: approximately 1:2.16 - this is TALLER and NARROWER than standard 9:16. `;
  prompt += `You have LESS horizontal space but MORE vertical space than usual. `;
  
  prompt += `COMPOSITION RULES: `;
  prompt += `- Center content horizontally since width is limited. `;
  prompt += `- Use the extra vertical space for breathing room. `;
  prompt += `- Keep all elements within 15% safe margins from edges. `;
  prompt += `- Text should be sized for readability at this tall narrow format. `;
  
  prompt += `Replace the existing text with the following ${targetLangName} text: "${translatedText}". `;
  
  prompt += `Keep the exact same design, layout, colors, and visual style. `;
  prompt += `Only change the text content to the new ${targetLangName} translation. `;
  prompt += `Maintain the same font style but ensure text is centered and readable. `;
  
  if (isRTL) {
    prompt += `This is a right-to-left language, so ensure the text flows correctly from right to left. `;
  }

  prompt += `The final image should look professional and ready for the iOS App Store.`;

  return prompt;
}

// Endpoint to resize image to exact App Store dimensions
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl } = body;

    if (!imageUrl) {
      return NextResponse.json(
        { error: "Missing imageUrl" },
        { status: 400 }
      );
    }

    // Fetch the image
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();

    // Use sharp to resize
    const sharp = (await import("sharp")).default;
    
    // Get original dimensions to check aspect ratio
    const metadata = await sharp(Buffer.from(imageBuffer)).metadata();
    const originalAspect = (metadata.width || 1) / (metadata.height || 1);
    const targetAspect = APP_STORE_WIDTH / APP_STORE_HEIGHT; // ~0.462
    
    let resizedBuffer: Buffer;
    
    // If AI generated close to the target aspect ratio, use contain with padding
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
      // AI generated different aspect, use cover from top to preserve text/mockups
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

    return NextResponse.json({
      success: true,
      resizedImageUrl: dataUri,
      width: APP_STORE_WIDTH,
      height: APP_STORE_HEIGHT,
    });
  } catch (error) {
    console.error("Resize error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Resize failed" },
      { status: 500 }
    );
  }
}
