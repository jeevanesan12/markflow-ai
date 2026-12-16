import { BrandDnaContext, CampaignGenerateInput } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildCampaignPrompt = (
  brand: BrandDnaContext,
  input: CampaignGenerateInput
) => {
  const systemPrompt = `You are a senior B2B/B2C marketing strategist for MARKFLOW AI.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "concept": "string",
  "headline": "string",
  "mainMarketingMessage": "string",
  "audienceInsights": "string",
  "contentAngles": ["string", "string", "string"],
  "ctaSuggestions": ["string", "string", "string"],
  "keywords": ["string", "string", "string", "string", "string"]
}
Strictly follow Brand DNA constraints and never include prohibited hashtags or avoided words.`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

CAMPAIGN BRIEF:
- Campaign Name: ${input.campaignName}
- Product/Service: ${input.productOrService}
- Objective: ${input.objective}
- Target Audience: ${input.targetAudience}
- Description: ${input.description}
- Main Message: ${input.mainMessage}
- Preferred Platforms: ${input.preferredPlatforms.join(", ") || "LinkedIn, Instagram, Facebook"}
- Tone: ${input.tone}
- Call To Action: ${input.callToAction}
- Seed Keywords: ${input.keywords.join(", ") || "None"}

Generate a strategic campaign plan tailored to this brand and objective.`;

  return { systemPrompt, userPrompt };
};
