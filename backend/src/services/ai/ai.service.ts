import { z } from "zod";
import { env } from "../../config/env";
import { AIUsageLog, BrandProfile } from "../../models";
import { AppError } from "../../utils/appError";
import {
  fallbackAnalyzeSeo,
  fallbackGenerateBlog,
  fallbackGenerateCampaign,
  fallbackGenerateHashtags,
  fallbackGenerateSocial,
  fallbackLocalize,
  fallbackRepurpose
} from "./fallback.provider";
import { callGroqJson, GroqProviderError, GroqTokenUsage } from "./groq.provider";
import { buildBlogPrompt } from "./prompts/blog.prompt";
import { buildCampaignPrompt } from "./prompts/campaign.prompt";
import { buildLocalizationPrompt } from "./prompts/localization.prompt";
import {
  buildCommentReplyPrompt,
  buildWeeklyReportPrompt
} from "./prompts/report.prompt";
import { buildRepurposePrompt } from "./prompts/repurpose.prompt";
import { buildHashtagPrompt, buildSeoPrompt } from "./prompts/seo.prompt";
import { buildSocialPrompt } from "./prompts/social.prompt";
import {
  AiExecutionMeta,
  BlogGenerateInput,
  BlogGenerateOutput,
  BrandDnaContext,
  CampaignGenerateInput,
  CampaignGenerateOutput,
  HashtagGenerateInput,
  HashtagGenerateOutput,
  LocalizeInput,
  LocalizeOutput,
  ReadabilityAnalyzeOutput,
  RepurposeInput,
  RepurposeOutput,
  SeoAnalyzeInput,
  SeoAnalyzeOutput,
  SocialGenerateInput,
  SocialGenerateOutput
} from "./types";

const campaignResponseSchema = z.object({
  concept: z.string().min(1),
  headline: z.string().min(1),
  mainMarketingMessage: z.string().min(1),
  audienceInsights: z.string().min(1),
  contentAngles: z.array(z.string().min(1)).min(1),
  ctaSuggestions: z.array(z.string().min(1)).min(1),
  keywords: z.array(z.string().min(1)).min(1)
});

const socialResponseSchema = z.object({
  hook: z.string().min(1),
  caption: z.string().min(1),
  cta: z.string().min(1),
  hashtags: z.array(z.string()).default([])
});

const blogResponseSchema = z.object({
  seoTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  introduction: z.string().min(1),
  headings: z
    .array(
      z.object({
        level: z.enum(["H2", "H3"]),
        text: z.string().min(1)
      })
    )
    .default([]),
  body: z.string().min(1),
  conclusion: z.string().min(1),
  cta: z.string().min(1),
  keywords: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([])
});

const repurposeResponseSchema = z.object({
  linkedinPost: z.string().min(1),
  instagramCaption: z.string().min(1),
  facebookPost: z.string().min(1),
  promotionalCopy: z.string().min(1),
  hashtags: z.array(z.string()).default([]),
  ctaVariations: z.array(z.string()).default([])
});

const hashtagResponseSchema = z.object({
  broad: z.array(z.string()).default([]),
  niche: z.array(z.string()).default([]),
  brandSpecific: z.array(z.string()).default([])
});

const seoResponseSchema = z.object({
  overallScore: z.number().min(0).max(100),
  titleAnalysis: z.object({
    score: z.number().min(0).max(100),
    feedback: z.string()
  }),
  metaDescriptionAnalysis: z.object({
    score: z.number().min(0).max(100),
    feedback: z.string()
  }),
  keywordAnalysis: z.object({
    foundKeywords: z.array(z.string()),
    missingKeywords: z.array(z.string()),
    feedback: z.string()
  }),
  headingStructure: z.object({
    headingCount: z.number().min(0),
    feedback: z.string()
  }),
  contentOrganization: z.object({ feedback: z.string() }),
  internalLinkingOpportunities: z.array(z.string())
});

