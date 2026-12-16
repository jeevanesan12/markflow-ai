import React, { useState } from "react";
import { BookOpen, Globe, Hash, Save, Search } from "lucide-react";
import {
  analyzeReadabilityRequest,
  analyzeSeoRequest,
  localizeContentRequest,
  suggestHashtagsRequest
} from "../../services/ai.service";
import { createContentRequest } from "../../services/content.service";
import {
  AiExecutionMeta,
  AiReadabilityResult,
  AiSeoResponseData,
  BrandProfile,
  SocialPlatform,
  SupportedLanguage
} from "../../types";
import { extractApiErrorMessage } from "../../utils/formatters";
import { Alert } from "../common/Alert";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Card } from "../common/Card";
import { Input } from "../common/Input";
import { TagInput } from "../common/TagInput";
import { Textarea } from "../common/Textarea";
import { AiProviderBadge } from "./AiProviderBadge";

interface IntelligenceStudioTabProps {
  brands: BrandProfile[];
  onContentSaved: () => Promise<void>;
}

export const IntelligenceStudioTab: React.FC<IntelligenceStudioTabProps> = ({
  brands,
  onContentSaved
}) => {
  // A. Hashtags state
  const [hashBrandId, setHashBrandId] = useState(brands[0]?._id || "");
  const [hashTopic, setHashTopic] = useState("");
  const [hashPlatform, setHashPlatform] = useState<SocialPlatform>("LINKEDIN");
  const [hashResult, setHashResult] = useState<{
    broad: string[];
    niche: string[];
    brandSpecific: string[];
    filteredProhibitedCount: number;
  } | null>(null);
  const [hashMeta, setHashMeta] = useState<AiExecutionMeta | null>(null);
  const [hashLoading, setHashLoading] = useState(false);

  // B. SEO state
  const [seoBrandId, setSeoBrandId] = useState(brands[0]?._id || "");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoMetaDesc, setSeoMetaDesc] = useState("");
  const [seoKeywords, setSeoKeywords] = useState<string[]>([]);
  const [seoBody, setSeoBody] = useState("");
  const [seoResult, setSeoResult] = useState<AiSeoResponseData["seo"] | null>(
    null
  );
  const [seoMeta, setSeoMeta] = useState<AiExecutionMeta | null>(null);
  const [seoLoading, setSeoLoading] = useState(false);

  // C. Readability state
  const [readText, setReadText] = useState("");
  const [readResult, setReadResult] = useState<AiReadabilityResult | null>(
    null
  );
  const [readLoading, setReadLoading] = useState(false);

  // D. Localization state
  const [locBrandId, setLocBrandId] = useState(brands[0]?._id || "");
  const [locLang, setLocLang] = useState<SupportedLanguage>("Tamil");
  const [locTitle, setLocTitle] = useState("");
  const [locContent, setLocContent] = useState("");
  const [locCta, setLocCta] = useState("");
  const [locResult, setLocResult] = useState<{
    localizedTitle: string;
    localizedContent: string;
    localizedCta: string;
    toneNotes: string;
  } | null>(null);
  const [locMeta, setLocMeta] = useState<AiExecutionMeta | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locSaving, setLocSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const runHashtags = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setHashLoading(true);
    try {
      const data = await suggestHashtagsRequest({
        brandProfileId: hashBrandId,
        topic: hashTopic.trim(),
        platform: hashPlatform
      });
      setHashResult(data.hashtags);
      setHashMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Hashtag suggestion failed"));
    } finally {
      setHashLoading(false);
    }
  };

  const runSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSeoLoading(true);
    try {
      const data = await analyzeSeoRequest({
        brandProfileId: seoBrandId || undefined,
        title: seoTitle.trim(),
        metaDescription: seoMetaDesc.trim(),
        body: seoBody.trim(),
        targetKeywords: seoKeywords
      });
      setSeoResult(data.seo);
      setSeoMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "SEO analysis failed"));
    } finally {
      setSeoLoading(false);
    }
  };

  const runReadability = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setReadLoading(true);
    try {
      const metrics = await analyzeReadabilityRequest(readText.trim());
      setReadResult(metrics);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Readability calculation failed"));
    } finally {
      setReadLoading(false);
    }
  };

  const runLocalization = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLocLoading(true);
    try {
      const data = await localizeContentRequest({
        brandProfileId: locBrandId,
        targetLanguage: locLang,
        title: locTitle.trim(),
        content: locContent.trim(),
        cta: locCta.trim()
      });
      setLocResult(data.localization);
      setLocMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Localization failed"));
    } finally {
      setLocLoading(false);
    }
  };

  const handleSaveLocalized = async () => {
    if (!locResult) return;
    setLocSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await createContentRequest({
        brandProfileId: locBrandId,
        platform: "LINKEDIN",
        contentType: "LOCALIZED",
        title: locResult.localizedTitle,
        body: locResult.localizedContent,
        cta: locResult.localizedCta,
        language: locLang,
        aiProvider: locMeta?.provider || "manual",
        aiModel: locMeta?.model || "",
        status: "DRAFT"
      });
      setSuccess(`Saved ${locLang} localized draft to MongoDB.`);
      await onContentSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save localized draft"));
    } finally {
      setLocSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error ? <Alert type="error" message={error} /> : null}
      {success ? <Alert type="success" message={success} /> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* A. Hashtag Assistant */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <Hash className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Hashtag Assistant
                </h3>
                <p className="text-xs text-ink-500">
                  Broad, niche, and brand-specific tags respecting prohibited
                  rules
                </p>
              </div>
            </div>
            <AiProviderBadge meta={hashMeta} />
          </div>

          <form onSubmit={(e) => void runHashtags(e)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={hashBrandId}
                onChange={(e) => setHashBrandId(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
              >
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.brandName}
                  </option>
                ))}
              </select>
              <select
                value={hashPlatform}
                onChange={(e) =>
                  setHashPlatform(e.target.value as SocialPlatform)
                }
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
              >
                <option value="LINKEDIN">LinkedIn</option>
                <option value="INSTAGRAM">Instagram</option>
                <option value="FACEBOOK">Facebook</option>
              </select>
            </div>
            <Input
              label="Campaign / Post Topic *"
              placeholder="e.g. Cloud Cost Observability"
              value={hashTopic}
              onChange={(e) => setHashTopic(e.target.value)}
              required
            />
            <Button type="submit" variant="accent" isLoading={hashLoading}>
              Suggest Hashtags
            </Button>
          </form>

          {hashResult ? (
            <div className="space-y-3 rounded-xl border border-hairline bg-ivory p-4 text-xs">
              <HashtagGroup label="Broad" items={hashResult.broad} />
              <HashtagGroup label="Niche" items={hashResult.niche} />
              <HashtagGroup
                label="Brand-Specific"
                items={hashResult.brandSpecific}
              />
              {hashResult.filteredProhibitedCount > 0 ? (
                <p className="text-ink-500">
                  Filtered out {hashResult.filteredProhibitedCount} prohibited
                  Brand DNA hashtag(s).
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>

        {/* C. Deterministic Readability Analysis */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-hairline pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-base font-medium text-ink-900">
                Readability Analysis
              </h3>
              <p className="text-xs text-ink-500">
                Deterministic word, sentence, paragraph, and reading time
                metrics
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void runReadability(e)} className="space-y-3">
            <Textarea
              label="Paste Copy or Article *"
              rows={5}
              placeholder="Paste any social post or article draft to analyze readability..."
              value={readText}
              onChange={(e) => setReadText(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" isLoading={readLoading}>
              Calculate Readability
            </Button>
          </form>

          {readResult ? (
            <div className="space-y-3 rounded-xl border border-hairline bg-ivory p-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <MetricBox label="Words" value={readResult.wordCount} />
                <MetricBox label="Sentences" value={readResult.sentenceCount} />
                <MetricBox
                  label="Read Time"
                  value={`${readResult.estimatedReadingMinutes}m`}
                />
                <MetricBox
                  label="Avg Sentence"
                  value={`${readResult.averageSentenceLength}w`}
                />
                <MetricBox
                  label="Paragraphs"
                  value={readResult.paragraphCount}
                />
                <MetricBox
                  label="Avg Paragraph"
                  value={`${readResult.averageParagraphLength}w`}
                />
              </div>
              <ul className="space-y-1 text-xs text-ink-600">
                {readResult.feedback.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* B. SEO Assistant */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <Search className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-serif text-base font-medium text-ink-900">
                  SEO Assistant
                </h3>
                <p className="text-xs text-ink-500">
                  Audits title, meta description, keywords, headings, and links
                </p>
              </div>
            </div>
            <AiProviderBadge meta={seoMeta} />
          </div>

          <form onSubmit={(e) => void runSeo(e)} className="space-y-3">
            <select
              value={seoBrandId}
              onChange={(e) => setSeoBrandId(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
            >
              {brands.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.brandName}
                </option>
              ))}
            </select>
            <Input
              label="SEO Title *"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              required
            />
            <Input
              label="Meta Description"
              value={seoMetaDesc}
              onChange={(e) => setSeoMetaDesc(e.target.value)}
            />
            <TagInput
              label="Target Keywords"
              values={seoKeywords}
              onChange={setSeoKeywords}
            />
            <Textarea
              label="Article Body *"
              rows={4}
              value={seoBody}
              onChange={(e) => setSeoBody(e.target.value)}
              required
            />
            <Button type="submit" variant="accent" isLoading={seoLoading}>
              Analyze SEO
            </Button>
          </form>

          {seoResult ? (
            <div className="space-y-2.5 rounded-xl border border-hairline bg-ivory p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink-900">Overall Score</span>
                <Badge variant="accent">{seoResult.overallScore} / 100</Badge>
              </div>
              <p className="text-ink-700">
                <strong>Title ({seoResult.titleAnalysis.score}):</strong>{" "}
                {seoResult.titleAnalysis.feedback}
              </p>
              <p className="text-ink-700">
                <strong>
                  Meta ({seoResult.metaDescriptionAnalysis.score}):
                </strong>{" "}
                {seoResult.metaDescriptionAnalysis.feedback}
              </p>
              <p className="text-ink-700">
                <strong>Keywords:</strong> {seoResult.keywordAnalysis.feedback}
              </p>
              <p className="text-ink-700">
                <strong>Headings ({seoResult.headingStructure.headingCount}):</strong>{" "}
                {seoResult.headingStructure.feedback}
              </p>
              <p className="text-ink-700">
                <strong>Organization:</strong>{" "}
                {seoResult.contentOrganization.feedback}
              </p>
              <div>
                <strong className="text-ink-900">
                  Internal Linking Ideas:
                </strong>
                <ul className="mt-1 space-y-0.5 text-ink-600">
                  {seoResult.internalLinkingOpportunities.map((link) => (
                    <li key={link}>• {link}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </Card>

        {/* D. Content Localization */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Content Localization
                </h3>
                <p className="text-xs text-ink-500">
                  Translate & adapt into English, Tamil, or Hindi preserving Brand
                  DNA
                </p>
              </div>
            </div>
            <AiProviderBadge meta={locMeta} />
          </div>

          <form onSubmit={(e) => void runLocalization(e)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={locBrandId}
                onChange={(e) => setLocBrandId(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
              >
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.brandName}
                  </option>
                ))}
              </select>
              <select
                value={locLang}
                onChange={(e) =>
                  setLocLang(e.target.value as SupportedLanguage)
                }
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
              >
                <option value="English">English</option>
                <option value="Tamil">Tamil (தமிழ்)</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <Input
              label="Title (Optional)"
              value={locTitle}
              onChange={(e) => setLocTitle(e.target.value)}
            />
            <Textarea
              label="Source Content *"
              rows={4}
              placeholder="Paste the marketing post or message to localize..."
              value={locContent}
              onChange={(e) => setLocContent(e.target.value)}
              required
            />
            <Input
              label="CTA (Optional)"
              value={locCta}
              onChange={(e) => setLocCta(e.target.value)}
            />
            <Button type="submit" variant="accent" isLoading={locLoading}>
              Translate & Localize
            </Button>
          </form>

          {locResult ? (
            <div className="space-y-3 rounded-xl border border-hairline bg-ivory p-4">
              <Input
                label="Localized Title"
                value={locResult.localizedTitle}
                onChange={(e) =>
                  setLocResult({ ...locResult, localizedTitle: e.target.value })
                }
              />
              <Textarea
                label="Localized Body"
                rows={4}
                value={locResult.localizedContent}
                onChange={(e) =>
                  setLocResult({
                    ...locResult,
                    localizedContent: e.target.value
                  })
                }
              />
              <Input
                label="Localized CTA"
                value={locResult.localizedCta}
                onChange={(e) =>
                  setLocResult({ ...locResult, localizedCta: e.target.value })
                }
              />
              {locResult.toneNotes ? (
                <p className="text-xs text-ink-500">{locResult.toneNotes}</p>
              ) : null}
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void handleSaveLocalized()}
                isLoading={locSaving}
              >
                <Save className="h-3.5 w-3.5" />
                Save Localized Draft
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
};

const HashtagGroup: React.FC<{ label: string; items: string[] }> = ({
  label,
  items
}) => (
  <div>
    <p className="mb-1 font-semibold text-ink-700">{label}</p>
    <div className="flex flex-wrap gap-1.5">
      {items.map((tag) => (
        <Badge key={tag} variant="accent">
          {tag}
        </Badge>
      ))}
    </div>
  </div>
);

const MetricBox: React.FC<{ label: string; value: string | number }> = ({
  label,
  value
}) => (
  <div className="rounded-lg border border-hairline bg-white p-2">
    <p className="font-serif text-lg text-ink-900">{value}</p>
    <p className="text-[11px] text-ink-500">{label}</p>
  </div>
);
