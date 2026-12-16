import React, { useMemo, useState } from "react";
import { Eye, Pencil, RefreshCw, Save, Sparkles } from "lucide-react";
import { generateAiBlogRequest } from "../../services/ai.service";
import { createContentRequest } from "../../services/content.service";
import {
  AiBlogGeneratePayload,
  AiExecutionMeta,
  BlogHeading,
  BrandProfile,
  Campaign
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

interface BlogWriterTabProps {
  brands: BrandProfile[];
  campaigns: Campaign[];
  onContentSaved: () => Promise<void>;
}

export const BlogWriterTab: React.FC<BlogWriterTabProps> = ({
  brands,
  campaigns,
  onContentSaved
}) => {
  const [brandProfileId, setBrandProfileId] = useState(brands[0]?._id || "");
  const [campaignId, setCampaignId] = useState("");
  const [topic, setTopic] = useState("");
  const [targetAudience, setTargetAudience] = useState(
    brands[0]?.targetAudience || ""
  );
  const [keywords, setKeywords] = useState<string[]>([]);
  const [articlePurpose, setArticlePurpose] = useState("Educate & Convert");
  const [tone, setTone] = useState(brands[0]?.communicationTone || "");
  const [desiredWordCount, setDesiredWordCount] = useState(700);

  const [seoTitle, setSeoTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [headings, setHeadings] = useState<BlogHeading[]>([]);
  const [body, setBody] = useState("");
  const [conclusion, setConclusion] = useState("");
  const [cta, setCta] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [aiMeta, setAiMeta] = useState<AiExecutionMeta | null>(null);

  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [loading, setLoading] = useState(false);
  const [regenSection, setRegenSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const liveStats = useMemo(() => {
    const full = [introduction, body, conclusion, cta].join(" ").trim();
    const words = full ? full.split(/\s+/).filter(Boolean).length : 0;
    return {
      wordCount: words,
      readingMinutes: words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0
    };
  }, [introduction, body, conclusion, cta]);

  const handleGenerate = async (
    section: NonNullable<AiBlogGeneratePayload["regenerateSection"]> = "all"
  ) => {
    setError(null);
    setSuccess(null);
    if (section === "all") {
      setLoading(true);
    } else {
      setRegenSection(section);
    }

    try {
      const data = await generateAiBlogRequest({
        brandProfileId,
        campaignId: campaignId || undefined,
        topic: topic.trim(),
        targetAudience: targetAudience.trim(),
        keywords,
        articlePurpose: articlePurpose.trim(),
        tone: tone.trim(),
        desiredWordCount,
        regenerateSection: section,
        existingDraft:
          section !== "all"
            ? { seoTitle, metaDescription, introduction, body, conclusion, cta }
            : undefined
      });

      if (section === "all" || section === "seoTitle") {
        setSeoTitle(data.blog.seoTitle);
      }
      if (section === "all" || section === "metaDescription") {
        setMetaDescription(data.blog.metaDescription);
      }
      if (section === "all" || section === "introduction") {
        setIntroduction(data.blog.introduction);
      }
      if (section === "all" || section === "headings") {
        setHeadings(data.blog.headings);
      }
      if (section === "all" || section === "body") {
        setBody(data.blog.body);
      }
      if (section === "all" || section === "conclusion") {
        setConclusion(data.blog.conclusion);
      }
      if (section === "all" || section === "cta") {
        setCta(data.blog.cta);
      }
      if (section === "all") {
        setTags(data.blog.tags);
      }
      setAiMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to generate blog article"));
    } finally {
      setLoading(false);
      setRegenSection(null);
    }
  };

  const handleSaveDraft = async () => {
    if (!body.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await createContentRequest({
        brandProfileId,
        campaignId: campaignId || undefined,
        platform: "BLOG",
        contentType: "BLOG_ARTICLE",
        title: seoTitle || topic,
        seoTitle,
        metaDescription,
        introduction,
        headings,
        body,
        conclusion,
        cta,
        keywords,
        tags,
        language: "English",
        aiProvider: aiMeta?.provider || "manual",
        aiModel: aiMeta?.model || "",
        status: "DRAFT"
      });
      setSuccess("Blog draft saved to MongoDB.");
      await onContentSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save blog draft"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="space-y-4 lg:col-span-4">
        <div>
          <h3 className="font-serif text-lg font-medium text-ink-900">
            AI Blog Brief
          </h3>
          <p className="text-xs text-ink-500">
            Generate SEO-structured articles grounded in your Brand DNA.
          </p>
        </div>

        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerate("all");
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-700">
              Brand DNA Profile *
            </label>
            <select
              value={brandProfileId}
              onChange={(e) => setBrandProfileId(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
            >
              {brands.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.brandName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-700">
              Link to Campaign (Optional)
            </label>
            <select
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
            >
              <option value="">Standalone Article</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Blog Topic *"
            placeholder="e.g. Reducing Cloud Telemetry Costs Without Losing Visibility"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            required
          />

          <Input
            label="Target Audience *"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            required
          />

          <Input
            label="Article Purpose *"
            value={articlePurpose}
            onChange={(e) => setArticlePurpose(e.target.value)}
            required
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Tone *"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              required
            />
            <Input
              label="Target Words"
              type="number"
              min={200}
              max={3500}
              value={desiredWordCount}
              onChange={(e) => setDesiredWordCount(Number(e.target.value) || 700)}
            />
          </div>

          <TagInput
            label="SEO Keywords"
            values={keywords}
            onChange={setKeywords}
          />

          <Button
            type="submit"
            variant="accent"
            className="w-full"
            isLoading={loading}
          >
            <Sparkles className="h-4 w-4" />
            Generate Complete Article
          </Button>
        </form>
      </Card>

      <Card className="space-y-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-lg font-medium text-ink-900">
                Blog Editor & Preview
              </h3>
              <Badge variant="default">{liveStats.wordCount} words</Badge>
              <Badge variant="default">
                {liveStats.readingMinutes} min read
              </Badge>
            </div>
            <AiProviderBadge meta={aiMeta} />
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={viewMode === "edit" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setViewMode("edit")}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant={viewMode === "preview" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setViewMode("preview")}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Button>
          </div>
        </div>

        {viewMode === "edit" ? (
          <div className="space-y-4">
            <SectionHeader
              label="SEO Title"
              onRegenerate={() => void handleGenerate("seoTitle")}
              loading={regenSection === "seoTitle"}
              disabled={!topic.trim()}
            />
            <Input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Generated SEO title..."
            />

            <SectionHeader
              label="Meta Description"
              onRegenerate={() => void handleGenerate("metaDescription")}
              loading={regenSection === "metaDescription"}
              disabled={!topic.trim()}
            />
            <Textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Generated 140–160 char meta description..."
            />

            <SectionHeader
              label="Introduction"
              onRegenerate={() => void handleGenerate("introduction")}
              loading={regenSection === "introduction"}
              disabled={!topic.trim()}
            />
            <Textarea
              rows={3}
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
            />

            {headings.length > 0 ? (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-700">
                  Generated Outline ({headings.length} headings)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {headings.map((h, idx) => (
                    <Badge key={`${h.text}-${idx}`} variant="default">
                      {h.level}: {h.text}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            <SectionHeader
              label="Article Body (Markdown)"
              onRegenerate={() => void handleGenerate("body")}
              loading={regenSection === "body"}
              disabled={!topic.trim()}
            />
            <Textarea
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />

            <SectionHeader
              label="Conclusion"
              onRegenerate={() => void handleGenerate("conclusion")}
              loading={regenSection === "conclusion"}
              disabled={!topic.trim()}
            />
            <Textarea
              rows={3}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
            />

            <SectionHeader
              label="Article CTA"
              onRegenerate={() => void handleGenerate("cta")}
              loading={regenSection === "cta"}
              disabled={!topic.trim()}
            />
            <Input value={cta} onChange={(e) => setCta(e.target.value)} />

            <TagInput label="Suggested Tags" values={tags} onChange={setTags} />

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="primary"
                disabled={!body.trim()}
                onClick={() => void handleSaveDraft()}
                isLoading={saving}
              >
                <Save className="h-4 w-4" />
                Save Blog Draft
              </Button>
            </div>
          </div>
        ) : (
          <article className="space-y-4 rounded-2xl border border-hairline bg-ivory p-6">
            <h1 className="font-serif text-2xl font-medium text-ink-900">
              {seoTitle || "Untitled Article"}
            </h1>
            {metaDescription ? (
              <p className="text-xs italic text-ink-500">{metaDescription}</p>
            ) : null}
            <p className="text-sm leading-relaxed text-ink-700">
              {introduction}
            </p>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink-900">
              {body}
            </div>
            {conclusion ? (
              <p className="text-sm leading-relaxed text-ink-700">
                {conclusion}
              </p>
            ) : null}
            {cta ? (
              <div className="rounded-xl border border-terracotta-200 bg-peach p-4 text-sm font-medium text-terracotta-600">
                {cta}
              </div>
            ) : null}
          </article>
        )}
      </Card>
    </div>
  );
};

const SectionHeader: React.FC<{
  label: string;
  onRegenerate: () => void;
  loading: boolean;
  disabled: boolean;
}> = ({ label, onRegenerate, loading, disabled }) => (
  <div className="flex items-center justify-between">
    <span className="text-xs font-medium text-ink-700">{label}</span>
    <button
      type="button"
      onClick={onRegenerate}
      disabled={disabled || loading}
      className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-500 hover:text-terracotta-600 disabled:opacity-40"
    >
      <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
      Regenerate
    </button>
  </div>
);
