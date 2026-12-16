export type AiProviderName = "groq" | "fallback";

export interface AiExecutionMeta {
  provider: AiProviderName;
  isFallback: boolean;
  model: string;
  fallbackReason?: string;
}

export interface BrandDnaContext {
  id: string;
  brandName: string;
  industry: string;
  brandDescription: string;
  targetAudience: string;
  brandPersonality: string[];
  communicationTone: string;
  preferredWritingStyle: string;
  productsAndServices: string[];
  preferredHashtags: string[];
  prohibitedHashtags: string[];
  wordsToAvoid: string[];
  brandWebsite?: string;
}

export type SocialPlatform = "LINKEDIN" | "INSTAGRAM" | "FACEBOOK";
export type SupportedLanguage = "English" | "Tamil" | "Hindi";

export interface CampaignGenerateInput {
  brandProfileId: string;
  campaignName: string;
  productOrService: string;
  objective: string;
  targetAudience: string;
  description: string;
  mainMessage: string;
  preferredPlatforms: string[];
  tone: string;
  callToAction: string;
  keywords: string[];
}

export interface CampaignGenerateOutput {
  concept: string;
  headline: string;
  mainMarketingMessage: string;
  audienceInsights: string;
  contentAngles: string[];
  ctaSuggestions: string[];
  keywords: string[];
}

export interface SocialGenerateInput {
  brandProfileId: string;
  campaignId?: string;
  platform: SocialPlatform;
  brief: string;
  contentType: string;
  tone?: string;
}

export interface SocialGenerateOutput {
  platform: SocialPlatform;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
  characterCount: number;
  characterLimit: number;
}

export interface BlogGenerateInput {
  brandProfileId: string;
  campaignId?: string;
  topic: string;
  targetAudience: string;
  keywords: string[];
  articlePurpose: string;
  tone: string;
  desiredWordCount: number;
  regenerateSection?:
    | "all"
    | "seoTitle"
    | "metaDescription"
    | "introduction"
    | "headings"
    | "body"
    | "conclusion"
    | "cta";
  existingDraft?: Partial<BlogGenerateOutput>;
}

export interface BlogHeading {
  level: "H2" | "H3";
  text: string;
}

export interface BlogGenerateOutput {
  seoTitle: string;
  metaDescription: string;
  introduction: string;
  headings: BlogHeading[];
  body: string;
  conclusion: string;
  cta: string;
  keywords: string[];
  tags: string[];
  wordCount: number;
  estimatedReadingMinutes: number;
}

export type RepurposeTarget =
  | "all"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "promotional"
  | "hashtags"
  | "ctas";

export interface RepurposeInput {
  brandProfileId: string;
  campaignId?: string;
  sourceType: "brief" | "blog";
  sourceTitle?: string;
  sourceContent: string;
  regenerateTarget?: RepurposeTarget;
}

export interface RepurposeOutput {
  linkedinPost: string;
  instagramCaption: string;
  facebookPost: string;
  promotionalCopy: string;
  hashtags: string[];
  ctaVariations: string[];
}

export interface HashtagGenerateInput {
  brandProfileId: string;
  topic: string;
  platform: SocialPlatform;
}

export interface HashtagGenerateOutput {
  broad: string[];
  niche: string[];
  brandSpecific: string[];
  filteredProhibitedCount: number;
}

export interface SeoAnalyzeInput {
  brandProfileId?: string;
  title: string;
  metaDescription: string;
  body: string;
  targetKeywords: string[];
}

export interface SeoAnalyzeOutput {
  overallScore: number;
  titleAnalysis: { score: number; feedback: string };
  metaDescriptionAnalysis: { score: number; feedback: string };
  keywordAnalysis: {
    foundKeywords: string[];
    missingKeywords: string[];
    feedback: string;
  };
  headingStructure: { headingCount: number; feedback: string };
  contentOrganization: { feedback: string };
  internalLinkingOpportunities: string[];
}

export interface ReadabilityAnalyzeOutput {
  wordCount: number;
  sentenceCount: number;
  averageSentenceLength: number;
  paragraphCount: number;
  averageParagraphLength: number;
  estimatedReadingMinutes: number;
  feedback: string[];
}

export interface LocalizeInput {
  brandProfileId: string;
  targetLanguage: SupportedLanguage;
  title?: string;
  content: string;
  cta?: string;
}

export interface LocalizeOutput {
  targetLanguage: SupportedLanguage;
  localizedTitle: string;
  localizedContent: string;
  localizedCta: string;
  toneNotes: string;
}
