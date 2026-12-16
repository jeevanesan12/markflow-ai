import { BrandDnaContext, LocalizeInput } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildLocalizationPrompt = (
  brand: BrandDnaContext,
  input: LocalizeInput
) => {
  const systemPrompt = `You are a multilingual marketing localization specialist fluent in English, Tamil (தமிழ்), and Hindi (हिन्दी).
Translate and culturally adapt the marketing copy into ${input.targetLanguage} while preserving the original meaning, Brand DNA tone, and CTA.
Respond ONLY with valid JSON:
{
  "localizedTitle": "string",
  "localizedContent": "string",
  "localizedCta": "string",
  "toneNotes": "string"
}`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

TARGET LANGUAGE: ${input.targetLanguage}
ORIGINAL TITLE: ${input.title || ""}
ORIGINAL CONTENT:
${input.content}
ORIGINAL CTA: ${input.cta || ""}`;

  return { systemPrompt, userPrompt };
};
