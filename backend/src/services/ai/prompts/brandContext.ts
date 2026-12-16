import { BrandDnaContext } from "../types";

export const formatBrandDnaPrompt = (brand: BrandDnaContext): string => {
  return [
    `BRAND DNA PROFILE:`,
    `- Brand Name: ${brand.brandName}`,
    `- Industry: ${brand.industry}`,
    `- Description: ${brand.brandDescription}`,
    `- Target Audience: ${brand.targetAudience}`,
    `- Personality Traits: ${brand.brandPersonality.join(", ") || "Professional"}`,
    `- Communication Tone: ${brand.communicationTone}`,
    `- Preferred Writing Style: ${brand.preferredWritingStyle}`,
    `- Products & Services: ${brand.productsAndServices.join(", ") || "Core offerings"}`,
    `- Preferred Hashtags: ${brand.preferredHashtags.join(", ") || "None"}`,
    `- STRICTLY PROHIBITED Hashtags (never use): ${brand.prohibitedHashtags.join(", ") || "None"}`,
    `- STRICTLY AVOIDED Words (never use): ${brand.wordsToAvoid.join(", ") || "None"}`
  ].join("\n");
};
