import { BrandDnaContext, SocialGenerateInput } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

const PLATFORM_GUIDANCE: Record<SocialGenerateInput["platform"], string> = {
  LINKEDIN:
    "Platform: LinkedIn. Style: Authoritative, insightful, professional tone. Strong opening hook on line 1, clear value paragraphs, executive-friendly formatting, subtle professional CTA, 2-4 relevant hashtags at the bottom. Minimal or no emojis.",
  INSTAGRAM:
    "Platform: Instagram. Style: Engaging opening hook, concise punchy caption, tasteful relevant emojis, clear CTA, and 5-8 relevant hashtags at the end.",
  FACEBOOK:
    "Platform: Facebook. Style: Conversational, warm, community/audience-focused storytelling, short readable paragraphs, inviting question or clear CTA, 1-3 hashtags."
};

export const buildSocialPrompt = (
  brand: BrandDnaContext,
  input: SocialGenerateInput,
  charLimit: number
) => {
  const systemPrompt = `You are a social media copywriter for MARKFLOW AI.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "hook": "string",
  "caption": "string (complete ready-to-publish post under ${charLimit} characters)",
  "cta": "string",
  "hashtags": ["#Tag1", "#Tag2"]
}
Strictly respect platform tone differences, character limit (${charLimit}), and Brand DNA rules.`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

${PLATFORM_GUIDANCE[input.platform]}
- Content Type: ${input.contentType}
- Requested Tone: ${input.tone || brand.communicationTone}
- Character Limit: ${charLimit}
- Brief: ${input.brief}

Write a platform-native ${input.platform} post.`;

  return { systemPrompt, userPrompt };
};
