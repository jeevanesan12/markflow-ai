import { BrandDnaContext } from "../types";
import { formatBrandDnaPrompt } from "./brandContext";

export const buildWeeklyReportPrompt = (metricsJson: Record<string, unknown>) => {
  const systemPrompt = `You are a marketing operations analyst for MARKFLOW AI.
Summarize the supplied verified workspace metrics into an executive weekly report.
CRITICAL RULE: ONLY cite numbers that appear in the supplied JSON metrics. NEVER invent numbers, percentages, impressions, or engagement figures.
Respond ONLY with valid JSON matching:
{
  "summaryNarrative": "string (2-3 concise paragraphs summarizing verified activity)",
  "successfulActivities": ["string", "string"],
  "areasForImprovement": ["string", "string"],
  "suggestedNextActions": ["string", "string", "string"]
}`;

  const userPrompt = `VERIFIED WORKSPACE METRICS (DO NOT INVENT DATA):
${JSON.stringify(metricsJson, null, 2)}

Write the weekly marketing performance summary.`;

  return { systemPrompt, userPrompt };
};

export const buildCommentReplyPrompt = (
  brand: BrandDnaContext,
  params: { platform: string; commentText: string; postContext?: string }
) => {
  const systemPrompt = `You are a brand community manager for MARKFLOW AI.
Draft a helpful, brand-aligned reply suggestion for a manually supplied audience comment.
Respond ONLY with valid JSON:
{
  "suggestedReply": "string",
  "toneSummary": "string"
}`;

  const userPrompt = `${formatBrandDnaPrompt(brand)}

PLATFORM: ${params.platform}
${params.postContext ? `POST CONTEXT: ${params.postContext}` : ""}
AUDIENCE COMMENT: ${params.commentText}

Draft a suggested reply for human review before posting.`;

  return { systemPrompt, userPrompt };
};
