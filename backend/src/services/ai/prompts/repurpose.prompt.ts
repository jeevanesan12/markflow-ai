import { BrandDnaContext, RepurposeInput } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildRepurposePrompt = (
  brand: BrandDnaContext,
  input: RepurposeInput
) => {
  const targetNote =
    input.regenerateTarget && input.regenerateTarget !== "all"
      ? `Regenerate ONLY a fresh variation for "${input.regenerateTarget}" while still returning valid values for all schema keys.`
      : "Generate distinct, non-repetitive platform-native adaptations across all outputs.";

  const systemPrompt = `You are MARKFLOW AI's Campaign DNA Repurposing Engine.
Transform the source brief or blog article into distinct, non-repetitive channel assets that preserve the core message and Brand DNA.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "linkedinPost": "string (professional thought-leadership style, hook + insight + CTA)",
  "instagramCaption": "string (engaging concise caption with emojis and hashtags)",
  "facebookPost": "string (conversational community-oriented paragraphs + question/CTA)",
  "promotionalCopy": "string (punchy short promo copy under 450 chars)",
  "hashtags": ["#Tag1", "#Tag2", "#Tag3"],
  "ctaVariations": ["string", "string", "string"]
}`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

SOURCE TYPE: ${input.sourceType.toUpperCase()}
${input.sourceTitle ? `SOURCE TITLE: ${input.sourceTitle}` : ""}
INSTRUCTION: ${targetNote}

SOURCE CONTENT:
${input.sourceContent}`;

  return { systemPrompt, userPrompt };
};
