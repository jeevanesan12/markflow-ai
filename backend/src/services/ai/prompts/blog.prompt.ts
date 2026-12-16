import { BlogGenerateInput, BrandDnaContext } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildBlogPrompt = (
  brand: BrandDnaContext,
  input: BlogGenerateInput
) => {
  const sectionNote =
    input.regenerateSection && input.regenerateSection !== "all"
      ? `FOCUS: Regenerate primarily the "${input.regenerateSection}" section to be fresher while keeping full JSON structure valid and consistent with the existing draft.`
      : "Generate a complete, cohesive, SEO-structured blog article.";

  const systemPrompt = `You are a senior SEO content strategist and blog editor for MARKFLOW AI.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "seoTitle": "string (50-65 chars ideal)",
  "metaDescription": "string (140-160 chars ideal)",
  "introduction": "string",
  "headings": [
    { "level": "H2", "text": "string" },
    { "level": "H3", "text": "string" }
  ],
  "body": "string (well-structured markdown article body including H2/H3 sections matching headings)",
  "conclusion": "string",
  "cta": "string",
  "keywords": ["string"],
  "tags": ["string"]
}
Never include avoided words or prohibited hashtags.`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

BLOG BRIEF:
- Topic: ${input.topic}
- Target Audience: ${input.targetAudience}
- Target Keywords: ${input.keywords.join(", ") || input.topic}
- Purpose: ${input.articlePurpose}
- Tone: ${input.tone}
- Desired Word Count: ~${input.desiredWordCount} words
- ${sectionNote}
${input.existingDraft?.seoTitle ? `- Existing Title Context: ${input.existingDraft.seoTitle}` : ""}`;

  return { systemPrompt, userPrompt };
};
