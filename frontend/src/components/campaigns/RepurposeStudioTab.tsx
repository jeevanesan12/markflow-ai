import React, { useState } from "react";
import { RefreshCw, Repeat, Save } from "lucide-react";
import { repurposeContentRequest } from "../../services/ai.service";
import { createContentRequest } from "../../services/content.service";
import {
  AiExecutionMeta,
  BrandProfile,
  Campaign,
  ContentItem,
  RepurposeTarget
} from "../../types";
import { extractApiErrorMessage } from "../../utils/formatters";
import { Alert } from "../common/Alert";
import { Button } from "../common/Button";
import { Card } from "../common/Card";
import { Input } from "../common/Input";
import { TagInput } from "../common/TagInput";
import { Textarea } from "../common/Textarea";
import { AiProviderBadge } from "./AiProviderBadge";

interface RepurposeStudioTabProps {
  brands: BrandProfile[];
  campaigns: Campaign[];
  savedBlogs: ContentItem[];
  onContentSaved: () => Promise<void>;
}

export const RepurposeStudioTab: React.FC<RepurposeStudioTabProps> = ({
  brands,
  campaigns,
  savedBlogs,
  onContentSaved
}) => {
  const [brandProfileId, setBrandProfileId] = useState(brands[0]?._id || "");
  const [campaignId, setCampaignId] = useState(campaigns[0]?._id || "");
  const [sourceType, setSourceType] = useState<"brief" | "blog">("brief");
  const [selectedBlogId, setSelectedBlogId] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceContent, setSourceContent] = useState("");

  const [linkedinPost, setLinkedinPost] = useState("");
  const [instagramCaption, setInstagramCaption] = useState("");
  const [facebookPost, setFacebookPost] = useState("");
  const [promotionalCopy, setPromotionalCopy] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [ctaVariations, setCtaVariations] = useState<string[]>([]);
  const [aiMeta, setAiMeta] = useState<AiExecutionMeta | null>(null);

  const [loading, setLoading] = useState(false);
  const [regenTarget, setRegenTarget] = useState<RepurposeTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSelectBlog = (blogId: string) => {
    setSelectedBlogId(blogId);
    const found = savedBlogs.find((b) => b._id === blogId);
    if (found) {
      setSourceTitle(found.seoTitle || found.title || "");
      setSourceContent(
        [found.introduction, found.body, found.conclusion]
          .filter(Boolean)
          .join("\n\n")
      );
    }
  };

  const handleRepurpose = async (target: RepurposeTarget = "all") => {
    setError(null);
    setSuccess(null);
    if (target === "all") {
      setLoading(true);
    } else {
      setRegenTarget(target);
    }

    try {
      const data = await repurposeContentRequest({
        brandProfileId,
        campaignId: campaignId || undefined,
        sourceType,
        sourceTitle: sourceTitle.trim() || undefined,
        sourceContent: sourceContent.trim(),
        regenerateTarget: target
      });

      if (target === "all" || target === "linkedin") {
        setLinkedinPost(data.repurposed.linkedinPost);
      }
      if (target === "all" || target === "instagram") {
        setInstagramCaption(data.repurposed.instagramCaption);
      }
      if (target === "all" || target === "facebook") {
        setFacebookPost(data.repurposed.facebookPost);
      }
      if (target === "all" || target === "promotional") {
        setPromotionalCopy(data.repurposed.promotionalCopy);
      }
      if (target === "all" || target === "hashtags") {
        setHashtags(data.repurposed.hashtags);
      }
      if (target === "all" || target === "ctas") {
        setCtaVariations(data.repurposed.ctaVariations);
      }
      setAiMeta(data.ai);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to repurpose content"));
    } finally {
      setLoading(false);
      setRegenTarget(null);
    }
  };

  const handleSaveAll = async () => {
    if (!linkedinPost && !instagramCaption && !facebookPost && !promotionalCopy) {
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const baseTitle = sourceTitle.trim() || "Repurposed Asset";
      const ops: Promise<unknown>[] = [];

      if (linkedinPost.trim()) {
        ops.push(
          createContentRequest({
            brandProfileId,
            campaignId: campaignId || undefined,
            platform: "LINKEDIN",
            contentType: "REPURPOSED",
            title: `${baseTitle} (LinkedIn)`,
            body: linkedinPost,
            hashtags,
            cta: ctaVariations[0] || "",
            aiProvider: aiMeta?.provider || "manual",
            aiModel: aiMeta?.model || "",
            status: "DRAFT"
          })
        );
      }
      if (instagramCaption.trim()) {
        ops.push(
          createContentRequest({
            brandProfileId,
            campaignId: campaignId || undefined,
            platform: "INSTAGRAM",
            contentType: "REPURPOSED",
            title: `${baseTitle} (Instagram)`,
            body: instagramCaption,
            hashtags,
            cta: ctaVariations[1] || ctaVariations[0] || "",
            aiProvider: aiMeta?.provider || "manual",
            aiModel: aiMeta?.model || "",
            status: "DRAFT"
          })
        );
      }
      if (facebookPost.trim()) {
        ops.push(
          createContentRequest({
            brandProfileId,
            campaignId: campaignId || undefined,
            platform: "FACEBOOK",
            contentType: "REPURPOSED",
            title: `${baseTitle} (Facebook)`,
            body: facebookPost,
            hashtags,
            cta: ctaVariations[2] || ctaVariations[0] || "",
            aiProvider: aiMeta?.provider || "manual",
            aiModel: aiMeta?.model || "",
            status: "DRAFT"
          })
        );
      }
      if (promotionalCopy.trim()) {
        ops.push(
          createContentRequest({
            brandProfileId,
            campaignId: campaignId || undefined,
            platform: "PROMO",
            contentType: "PROMO_COPY",
            title: `${baseTitle} (Promo Copy)`,
            body: promotionalCopy,
            hashtags,
            cta: ctaVariations[0] || "",
            aiProvider: aiMeta?.provider || "manual",
            aiModel: aiMeta?.model || "",
            status: "DRAFT"
          })
        );
      }

      await Promise.all(ops);
      setSuccess(`Saved ${ops.length} repurposed assets under the selected campaign.`);
      await onContentSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save repurposed assets"));
    } finally {
      setSaving(false);
    }
  };

  const hasOutputs = Boolean(
    linkedinPost || instagramCaption || facebookPost || promotionalCopy
  );

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-medium text-ink-900">
              Campaign DNA Repurposing Engine
            </h3>
            <p className="text-xs text-ink-500">
              Turn one campaign brief or saved blog article into distinct
              LinkedIn, Instagram, Facebook, and promotional assets.
            </p>
          </div>
          <AiProviderBadge meta={aiMeta} />
        </div>

        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRepurpose("all");
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-3">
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
                Save Under Campaign
              </label>
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
              >
                <option value="">Standalone Assets</option>
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-ink-700">
                Source Input Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["brief", "blog"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSourceType(t)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                      sourceType === t
                        ? "border-terracotta-200 bg-peach text-terracotta-600"
                        : "border-hairline bg-ivory text-ink-600 hover:bg-sand"
                    }`}
                  >
                    {t === "brief" ? "Campaign Brief" : "Blog Article"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {sourceType === "blog" && savedBlogs.length > 0 ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-700">
                Load Existing Saved Blog (Optional)
              </label>
              <select
                value={selectedBlogId}
                onChange={(e) => handleSelectBlog(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
              >
                <option value="">Paste custom blog or select saved...</option>
                {savedBlogs.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.seoTitle || b.title || "Untitled Blog"}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <Input
            label="Source Title (Optional)"
            placeholder="e.g. Q2 Cloud Telemetry Launch Announcement"
            value={sourceTitle}
            onChange={(e) => setSourceTitle(e.target.value)}
          />

          <Textarea
            label="Source Brief or Blog Content *"
            rows={5}
            placeholder="Paste your campaign brief or full blog article here..."
            value={sourceContent}
            onChange={(e) => setSourceContent(e.target.value)}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" variant="accent" isLoading={loading}>
              <Repeat className="h-4 w-4" />
              Repurpose Across All Channels
            </Button>
            {hasOutputs ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleSaveAll()}
                isLoading={saving}
              >
                <Save className="h-4 w-4" />
                Save All Outputs Under Campaign
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {hasOutputs ? (
        <div className="grid gap-6 md:grid-cols-2">
          <RepurposeCard
            title="1. LinkedIn Post"
            value={linkedinPost}
            onChange={setLinkedinPost}
            onRegenerate={() => void handleRepurpose("linkedin")}
            loading={regenTarget === "linkedin"}
          />
          <RepurposeCard
            title="2. Instagram Caption"
            value={instagramCaption}
            onChange={setInstagramCaption}
            onRegenerate={() => void handleRepurpose("instagram")}
            loading={regenTarget === "instagram"}
          />
          <RepurposeCard
            title="3. Facebook Post"
            value={facebookPost}
            onChange={setFacebookPost}
            onRegenerate={() => void handleRepurpose("facebook")}
            loading={regenTarget === "facebook"}
          />
          <RepurposeCard
            title="4. Short Promotional Copy"
            value={promotionalCopy}
            onChange={setPromotionalCopy}
            onRegenerate={() => void handleRepurpose("promotional")}
            loading={regenTarget === "promotional"}
          />

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-ink-900">
                5. Hashtag Suggestions
              </h4>
              <button
                type="button"
                onClick={() => void handleRepurpose("hashtags")}
                disabled={regenTarget === "hashtags"}
                className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-500 hover:text-terracotta-600"
              >
                <RefreshCw
                  className={`h-3 w-3 ${
                    regenTarget === "hashtags" ? "animate-spin" : ""
                  }`}
                />
                Regenerate
              </button>
            </div>
            <TagInput
              label="Editable Hashtags"
              values={hashtags}
              onChange={setHashtags}
            />
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-ink-900">
                6. CTA Variations
              </h4>
              <button
                type="button"
                onClick={() => void handleRepurpose("ctas")}
                disabled={regenTarget === "ctas"}
                className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-500 hover:text-terracotta-600"
              >
                <RefreshCw
                  className={`h-3 w-3 ${
                    regenTarget === "ctas" ? "animate-spin" : ""
                  }`}
                />
                Regenerate
              </button>
            </div>
            <TagInput
              label="Editable CTA Options"
              values={ctaVariations}
              onChange={setCtaVariations}
            />
          </Card>
        </div>
      ) : null}
    </div>
  );
};

const RepurposeCard: React.FC<{
  title: string;
  value: string;
  onChange: (val: string) => void;
  onRegenerate: () => void;
  loading: boolean;
}> = ({ title, value, onChange, onRegenerate, loading }) => (
  <Card className="space-y-3">
    <div className="flex items-center justify-between">
      <h4 className="text-sm font-semibold text-ink-900">{title}</h4>
      <button
        type="button"
        onClick={onRegenerate}
        disabled={loading}
        className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-500 hover:text-terracotta-600"
      >
        <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
        Regenerate
      </button>
    </div>
    <Textarea
      rows={6}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </Card>
);
