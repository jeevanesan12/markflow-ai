import React, { useState } from "react";
import { Sparkles, Save, Trash2 } from "lucide-react";
import { generateAiCampaignRequest } from "../../services/ai.service";
import {
  deleteCampaignRequest,
  updateCampaignRequest
} from "../../services/campaign.service";
import {
  AiExecutionMeta,
  BrandProfile,
  Campaign
} from "../../types";
import {
  extractApiErrorMessage,
  formatShortDate
} from "../../utils/formatters";
import { Alert } from "../common/Alert";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Card } from "../common/Card";
import { Input } from "../common/Input";
import { TagInput } from "../common/TagInput";
import { Textarea } from "../common/Textarea";
import { AiProviderBadge } from "./AiProviderBadge";

const OBJECTIVES = [
  "Brand awareness",
  "Product launch",
  "Lead generation",
  "Website traffic",
  "Engagement",
  "Sales conversion"
];

const PLATFORM_OPTIONS = ["LinkedIn", "Instagram", "Facebook", "Blog"];

interface CampaignStudioTabProps {
  brands: BrandProfile[];
  campaigns: Campaign[];
  canDelete: boolean;
  onCampaignsChanged: () => Promise<void>;
}

export const CampaignStudioTab: React.FC<CampaignStudioTabProps> = ({
  brands,
  campaigns,
  canDelete,
  onCampaignsChanged
}) => {
  const [brandProfileId, setBrandProfileId] = useState(brands[0]?._id || "");
  const [campaignName, setCampaignName] = useState("");
  const [productOrService, setProductOrService] = useState("");
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [targetAudience, setTargetAudience] = useState(
    brands[0]?.targetAudience || ""
  );
  const [description, setDescription] = useState("");
  const [mainMessage, setMainMessage] = useState("");
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>([
    "LinkedIn",
    "Instagram"
  ]);
  const [tone, setTone] = useState(brands[0]?.communicationTone || "");
  const [callToAction, setCallToAction] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);

  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [concept, setConcept] = useState("");
  const [headline, setHeadline] = useState("");
  const [mainMarketingMessage, setMainMarketingMessage] = useState("");
  const [audienceInsights, setAudienceInsights] = useState("");
  const [contentAngles, setContentAngles] = useState<string[]>([]);
  const [ctaSuggestions, setCtaSuggestions] = useState<string[]>([]);
  const [generatedKeywords, setGeneratedKeywords] = useState<string[]>([]);
  const [aiMeta, setAiMeta] = useState<AiExecutionMeta | null>(null);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const togglePlatform = (platform: string) => {
    setPreferredPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
    );
  };

  const handleBrandChange = (id: string) => {
    setBrandProfileId(id);
    const chosen = brands.find((b) => b._id === id);
    if (chosen) {
      if (!targetAudience) setTargetAudience(chosen.targetAudience);
      if (!tone) setTone(chosen.communicationTone);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setGenerating(true);

    try {
      const data = await generateAiCampaignRequest({
        brandProfileId,
        campaignName: campaignName.trim(),
        productOrService: productOrService.trim(),
        objective,
        targetAudience: targetAudience.trim(),
        description: description.trim(),
        mainMessage: mainMessage.trim(),
        preferredPlatforms,
        tone: tone.trim(),
        callToAction: callToAction.trim(),
        keywords,
        saveCampaign: true
      });

      setConcept(data.generated.concept);
      setHeadline(data.generated.headline);
      setMainMarketingMessage(data.generated.mainMarketingMessage);
      setAudienceInsights(data.generated.audienceInsights);
      setContentAngles(data.generated.contentAngles);
      setCtaSuggestions(data.generated.ctaSuggestions);
      setGeneratedKeywords(data.generated.keywords);
      setAiMeta(data.ai);
      setActiveCampaignId(data.campaign?._id || null);
      setSuccess("Campaign strategy generated and saved to MongoDB as a draft.");
      await onCampaignsChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to generate campaign"));
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!activeCampaignId) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await updateCampaignRequest(activeCampaignId, {
        title: campaignName.trim(),
        objective,
        productOrService: productOrService.trim(),
        targetAudience: targetAudience.trim(),
        description: description.trim(),
        mainMessage: mainMessage.trim(),
        preferredPlatforms,
        tone: tone.trim(),
        callToAction: callToAction.trim(),
        keywords,
        concept,
        headline,
        mainMarketingMessage,
        audienceInsights,
        contentAngles,
        ctaSuggestions,
        generatedKeywords
      });
      setSuccess("Campaign edits saved to MongoDB.");
      await onCampaignsChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save campaign updates"));
    } finally {
      setSaving(false);
    }
  };

  const handleLoadCampaign = (item: Campaign) => {
    const resolvedBrandId =
      typeof item.brandProfileId === "string"
        ? item.brandProfileId
        : item.brandProfileId._id;

    setActiveCampaignId(item._id);
    setBrandProfileId(resolvedBrandId);
    setCampaignName(item.title);
    setObjective(item.objective);
    setProductOrService(item.productOrService || "");
    setTargetAudience(item.targetAudience || "");
    setDescription(item.description || "");
    setMainMessage(item.mainMessage || "");
    setPreferredPlatforms(item.preferredPlatforms || []);
    setTone(item.tone || "");
    setCallToAction(item.callToAction || "");
    setKeywords(item.keywords || []);
    setConcept(item.concept || "");
    setHeadline(item.headline || "");
    setMainMarketingMessage(item.mainMarketingMessage || "");
    setAudienceInsights(item.audienceInsights || "");
    setContentAngles(item.contentAngles || []);
    setCtaSuggestions(item.ctaSuggestions || []);
    setGeneratedKeywords(item.generatedKeywords || []);
    setAiMeta(
      item.aiProvider && item.aiProvider !== "manual"
        ? {
            provider: item.aiProvider,
            isFallback: item.aiProvider === "fallback",
            model: item.aiModel || "saved"
          }
        : null
    );
    setError(null);
    setSuccess(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this campaign from MongoDB?")) return;
    setError(null);
    try {
      await deleteCampaignRequest(id);
      if (activeCampaignId === id) {
        setActiveCampaignId(null);
      }
      await onCampaignsChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to delete campaign"));
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="space-y-5 lg:col-span-6">
        <div>
          <h3 className="font-serif text-lg font-medium text-ink-900">
            Campaign Brief & Brand DNA
          </h3>
          <p className="text-xs text-ink-500">
            Provide your campaign goals and select a workspace Brand DNA profile.
          </p>
        </div>

        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-700">
                Brand DNA Profile *
              </label>
              <select
                value={brandProfileId}
                onChange={(e) => handleBrandChange(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
                required
              >
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.brandName} ({b.industry})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-700">
                Campaign Objective *
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
              >
                {OBJECTIVES.map((obj) => (
                  <option key={obj} value={obj}>
                    {obj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Campaign Name *"
              placeholder="e.g. Q2 Cloud Reliability Launch"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              required
            />
            <Input
              label="Product or Service *"
              placeholder="e.g. Real-time Telemetry Pipeline"
              value={productOrService}
              onChange={(e) => setProductOrService(e.target.value)}
              required
            />
          </div>

          <Input
            label="Target Audience *"
            placeholder="e.g. VPs of Engineering and DevOps Leads"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            required
          />

          <Textarea
            label="Campaign Description *"
            rows={3}
            placeholder="Describe the offer, key pain point, and desired campaign outcome..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <Input
            label="Main Marketing Message"
            placeholder="Core takeaway you want the audience to remember"
            value={mainMessage}
            onChange={(e) => setMainMessage(e.target.value)}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ink-700">
              Preferred Platforms
            </span>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((platform) => {
                const selected = preferredPlatforms.includes(platform);
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => togglePlatform(platform)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-terracotta-200 bg-peach text-terracotta-600"
                        : "border-hairline bg-ivory text-ink-600 hover:bg-sand"
                    }`}
                  >
                    {platform}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Tone *"
              placeholder="e.g. Authoritative, concise"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              required
            />
            <Input
              label="Call to Action *"
              placeholder="e.g. Start a free 14-day telemetry audit"
              value={callToAction}
              onChange={(e) => setCallToAction(e.target.value)}
              required
            />
          </div>

          <TagInput
            label="Seed Keywords"
            values={keywords}
            onChange={setKeywords}
            placeholder="Add keyword and press Enter"
          />

          <Button
            type="submit"
            variant="accent"
            className="w-full"
            isLoading={generating}
          >
            <Sparkles className="h-4 w-4" />
            Generate Campaign Strategy
          </Button>
        </form>
      </Card>

      <div className="space-y-6 lg:col-span-6">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h3 className="font-serif text-lg font-medium text-ink-900">
                Generated Campaign Strategy
              </h3>
              <p className="text-xs text-ink-500">
                Edit any generated field and save updates directly to MongoDB.
              </p>
            </div>
            <AiProviderBadge meta={aiMeta} />
          </div>

          {headline || concept ? (
            <div className="space-y-4">
              <Input
                label="Campaign Headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
              <Textarea
                label="Campaign Concept"
                rows={3}
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
              />
              <Textarea
                label="Main Marketing Message"
                rows={2}
                value={mainMarketingMessage}
                onChange={(e) => setMainMarketingMessage(e.target.value)}
              />
              <Textarea
                label="Target Audience Insights"
                rows={2}
                value={audienceInsights}
                onChange={(e) => setAudienceInsights(e.target.value)}
              />
              <TagInput
                label="Content Angles"
                values={contentAngles}
                onChange={setContentAngles}
              />
              <TagInput
                label="Suggested CTAs"
                values={ctaSuggestions}
                onChange={setCtaSuggestions}
              />
              <TagInput
                label="Campaign Keywords"
                values={generatedKeywords}
                onChange={setGeneratedKeywords}
              />

              {activeCampaignId ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => void handleSaveEdits()}
                  isLoading={saving}
                >
                  <Save className="h-4 w-4" />
                  Save Campaign Changes
                </Button>
              ) : null}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-ink-500">
              Complete the brief on the left or select a saved campaign below to
              view and edit strategy outputs.
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-ink-900">
              Saved Workspace Campaigns ({campaigns.length})
            </h4>
          </div>
          {campaigns.length === 0 ? (
            <p className="text-xs text-ink-500">
              No campaigns saved yet in this workspace.
            </p>
          ) : (
            <div className="divide-y divide-hairline">
              {campaigns.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadCampaign(item)}
                    className="min-w-0 flex-1 text-left hover:text-terracotta-500"
                  >
                    <p className="truncate text-sm font-medium text-ink-900">
                      {item.title}
                    </p>
                    <p className="text-xs text-ink-500">
                      {item.objective} • {formatShortDate(item.updatedAt)}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{item.status}</Badge>
                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(item._id)}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete campaign"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