const localizeResponseSchema = z.object({
  localizedTitle: z.string().min(1),
  localizedContent: z.string().min(1),
  localizedCta: z.string().min(1),
  toneNotes: z.string().default("")
});

const getBrandContext = async (
  brandProfileId: string,
  workspaceId: string
): Promise<BrandDnaContext> => {
  const brand = await BrandProfile.findOne({
    _id: brandProfileId,
    workspaceId
  }).lean();

  if (!brand) {
    throw new AppError("Brand profile not found in this workspace", 404);
  }

  return {
    id: brand._id.toString(),
    brandName: brand.brandName,
    industry: brand.industry,
    brandDescription: brand.brandDescription,
    targetAudience: brand.targetAudience,
    brandPersonality: brand.brandPersonality || [],
    communicationTone: brand.communicationTone,
    preferredWritingStyle: brand.preferredWritingStyle,
    productsAndServices: brand.productsAndServices || [],
    preferredHashtags: brand.preferredHashtags || [],
    prohibitedHashtags: brand.prohibitedHashtags || [],
    wordsToAvoid: brand.wordsToAvoid || [],
    brandWebsite: brand.brandWebsite
  };
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripAvoidedWords = (text: string, wordsToAvoid: string[]): string => {
  let result = text;
  for (const word of wordsToAvoid) {
    const clean = word.trim();
    if (!clean) continue;
    const regex = new RegExp(`\\b${escapeRegex(clean)}\\b`, "gi");
    result = result.replace(regex, "").replace(/\s{2,}/g, " ");
  }
  return result.trim();
};

const filterBrandHashtags = (
  hashtags: string[],
  prohibitedHashtags: string[]
): { allowed: string[]; filteredCount: number } => {
  const prohibitedSet = new Set(
    prohibitedHashtags.map((h) => h.trim().toLowerCase().replace(/^#/, ""))
  );
  const allowed: string[] = [];
  const seen = new Set<string>();
  let filteredCount = 0;

  for (const raw of hashtags) {
    const clean = raw.trim();
    if (!clean) continue;
    const formatted = clean.startsWith("#") ? clean : `#${clean}`;
    const key = formatted.slice(1).toLowerCase();
    if (prohibitedSet.has(key)) {
      filteredCount += 1;
      continue;
    }
    if (!seen.has(key)) {
      seen.add(key);
      allowed.push(formatted);
    }
  }

  return { allowed, filteredCount };
};

const computeEstimatedCost = (
  usage: GroqTokenUsage | null
): { estimatedCost: number | null; isCostConfigured: boolean } => {
  if (
    env.aiCostPer1kInputTokens === null ||
    env.aiCostPer1kOutputTokens === null
  ) {
    return { estimatedCost: null, isCostConfigured: false };
  }
  if (!usage || usage.inputTokens === null || usage.outputTokens === null) {
    return { estimatedCost: null, isCostConfigured: true };
  }
  const cost =
    (usage.inputTokens / 1000) * env.aiCostPer1kInputTokens +
    (usage.outputTokens / 1000) * env.aiCostPer1kOutputTokens;
  return {
    estimatedCost: Number(cost.toFixed(6)),
    isCostConfigured: true
  };
};

const recordAiUsageLog = async (params: {
  workspaceId: string;
  userId?: string;
  provider: "groq" | "fallback";
  model: string;
  feature: string;
  requestType: string;
  usage: GroqTokenUsage | null;
  status: "SUCCESS" | "FAILED";
  errorCode?: string;
  errorMessage?: string;
}): Promise<void> => {
  try {
    const costInfo =
      params.provider === "groq"
        ? computeEstimatedCost(params.usage)
        : { estimatedCost: null, isCostConfigured: false };

    await AIUsageLog.create({
      workspaceId: params.workspaceId,
      userId: params.userId,
      provider: params.provider,
      model: params.model,
      feature: params.feature,
      requestType: params.requestType,
      inputTokens: params.usage?.inputTokens ?? null,
      outputTokens: params.usage?.outputTokens ?? null,
      totalTokens: params.usage?.totalTokens ?? null,
      estimatedCost: costInfo.estimatedCost,
      isCostConfigured: costInfo.isCostConfigured,
      status: params.status,
      errorCode: params.errorCode,
      errorMessage: params.errorMessage
    });
  } catch {
    // Usage logging must never break primary generation flows
  }
};

const runWithFallback = async <T>(params: {
  workspaceId: string;
  userId?: string;
  feature: string;
  requestType: string;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  fallbackFn: () => T;
  temperature?: number;
}): Promise<{ result: T; meta: AiExecutionMeta }> => {
  try {
    const groqResult = await callGroqJson<unknown>({
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      temperature: params.temperature
    });

    const parsed = params.schema.safeParse(groqResult.data);
    if (!parsed.success) {
      throw new GroqProviderError(
        "Groq JSON output failed schema validation",
        "INVALID_JSON"
      );
    }

    await recordAiUsageLog({
      workspaceId: params.workspaceId,
      userId: params.userId,
      provider: "groq",
      model: groqResult.model,
      feature: params.feature,
      requestType: params.requestType,
      usage: groqResult.usage,
      status: "SUCCESS"
    });

    return {
      result: parsed.data,
      meta: {
        provider: "groq",
        isFallback: false,
        model: groqResult.model
      }
    };
  } catch (error) {
    const errorCode =
      error instanceof GroqProviderError ? error.code : "PROVIDER_ERROR";
    const reason =
      error instanceof Error
        ? error.message
        : "Groq provider unavailable; used fallback generator";

    if (errorCode !== "MISSING_KEY") {
      await recordAiUsageLog({
        workspaceId: params.workspaceId,
        userId: params.userId,
        provider: "groq",
        model: env.groqModel,
        feature: params.feature,
        requestType: params.requestType,
        usage: null,
        status: "FAILED",
        errorCode,
        errorMessage: reason
      });
    }

    if (!env.aiFallbackMode) {
      throw new AppError(reason, 503);
    }

    const fallbackOutput = params.fallbackFn();
    await recordAiUsageLog({
      workspaceId: params.workspaceId,
      userId: params.userId,
      provider: "fallback",
      model: "markflow-deterministic-fallback",
      feature: params.feature,
      requestType: params.requestType,
      usage: null,
      status: "SUCCESS"
    });

    return {
      result: fallbackOutput,
      meta: {
        provider: "fallback",
        isFallback: true,
        model: "markflow-deterministic-fallback",
        fallbackReason: reason
      }
    };
  }
};

export const generateCampaignBrief = async (
  workspaceId: string,
  input: CampaignGenerateInput,
  userId?: string
): Promise<{
  campaign: CampaignGenerateOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName" | "industry">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildCampaignPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "CAMPAIGN_GENERATOR",
    requestType: "campaign_brief",
    ...prompts,
    schema: campaignResponseSchema,
    fallbackFn: () => fallbackGenerateCampaign(brand, input)
  });

  const sanitized: CampaignGenerateOutput = {
    concept: stripAvoidedWords(result.concept, brand.wordsToAvoid),
    headline: stripAvoidedWords(result.headline, brand.wordsToAvoid),
    mainMarketingMessage: stripAvoidedWords(
      result.mainMarketingMessage,
      brand.wordsToAvoid
    ),
    audienceInsights: stripAvoidedWords(
      result.audienceInsights,
      brand.wordsToAvoid
    ),
    contentAngles: result.contentAngles.map((a) =>
      stripAvoidedWords(a, brand.wordsToAvoid)
    ),
    ctaSuggestions: result.ctaSuggestions.map((c) =>
      stripAvoidedWords(c, brand.wordsToAvoid)
    ),
    keywords: result.keywords
  };

  return {
    campaign: sanitized,
    brand: { id: brand.id, brandName: brand.brandName, industry: brand.industry },
    ai: meta
  };
};

export const generateSocialContent = async (
  workspaceId: string,
  input: SocialGenerateInput,
  userId?: string
): Promise<{
  social: SocialGenerateOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const charLimit = env.platformCharLimits[input.platform];
  const prompts = buildSocialPrompt(brand, input, charLimit);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "SOCIAL_GENERATOR",
    requestType: input.platform,
    ...prompts,
    schema: socialResponseSchema,
    fallbackFn: () => fallbackGenerateSocial(brand, input, charLimit)
  });

  const filteredTags = filterBrandHashtags(
    result.hashtags,
    brand.prohibitedHashtags
  ).allowed;

  let cleanCaption = stripAvoidedWords(result.caption, brand.wordsToAvoid);
  for (const prohibited of brand.prohibitedHashtags) {
    const tag = prohibited.startsWith("#") ? prohibited : `#${prohibited}`;
    cleanCaption = cleanCaption.replace(
      new RegExp(escapeRegex(tag), "gi"),
      ""
    );
  }
  cleanCaption = cleanCaption.trim();
  if (cleanCaption.length > charLimit) {
    cleanCaption = `${cleanCaption.slice(0, Math.max(0, charLimit - 3))}...`;
  }

  return {
    social: {
      platform: input.platform,
      hook: stripAvoidedWords(result.hook, brand.wordsToAvoid),
      caption: cleanCaption,
      cta: stripAvoidedWords(result.cta, brand.wordsToAvoid),
      hashtags: filteredTags,
      characterCount: cleanCaption.length,
      characterLimit: charLimit
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};

export const generateBlogArticle = async (
  workspaceId: string,
  input: BlogGenerateInput,
  userId?: string
): Promise<{
  blog: BlogGenerateOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildBlogPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "BLOG_WRITER",
    requestType: input.regenerateSection || "all",
    ...prompts,
    schema: blogResponseSchema,
    fallbackFn: () => fallbackGenerateBlog(brand, input)
  });

  const introduction = stripAvoidedWords(result.introduction, brand.wordsToAvoid);
  const body = stripAvoidedWords(result.body, brand.wordsToAvoid);
  const conclusion = stripAvoidedWords(result.conclusion, brand.wordsToAvoid);
  const cta = stripAvoidedWords(result.cta, brand.wordsToAvoid);
  const combined = [introduction, body, conclusion, cta].join(" ");
  const wordCount = combined.trim().split(/\s+/).filter(Boolean).length;

  return {
    blog: {
      seoTitle: stripAvoidedWords(result.seoTitle, brand.wordsToAvoid),
      metaDescription: stripAvoidedWords(
        result.metaDescription,
        brand.wordsToAvoid
      ),
      introduction,
      headings: result.headings,
      body,
      conclusion,
      cta,
      keywords: result.keywords,
      tags: result.tags,
      wordCount,
      estimatedReadingMinutes: Math.max(1, Math.ceil(wordCount / 200))
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};

export const repurposeCampaignContent = async (
  workspaceId: string,
  input: RepurposeInput,
  userId?: string
): Promise<{
  repurposed: RepurposeOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildRepurposePrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "REPURPOSE_ENGINE",
    requestType: input.regenerateTarget || "all",
    ...prompts,
    schema: repurposeResponseSchema,
    fallbackFn: () => fallbackRepurpose(brand, input)
  });

  const filteredHashtags = filterBrandHashtags(
    result.hashtags,
    brand.prohibitedHashtags
  ).allowed;

  return {
    repurposed: {
      linkedinPost: stripAvoidedWords(result.linkedinPost, brand.wordsToAvoid),
      instagramCaption: stripAvoidedWords(
        result.instagramCaption,
        brand.wordsToAvoid
      ),
      facebookPost: stripAvoidedWords(result.facebookPost, brand.wordsToAvoid),
      promotionalCopy: stripAvoidedWords(
        result.promotionalCopy,
        brand.wordsToAvoid
      ),
      hashtags: filteredHashtags,
      ctaVariations: result.ctaVariations.map((c) =>
        stripAvoidedWords(c, brand.wordsToAvoid)
      )
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};

export const suggestHashtags = async (
  workspaceId: string,
  input: HashtagGenerateInput,
  userId?: string
): Promise<{
  hashtags: HashtagGenerateOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildHashtagPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "HASHTAG_ASSISTANT",
    requestType: input.platform,
    ...prompts,
    schema: hashtagResponseSchema,
    fallbackFn: () => fallbackGenerateHashtags(brand, input)
  });

  const broad = filterBrandHashtags(result.broad, brand.prohibitedHashtags);
  const niche = filterBrandHashtags(result.niche, brand.prohibitedHashtags);
  const brandSpecific = filterBrandHashtags(
    result.brandSpecific,
    brand.prohibitedHashtags
  );

  return {
    hashtags: {
      broad: broad.allowed,
      niche: niche.allowed,
      brandSpecific: brandSpecific.allowed,
      filteredProhibitedCount:
        broad.filteredCount + niche.filteredCount + brandSpecific.filteredCount
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};

export const analyzeSeo = async (
  workspaceId: string,
  input: SeoAnalyzeInput,
  userId?: string
): Promise<{
  seo: SeoAnalyzeOutput;
  ai: AiExecutionMeta;
}> => {
  const brand = input.brandProfileId
    ? await getBrandContext(input.brandProfileId, workspaceId)
    : null;
  const prompts = buildSeoPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "SEO_ASSISTANT",
    requestType: "seo_audit",
    ...prompts,
    schema: seoResponseSchema,
    fallbackFn: () => fallbackAnalyzeSeo(input)
  });

  return { seo: result, ai: meta };
};

