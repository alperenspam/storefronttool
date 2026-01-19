import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl } = body;

    if (!imageUrl) {
      return NextResponse.json(
        { error: "Missing imageUrl" },
        { status: 400 }
      );
    }

    console.log("Analyzing screenshot with GPT-4o Vision...");

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this App Store screenshot and extract the text.

RULES:
1. Find the TITLE (main headline) - usually the largest text at the top or center
2. If any word in the TITLE is visually emphasized (bold, different color, larger size, highlighted), wrap it with asterisks like *this*
3. Find any SUBTITLE or secondary text if present
4. Ignore UI elements, buttons, app interface text - only extract marketing/promotional text

RESPOND IN THIS EXACT JSON FORMAT:
{
  "title": "The main headline with *emphasized* words marked",
  "subtitle": "Secondary text if any, or empty string",
  "otherText": "Any other promotional text, or empty string"
}

Only return the JSON, nothing else.`,
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high",
              },
            },
          ],
        },
      ],
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content || "";
    console.log("GPT-4o response:", content);

    // Parse JSON from response
    let result;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse GPT response:", parseError);
      // Return raw content as title if parsing fails
      result = {
        title: content.trim(),
        subtitle: "",
        otherText: "",
      };
    }

    return NextResponse.json({
      success: true,
      title: result.title || "",
      subtitle: result.subtitle || "",
      otherText: result.otherText || "",
    });
  } catch (error) {
    console.error("OCR error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "OCR failed" },
      { status: 500 }
    );
  }
}
