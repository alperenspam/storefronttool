// Translation mappings for common App Store phrases
// These help guide the AI to produce better localized text

export const TRANSLATION_CONTEXT: Record<string, string> = {
  en: "English - Use clear, concise marketing language",
  de: "German - Use formal 'Sie' form, compound words are common",
  fr: "French - Use elegant, sophisticated tone",
  es: "Spanish - Use engaging, warm tone. Avoid literal translations",
  "es-MX": "Mexican Spanish - Use Latin American expressions",
  it: "Italian - Use expressive, passionate language",
  pt: "Portuguese - Use clear, direct language",
  "pt-BR": "Brazilian Portuguese - Use casual, friendly tone",
  ja: "Japanese - Use polite form, keep text concise as Japanese is compact",
  ko: "Korean - Use formal polite speech level (합니다체)",
  "zh-Hans": "Simplified Chinese - Use modern, concise expressions",
  "zh-Hant": "Traditional Chinese - Use formal, elegant expressions",
  ru: "Russian - Use formal tone, be mindful of word length",
  ar: "Arabic - Right-to-left, use Modern Standard Arabic",
  tr: "Turkish - Use formal language, vowel harmony matters",
  nl: "Dutch - Use direct, clear language",
  pl: "Polish - Use formal tone",
  sv: "Swedish - Use clear, modern language",
  da: "Danish - Use informal but professional tone",
  no: "Norwegian - Use Bokmål standard",
  fi: "Finnish - Keep it concise, Finnish words can be long",
  th: "Thai - Use polite particles, no spaces between words",
  vi: "Vietnamese - Use appropriate honorifics",
  id: "Indonesian - Use formal language",
  ms: "Malay - Use standard Malay",
  hi: "Hindi - Use Devanagari script, formal tone",
  he: "Hebrew - Right-to-left, use modern Hebrew",
  el: "Greek - Use modern Greek, formal tone",
  cs: "Czech - Use formal language",
  hu: "Hungarian - Be mindful of word order",
  ro: "Romanian - Use diacritics correctly",
  uk: "Ukrainian - Use formal Ukrainian",
  hr: "Croatian - Use standard Croatian",
  sk: "Slovak - Use formal Slovak",
  ca: "Catalan - Use standard Catalan",
};

export function getTranslationContext(langCode: string): string {
  const baseCode = langCode.split("-")[0];
  return TRANSLATION_CONTEXT[langCode] || TRANSLATION_CONTEXT[baseCode] || "Use natural, marketing-appropriate language";
}

// Helper to parse emphasized text (wrapped in *asterisks* or **double asterisks**)
export function parseEmphasis(text: string): { text: string; emphasizedWords: string[] } {
  const emphasizedWords: string[] = [];
  const regex = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    emphasizedWords.push(match[1] || match[2]);
  }
  
  // Remove emphasis markers for clean text
  const cleanText = text.replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, '$1$2');
  
  return { text: cleanText, emphasizedWords };
}

// Build translation prompt
export function buildTranslationPrompt(
  originalText: string,
  targetLang: string,
  targetLangName: string,
  emphasizedWords: string[]
): string {
  const context = getTranslationContext(targetLang);
  
  let prompt = `Translate the following App Store screenshot text to ${targetLangName}. `;
  prompt += `${context}. `;
  prompt += `This is marketing copy for a mobile app - make it compelling and natural, not a literal translation. `;
  
  if (emphasizedWords.length > 0) {
    prompt += `Pay special attention to these key words/phrases that should be emphasized in the translation: ${emphasizedWords.join(", ")}. `;
  }
  
  prompt += `Keep the translation concise as it needs to fit on a mobile screenshot. `;
  prompt += `Original text: "${originalText}"`;
  
  return prompt;
}

