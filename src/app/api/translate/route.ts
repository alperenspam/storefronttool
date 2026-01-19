import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getTranslationContext } from "@/lib/translations";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, targetLang, targetLangName, emphasizedWords } = body;

    if (!text || !targetLang || !targetLangName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const context = getTranslationContext(targetLang);
    
    const emphasisNote = emphasizedWords && emphasizedWords.length > 0
      ? `Pay special attention to these key words that should be emphasized/preserved: ${emphasizedWords.join(", ")}.`
      : "";

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are an expert App Store marketing translator. Your translations should be:
- Natural and compelling (not literal)
- Appropriate for mobile app marketing
- Concise (fits on a mobile screenshot)
- Culturally appropriate for the target market

${context}

IMPORTANT: Only output the translated text. No explanations, no quotes, no additional formatting.`,
        },
        {
          role: "user",
          content: `Translate this App Store screenshot text to ${targetLangName}:

"${text}"

${emphasisNote}

Remember: Output ONLY the translated text, nothing else.`,
        },
      ],
      max_tokens: 200,
      temperature: 0.7,
    });

    const translatedText = response.choices[0]?.message?.content?.trim() || text;

    return NextResponse.json({
      success: true,
      originalText: text,
      translatedText: translatedText,
      targetLang,
      targetLangName,
    });
  } catch (error) {
    console.error("Translation error:", error);
    
    if (error instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${error.message}` },
        { status: error.status || 500 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Translation failed" },
      { status: 500 }
    );
  }
}
