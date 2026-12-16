import {
  BrandDnaContext,
  HashtagGenerateInput,
  SeoAnalyzeInput
} from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildHashtagPrompt = (
  brand: BrandDnaContext,
  input: HashtagGenerateInput
) => {
  const systemPrompt = `You are a social hashtag strategist.
Generate relevant hashtags grouped into broad, niche, and brandSpecific.
NEVER claim hashtags are trending or popular without external verification.
Respond ONLY with valid JSON:
{
  "broad": ["#Tag1", "#Tag2"],
  "niche": ["#Tag3", "#Tag4"],
  "brandSpecific": ["#Tag5", "#Tag6"]
}`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

Platform: ${input.platform}
Topic: ${input.topic}
Exclude strictly any prohibited hashtags.`;

  return { systemPrompt, userPrompt };
};

export const buildSeoPrompt = (
  brand: BrandDnaContext | null,
  input: SeoAnalyzeInput
) => {
  const systemPrompt = `You are an SEO content auditor.
Analyze title quality, meta description, keyword usage, heading structure, organization, and internal linking opportunities.
Respond ONLY with valid JSON:
{
  "overallScore": 78,
  "titleAnalysis": { "score": 80, "feedback": "string" },
  "metaDescriptionAnalysis": { "score": 75, "feedback": "string" },
  "keywordAnalysis": {
    "foundKeywords": ["string"],
    "missingKeywords": ["string"],
    "feedback": "string"
  },
  "headingStructure": { "headingCount": 4, "feedback": "string" },
  "contentOrganization": { "feedback": "string" },
  "internalLinkingOpportunities": ["string", "string"]
}`;

  const userPrompt = `${brand ? formatBrandDnaPrompt(brand) : "No brand profile attached."}

SEO AUDIT INPUT:
- Title: ${input.title}
- Meta Description: ${input.metaDescription}
- Target Keywords: ${input.targetKeywords.join(", ") || "None"}
- Body:
${input.body.slice(0, 6000)}`;

  return { systemPrompt, userPrompt };
};
