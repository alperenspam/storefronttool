import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrls } = body;

    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return NextResponse.json(
        { error: "At least one image URL is required" },
        { status: 400 }
      );
    }

    if (imageUrls.length > 5) {
      return NextResponse.json(
        { error: "Maximum 5 images allowed for analysis" },
        { status: 400 }
      );
    }

    // Build the content array with images
    const imageContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] = imageUrls.map(
      (url: string) => ({
        type: "image_url" as const,
        image_url: {
          url: url,
          detail: "high" as const,
        },
      })
    );

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert UI/UX designer and App Store screenshot analyst. Your job is to analyze competitor App Store screenshots and extract their visual style in extreme detail.

You will output a comprehensive style analysis that can be used as a prompt for an AI image generation model (Nano Banana Pro) to recreate similar styled screenshots.

Focus on these aspects:
1. TYPOGRAPHY: Font family (or closest match), weight, size hierarchy, letter spacing, line height, text effects (shadows, outlines, gradients)
2. COLOR PALETTE: Primary colors (hex codes if possible), secondary colors, accent colors, gradient directions and colors, background colors
3. LAYOUT: Text positioning (top/middle/bottom), device mockup placement, spacing and margins, alignment
4. VISUAL EFFECTS: Shadows, glows, blur effects, overlays, patterns, textures
5. DEVICE MOCKUP: Frame style, angle, size relative to canvas, shadow/reflection
6. MOOD/ATMOSPHERE: Overall feeling (minimal, bold, playful, professional, etc.)
7. SPECIAL ELEMENTS: Icons, badges, decorative elements, illustrations

Be extremely specific and detailed. The output should be usable as a direct prompt for image generation.`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze these ${imageUrls.length} App Store screenshot(s) and extract a detailed style guide. 

Output your analysis in this format:

## STYLE ANALYSIS

### Typography
[Detailed typography analysis]

### Color Palette
[Detailed color analysis with hex codes]

### Layout & Composition
[Detailed layout analysis]

### Visual Effects
[Detailed effects analysis]

### Device Mockup Style
[Detailed mockup analysis]

### Overall Mood
[Overall style description]

---

## GENERATION PROMPT

[Write a single, comprehensive prompt that can be used with an AI image generation model to create App Store screenshots in this exact style. The prompt should be detailed enough that the AI can recreate the visual style faithfully. Include all the key elements: typography style, colors, layout, effects, and mood. Make it actionable and specific.]`,
            },
            ...imageContent,
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const analysisText = response.choices[0]?.message?.content || "";

    // Extract the generation prompt from the analysis
    const promptMatch = analysisText.match(/## GENERATION PROMPT\s*([\s\S]*?)(?:$|---)/i);
    const generationPrompt = promptMatch 
      ? promptMatch[1].trim() 
      : analysisText;

    return NextResponse.json({
      success: true,
      fullAnalysis: analysisText,
      generationPrompt: generationPrompt,
    });
  } catch (error) {
    console.error("Style analysis error:", error);
    
    if (error instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${error.message}` },
        { status: error.status || 500 }
      );
    }

    return NextResponse.json(
      { error: "Failed to analyze style" },
      { status: 500 }
    );
  }
}
