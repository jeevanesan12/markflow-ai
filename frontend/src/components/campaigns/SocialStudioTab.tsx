import React, { useState } from "react";
import { RefreshCw, Save, Sparkles } from "lucide-react";
import { generateAiSocialRequest } from "../../services/ai.service";
import { createContentRequest } from "../../services/content.service";
import {
  AiExecutionMeta,
  BrandProfile,
  Campaign,
  SocialPlatform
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

const PLATFORM_LIMITS: Record<SocialPlatform, number> = {
  LINKEDIN: 3000,
  INSTAGRAM: 2200,
  FACEBOOK: 5000
};

interface SocialStudioTabProps {
  brands: BrandProfile[];
  campaigns: Campaign[];
  onContentSaved: () => Promise<void>;
}

export const SocialStudioTab: React.FC<SocialStudioTabProps> = ({
  brands,
  campaigns,
  onContentSaved
}) => {
  const [brandProfileId, setBrandProfileId] = useState(brands[0]?._id || "");
  const [campaignId, setCampaignId] = useState("");
  const [platform, setPlatform] = useState<SocialPlatform>("LINKEDIN");
  const [contentType, setContentType] = useState("Thought Leadership");
  const [tone, setTone] = useState("");
  const [brief, setBrief] = useState("");

  const [hook, setHook] = useState("");
  const [caption, setCaption] = useState("");
  const [cta, setCta] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [charLimit, setCharLimit] = useState(PLATFORM_LIMITS.LINKEDIN);
  const [aiMeta, setAiMeta] = useState<AiExecutionMeta | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePlatformSelect = (next: SocialPlatform) => {
    setPlatform(next);
    setCharLimit(PLATFORM_LIMITS[next]);
  };

  const runGeneration = async () => {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const data = await generateAiSocialRequest({
        brandProfileId,
        campaignId: campaignId || undefined,
        platform,
        brief: brief.trim(),
        contentType,
        tone: tone.trim() || undefined
      });

      setHook(data.social.hook);
      setCaption(data.social.caption);
      setCta(data.social.cta);
      setHashtags(data.social.hashtags);
      setCharLimit(data.social.characterLimit);
      setAiMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to generate social content"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration();
  };

  const handleSaveDraft = async () => {
    if (!caption.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await createContentRequest({
        brandProfileId,
        campaignId: campaignId || undefined,
        platform,
        contentType,
        title: hook.slice(0, 120) || `${platform} Draft`,
        body: caption,
        cta,
        hashtags,
        language: "English",
        aiProvider: aiMeta?.provider || "manual",
        aiModel: aiMeta?.model || "",
        status: "DRAFT"
      });
      setSuccess(`${platform} draft saved to MongoDB.`);
      await onContentSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save draft"));
    } finally {
      setSaving(false);
    }
  };

  const selectedBrand = brands.find((b) => b._id === brandProfileId);
  const overLimit = caption.length > charLimit;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="space-y-4 lg:col-span-5">
        <div>
          <h3 className="font-serif text-lg font-medium text-ink-900">
            Multi-Platform Social Composer
          </h3>
          <p className="text-xs text-ink-500">
            Generates platform-native copy for LinkedIn, Instagram, or Facebook.
          </p>
        </div>

        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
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
              <option value="">Standalone Post</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ink-700">
              Target Platform *
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(["LINKEDIN", "INSTAGRAM", "FACEBOOK"] as SocialPlatform[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePlatformSelect(p)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      platform === p
                        ? "border-terracotta-200 bg-peach text-terracotta-600"
                        : "border-hairline bg-ivory text-ink-600 hover:bg-sand"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-700">
                Content Type
              </label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
              >
                <option value="Thought Leadership">Thought Leadership</option>
                <option value="Product Highlight">Product Highlight</option>
                <option value="Educational Tip">Educational Tip</option>
                <option value="Announcement">Announcement</option>
                <option value="Community Question">Community Question</option>
              </select>
            </div>
            <Input
              label="Tone Override (Optional)"
              placeholder="Uses Brand DNA tone if empty"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
            />
          </div>

          <Textarea
            label="Content Brief *"
            rows={4}
            placeholder="What is this post about? Include key metrics, launch details, or audience angle..."
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            required
          />

          <div className="flex gap-2">
            <Button
              type="submit"
              variant="accent"
              className="flex-1"
              isLoading={loading}
            >
              <Sparkles className="h-4 w-4" />
              Generate {platform}
            </Button>
            {caption ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => void runGeneration()}
                isLoading={loading}
                title="Regenerate post"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <div className="space-y-6 lg:col-span-7">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg font-medium text-ink-900">
                Editable Output
              </h3>
              <Badge variant="accent">{platform}</Badge>
            </div>
            <AiProviderBadge meta={aiMeta} />
          </div>

          <Input
            label="Opening Hook"
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="Generated hook appears here..."
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-ink-700">
                Post Caption / Body
              </label>
              <span
                className={`text-xs font-medium tabular-nums ${
                  overLimit ? "text-red-600" : "text-ink-500"
                }`}
              >
                {caption.length} / {charLimit} chars
              </span>
            </div>
            <Textarea
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Generated platform-native post will appear here..."
            />
          </div>

          <Input
            label="Call to Action"
            value={cta}
            onChange={(e) => setCta(e.target.value)}
          />

          <TagInput
            label="Hashtags"
            values={hashtags}
            onChange={setHashtags}
          />

          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              disabled={!caption.trim() || overLimit}
              onClick={() => void handleSaveDraft()}
              isLoading={saving}
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
          </div>
        </Card>

        {caption ? (
          <Card className="space-y-3 bg-ivory">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                {platform} Live Preview
              </span>
              <Badge variant="default">
                {selectedBrand?.brandName || "Brand"}
              </Badge>
            </div>
            <div className="rounded-xl border border-hairline bg-white p-4">
              <div className="mb-2 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-peach text-xs font-semibold text-terracotta-600">
                  {(selectedBrand?.brandName || "M").slice(0, 1)}
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink-900">
                    {selectedBrand?.brandName || "MARKFLOW Workspace"}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    {platform} • {contentType}
                  </p>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-900">
                {caption}
              </p>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
};