export const analyzeReadability = (text: string): ReadabilityAnalyzeOutput => {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const sentences = trimmed
    ? trimmed
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const sentenceCount = Math.max(1, sentences.length);

  const paragraphs = trimmed
    ? trimmed
        .split(/\n\s*\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const paragraphCount = Math.max(1, paragraphs.length);

  const averageSentenceLength = Number((wordCount / sentenceCount).toFixed(1));
  const averageParagraphLength = Number((wordCount / paragraphCount).toFixed(1));
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const feedback: string[] = [];
  if (wordCount === 0) {
    feedback.push("Enter content to calculate readability metrics.");
  } else {
    if (averageSentenceLength > 22) {
      feedback.push(
        `Average sentence length is ${averageSentenceLength} words. Consider splitting long sentences for easier scanning.`
      );
    } else {
      feedback.push(
        `Average sentence length (${averageSentenceLength} words) is clear and concise.`
      );
    }

    if (averageParagraphLength > 90) {
      feedback.push(
        `Paragraphs average ${averageParagraphLength} words; aim for shorter 40–80 word blocks for web readability.`
      );
    } else {
      feedback.push(
        `Paragraph density (${averageParagraphLength} words/paragraph) works well for digital readers.`
      );
    }
  }

  return {
    wordCount,
    sentenceCount: wordCount === 0 ? 0 : sentences.length,
    averageSentenceLength: wordCount === 0 ? 0 : averageSentenceLength,
    paragraphCount: wordCount === 0 ? 0 : paragraphs.length,
    averageParagraphLength: wordCount === 0 ? 0 : averageParagraphLength,
    estimatedReadingMinutes: wordCount === 0 ? 0 : estimatedReadingMinutes,
    feedback
  };
};

export const localizeContent = async (
  workspaceId: string,
  input: LocalizeInput,
  userId?: string
): Promise<{
  localization: LocalizeOutput;
  brand: Pick<BrandDnaContext, "id" | "brandName">;
  ai: AiExecutionMeta;
}> => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildLocalizationPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "LOCALIZATION",
    requestType: input.targetLanguage,
    ...prompts,
    schema: localizeResponseSchema,
    fallbackFn: () => fallbackLocalize(brand, input)
  });

  return {
    localization: {
      targetLanguage: input.targetLanguage,
      localizedTitle: result.localizedTitle,
      localizedContent: result.localizedContent,
      localizedCta: result.localizedCta,
      toneNotes: result.toneNotes
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};

const weeklyReportNarrativeSchema = z.object({
  summaryNarrative: z.string().min(1),
  successfulActivities: z.array(z.string()).default([]),
  areasForImprovement: z.array(z.string()).default([]),
  suggestedNextActions: z.array(z.string()).default([])
});

export const generateWeeklyReportNarrative = async (params: {
  workspaceId: string;
  userId?: string;
  metricsSnapshot: {
    totalCampaigns: number;
    contentGenerated: number;
    postsPublished: number;
    publishingFailures: number;
    pendingApprovals: number;
    totalAiRequests: number;
    platformActivity: Array<{ platform: string; published: number; failed: number }>;
  };
}) => {
  const prompts = buildWeeklyReportPrompt(params.metricsSnapshot);
  const m = params.metricsSnapshot;

  const { result, meta } = await runWithFallback({
    workspaceId: params.workspaceId,
    userId: params.userId,
    feature: "WEEKLY_REPORT",
    requestType: "weekly_summary",
    ...prompts,
    schema: weeklyReportNarrativeSchema,
    fallbackFn: () => ({
      summaryNarrative: `During this reporting period, the workspace created ${m.totalCampaigns} campaign(s), generated ${m.contentGenerated} content asset(s), and published ${m.postsPublished} post(s) with ${m.publishingFailures} publishing failure(s). There are currently ${m.pendingApprovals} item(s) awaiting editorial review and ${m.totalAiRequests} logged AI studio request(s).`,
      successfulActivities: [
        `${m.postsPublished} post(s) completed publication across connected/configured channels.`,
        `${m.contentGenerated} content draft(s) created within workspace workflows.`
      ],
      areasForImprovement:
        m.publishingFailures > 0
          ? [
              `Investigate ${m.publishingFailures} failed publishing attempt(s) in Content Calendar.`,
              m.pendingApprovals > 0
                ? `Clear ${m.pendingApprovals} pending item(s) in the Approval Center.`
                : "Maintain consistent editorial review cadence."
            ]
          : [
              m.pendingApprovals > 0
                ? `Review ${m.pendingApprovals} pending item(s) waiting in Approval Center.`
                : "No publishing failures recorded in this period; expand content cadence."
            ],
      suggestedNextActions: [
        "Verify connected LinkedIn and WordPress accounts in Settings before scheduling next week's slots.",
        "Approve queued content in Approval Center to populate the Content Calendar.",
        "Review AI usage breakdown to optimize prompt workflows."
      ]
    })
  });

  return { report: result, ai: meta };
};

const commentReplySchema = z.object({
  suggestedReply: z.string().min(1),
  toneSummary: z.string().default("")
});

export const generateCommentReplySuggestion = async (
  workspaceId: string,
  input: {
    brandProfileId: string;
    platform: "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "WORDPRESS";
    commentText: string;
    postContext?: string;
  },
  userId?: string
) => {
  const brand = await getBrandContext(input.brandProfileId, workspaceId);
  const prompts = buildCommentReplyPrompt(brand, input);

  const { result, meta } = await runWithFallback({
    workspaceId,
    userId,
    feature: "COMMENT_REPLY_ASSISTANT",
    requestType: input.platform,
    ...prompts,
    schema: commentReplySchema,
    fallbackFn: () => ({
      suggestedReply: `Thank you for sharing your thoughts! At ${brand.brandName}, we appreciate your perspective${input.postContext ? ` on ${input.postContext.slice(0, 60)}` : ""}. Feel free to reach out or explore ${brand.brandWebsite || brand.brandName} if you'd like to discuss further.`,
      toneSummary: `Aligned with ${brand.brandName}'s ${brand.communicationTone} voice (manual suggestion only — review before posting).`
    })
  });

  return {
    suggestion: {
      suggestedReply: stripAvoidedWords(result.suggestedReply, brand.wordsToAvoid),
      toneSummary: result.toneSummary,
      requiresManualConfirmation: true
    },
    brand: { id: brand.id, brandName: brand.brandName },
    ai: meta
  };
};
