import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Dna,
  FileText,
  FolderOpen,
  Megaphone,
  Repeat,
  Share2,
  Sparkles
} from "lucide-react";
import { BlogWriterTab } from "../../components/campaigns/BlogWriterTab";
import { CampaignStudioTab } from "../../components/campaigns/CampaignStudioTab";
import { IntelligenceStudioTab } from "../../components/campaigns/IntelligenceStudioTab";
import { RepurposeStudioTab } from "../../components/campaigns/RepurposeStudioTab";
import { SavedContentTab } from "../../components/campaigns/SavedContentTab";
import { SocialStudioTab } from "../../components/campaigns/SocialStudioTab";
import { Alert } from "../../components/common/Alert";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import { listBrandsRequest } from "../../services/brand.service";
import { listCampaignsRequest } from "../../services/campaign.service";
import { listContentRequest } from "../../services/content.service";
import { BrandProfile, Campaign, ContentItem } from "../../types";
import { extractApiErrorMessage } from "../../utils/formatters";

type StudioTab =
  | "campaign"
  | "social"
  | "blog"
  | "repurpose"
  | "intelligence"
  | "saved";

const STUDIO_TABS: Array<{
  id: StudioTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "campaign", label: "Campaign Generator", icon: Megaphone },
  { id: "social", label: "Social Studio", icon: Share2 },
  { id: "blog", label: "Blog Writer", icon: FileText },
  { id: "repurpose", label: "DNA Repurposing", icon: Repeat },
  { id: "intelligence", label: "Intelligence", icon: Sparkles },
  { id: "saved", label: "Saved Drafts", icon: FolderOpen }
];

export const CampaignsPage: React.FC = () => {
  const { user } = useAuth();
  const canDelete =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const [activeTab, setActiveTab] = useState<StudioTab>("campaign");
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStudioData = useCallback(async () => {
    setError(null);
    try {
      const [brandList, campaignList, contentList] = await Promise.all([
        listBrandsRequest(),
        listCampaignsRequest(),
        listContentRequest()
      ]);
      setBrands(brandList);
      setCampaigns(campaignList);
      setContents(contentList);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load AI Studio data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudioData();
  }, [loadStudioData]);

  const savedBlogs = contents.filter((c) => c.platform === "BLOG");

  return (
    <AppLayout title="Campaigns & AI Studio">
      <div className="space-y-6">
        {error ? <Alert type="error" message={error} /> : null}

        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-500">
            Loading workspace Brand DNA, campaigns, and drafts...
          </Card>
        ) : brands.length === 0 ? (
          <EmptyState
            icon={Dna}
            phaseBadge="Brand DNA Required"
            title="Create a Brand DNA Profile First"
            description="All AI Campaign, Social, Blog, Repurposing, and Localization tools pull tone, target audience, and hashtag rules directly from your workspace Brand DNA."
            action={
              <Link to="/brand-dna">
                <Button variant="accent">
                  <Dna className="h-4 w-4" />
                  Configure Brand DNA
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-2 rounded-2xl border border-hairline bg-white p-2 shadow-[0_2px_12px_rgba(24,24,27,0.03)]">
              {STUDIO_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-terracotta-200 bg-peach text-terracotta-600"
                        : "border-transparent text-ink-600 hover:bg-ivory hover:text-ink-900"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? "text-terracotta-500" : "text-ink-500"
                      }`}
                    />
                    {tab.label}
                    {tab.id === "saved" ? (
                      <span className="rounded-full bg-ivory px-1.5 py-0.5 text-[10px] text-ink-600">
                        {contents.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {activeTab === "campaign" ? (
              <CampaignStudioTab
                brands={brands}
                campaigns={campaigns}
                canDelete={canDelete}
                onCampaignsChanged={loadStudioData}
              />
            ) : null}

            {activeTab === "social" ? (
              <SocialStudioTab
                brands={brands}
                campaigns={campaigns}
                onContentSaved={loadStudioData}
              />
            ) : null}

            {activeTab === "blog" ? (
              <BlogWriterTab
                brands={brands}
                campaigns={campaigns}
                onContentSaved={loadStudioData}
              />
            ) : null}

            {activeTab === "repurpose" ? (
              <RepurposeStudioTab
                brands={brands}
                campaigns={campaigns}
                savedBlogs={savedBlogs}
                onContentSaved={loadStudioData}
              />
            ) : null}

            {activeTab === "intelligence" ? (
              <IntelligenceStudioTab
                brands={brands}
                onContentSaved={loadStudioData}
              />
            ) : null}

            {activeTab === "saved" ? (
              <SavedContentTab
                items={contents}
                canDelete={canDelete}
                onContentChanged={loadStudioData}
              />
            ) : null}
          </>
        )}
      </div>
    </AppLayout>
  );
};
