import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Send
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Textarea } from "../../components/common/Textarea";
import { StatCard } from "../../components/dashboard/StatCard";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import {
  generateWeeklyReportRequest,
  getAiUsageRequest,
  getAnalyticsOverviewRequest,
  getCampaignIntelligenceRequest,
  listWeeklyReportsRequest,
  suggestCommentReplyRequest,
  syncExternalAnalyticsRequest
} from "../../services/analytics.service";
import { listBrandsRequest } from "../../services/brand.service";
import {
  AiUsageSummaryData,
  AnalyticsOverviewData,
  BrandProfile,
  CampaignIntelligenceData,
  WeeklyReportItem
} from "../../types";
import {
  extractApiErrorMessage,
  formatShortDate
} from "../../utils/formatters";

type AnalyticsTab =
  | "overview"
  | "intelligence"
  | "ai-usage"
  | "reports"
  | "reply-assistant";

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const canGenerateReports =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [overview, setOverview] = useState<AnalyticsOverviewData | null>(null);
  const [intelligence, setIntelligence] =
    useState<CampaignIntelligenceData | null>(null);
  const [aiUsage, setAiUsage] = useState<AiUsageSummaryData | null>(null);
  const [reports, setReports] = useState<WeeklyReportItem[]>([]);
  const [selectedReport, setSelectedReport] =
    useState<WeeklyReportItem | null>(null);
  const [brands, setBrands] = useState<BrandProfile[]>([]);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [usagePage, setUsagePage] = useState(1);

  // Weekly report inputs
  const [reportStart, setReportStart] = useState(() =>
    new Date(Date.now() - 7 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [reportEnd, setReportEnd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Manual Comment Reply Assistant
  const [replyBrandId, setReplyBrandId] = useState("");
  const [replyPlatform, setReplyPlatform] = useState<
    "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "WORDPRESS"
  >("LINKEDIN");
  const [commentText, setCommentText] = useState("");
  const [postContext, setPostContext] = useState("");
  const [suggestedReply, setSuggestedReply] = useState("");
  const [replyConfirmed, setReplyConfirmed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setError(null);
    try {
      const [ov, intel, usage, repList, brandList] = await Promise.all([
        getAnalyticsOverviewRequest({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          campaignId: campaignFilter || undefined,
          platform: platformFilter || undefined,
          status: statusFilter || undefined
        }),
        getCampaignIntelligenceRequest(),
        getAiUsageRequest({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page: usagePage,
          limit: 15
        }),
        listWeeklyReportsRequest(),
        listBrandsRequest()
      ]);
      setOverview(ov);
      setIntelligence(intel);
      setAiUsage(usage);
      setReports(repList);
      setSelectedReport((prev) => prev || repList[0] || null);
      setBrands(brandList);
      if (brandList.length > 0 && !replyBrandId) {
        setReplyBrandId(brandList[0]._id);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load analytics data"));
    } finally {
      setLoading(false);
    }
  }, [
    startDate,
    endDate,
    campaignFilter,
    platformFilter,
    statusFilter,
    usagePage,
    replyBrandId
  ]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleSyncExternal = async () => {
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await syncExternalAnalyticsRequest();
      setSuccess(
        res.results.map((r) => `${r.provider}: ${r.message}`).join(" | ")
      );
      await loadAnalytics();
    } catch (err) {
      setError(extractApiErrorMessage(err, "External metrics sync failed"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await generateWeeklyReportRequest({
        periodStart: reportStart,
        periodEnd: reportEnd
      });
      setSelectedReport(res.report);
      setSuccess(
        `Weekly report generated via ${res.ai.isFallback ? "Fallback Mode" : "Groq AI"}.`
      );
      await loadAnalytics();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to generate weekly report"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadReport = (report: WeeklyReportItem) => {
    const markdown = [
      `# MARKFLOW AI — Weekly Marketing Performance Report`,
      `Period: ${formatShortDate(report.periodStart)} to ${formatShortDate(report.periodEnd)}`,
      `Generated: ${formatShortDate(report.createdAt)} (${report.aiProvider} / ${report.aiModel})`,
      ``,
      `## Executive Summary`,
      report.summaryNarrative,
      ``,
      `## Successful Activities`,
      ...report.successfulActivities.map((a) => `- ${a}`),
      ``,
      `## Areas Requiring Improvement`,
      ...report.areasForImprovement.map((a) => `- ${a}`),
      ``,
      `## Suggested Next Actions`,
      ...report.suggestedNextActions.map((a) => `- ${a}`),
      ``,
      `## Verified Metrics Snapshot`,
      "```json",
      JSON.stringify(report.metricsSnapshot, null, 2),
      "```"
    ].join("\n");

    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `markflow-weekly-report-${report.periodEnd.slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    setReplyConfirmed(false);
    try {
      const res = await suggestCommentReplyRequest({
        brandProfileId: replyBrandId,
        platform: replyPlatform,
        commentText: commentText.trim(),
        postContext: postContext.trim() || undefined
      });
      setSuggestedReply(res.suggestion.suggestedReply);
    } catch (err) {
      setError(
        extractApiErrorMessage(err, "Failed to generate reply suggestion")
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AppLayout title="Analytics">
      <div className="space-y-6">
        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        {/* Sub-navigation matching existing tab style */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-hairline bg-white p-2 shadow-[0_2px_12px_rgba(24,24,27,0.03)]">
          {(
            [
              { id: "overview", label: "Overview & Platforms", icon: BarChart3 },
              { id: "intelligence", label: "Campaign Intelligence", icon: Brain },
              { id: "ai-usage", label: "AI Usage & Cost", icon: Cpu },
              { id: "reports", label: "Weekly Reports", icon: FileSpreadsheet },
              {
                id: "reply-assistant",
                label: "Reply Assistant",
                icon: MessageSquare
              }
            ] as const
          ).map((tab) => {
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
              </button>
            );
          })}
        </div>

        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-500">
            Calculating workspace analytics from MongoDB records...
          </Card>
        ) : activeTab === "overview" && overview ? (
          <div className="space-y-6">
            {/* Filters */}
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-base font-medium text-ink-900">
                  Real Database Filters
                </h2>
                {canGenerateReports ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={actionLoading}
                    onClick={() => void handleSyncExternal()}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-terracotta-500" />
                    Sync External Metrics
                  </Button>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Input
                  label="Start Date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <Input
                  label="End Date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-700">
                    Campaign
                  </label>
                  <select
                    value={campaignFilter}
                    onChange={(e) => setCampaignFilter(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                  >
                    <option value="">All Campaigns</option>
                    {overview.campaigns.map((c) => (
                      <option key={c.campaignId} value={c.campaignId}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-700">
                    Platform
                  </label>
                  <select
                    value={platformFilter}
                    onChange={(e) => setPlatformFilter(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                  >
                    <option value="">All Platforms</option>
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="INSTAGRAM">Instagram</option>
                    <option value="FACEBOOK">Facebook</option>
                    <option value="BLOG">Blog / WordPress</option>
                    <option value="PROMO">Promo</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-700">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                  >
                    <option value="">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
              </div>
            </Card>

            {/* Real Overview KPIs */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Campaigns"
                value={overview.overview.totalCampaigns}
                icon={Megaphone}
                helperText="MongoDB workspace campaigns"
              />
              <StatCard
                label="Content Generated"
                value={overview.overview.totalContentGenerated}
                icon={Activity}
                helperText={`${overview.overview.totalPendingApprovals} pending approval`}
              />
              <StatCard
                label="Published Posts"
                value={overview.overview.totalPublishedPosts}
                icon={CheckCircle2}
                helperText={`${overview.overview.totalScheduledPosts} scheduled • ${overview.overview.totalFailedPosts} failed`}
              />
              <StatCard
                label="Publish Success Rate"
                value={
                  overview.overview.publishingSuccessRate === null
                    ? "N/A"
                    : `${overview.overview.publishingSuccessRate}%`
                }
                icon={Send}
                helperText={`${overview.overview.totalConnectedPlatforms} connected platform(s) • ${overview.overview.totalAiGenerations} AI calls`}
              />
            </section>

            {/* Platform Activity Chart */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-lg font-medium text-ink-900">
                    Platform Content & Publishing Breakdown
                  </h3>
                  <p className="text-xs text-ink-500">
                    Calculated directly from MongoDB workspace records
                  </p>
                </div>
                <Badge variant="accent">Internal Metrics</Badge>
              </div>
              {overview.platformBreakdown.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-500">
                  No content records match the selected filters yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.platformBreakdown}>
                      <CartesianGrid
                        stroke="#EAE6E1"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="platform"
                        tick={{ fill: "#78716C", fontSize: 12 }}
                        axisLine={{ stroke: "#EAE6E1" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#78716C", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #EAE6E1",
                          borderRadius: "12px",
                          fontSize: "12px"
                        }}
                      />
                      <Bar
                        dataKey="total"
                        name="Total"
                        fill="#18181B"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                      />
                      <Bar
                        dataKey="published"
                        name="Published"
                        fill="#D15B28"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            {/* LinkedIn & WordPress Platform Cards */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-terracotta-500" />
                    <h3 className="font-serif text-base font-medium text-ink-900">
                      LinkedIn Platform Analytics
                    </h3>
                  </div>
                  <Badge
                    variant={
                      overview.platforms.linkedin.connected
                        ? "success"
                        : "default"
                    }
                  >
                    {overview.platforms.linkedin.connected
                      ? "CONNECTED"
                      : "DISCONNECTED"}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.linkedin.publishedPostsCount}
                    </p>
                    <p className="text-ink-500">Published</p>
                  </div>
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.linkedin.impressions ?? "Unavailable"}
                    </p>
                    <p className="text-ink-500">Impressions</p>
                  </div>
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.linkedin.likes ?? "Unavailable"}
                    </p>
                    <p className="text-ink-500">Reactions</p>
                  </div>
                </div>

                {overview.platforms.linkedin.limitationNote ? (
                  <p className="text-xs text-ink-500">
                    {overview.platforms.linkedin.limitationNote}
                  </p>
                ) : null}

                {overview.platforms.linkedin.publishedPosts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between border-t border-hairline pt-2 text-xs"
                  >
                    <span className="font-mono text-ink-700">
                      {p.externalPostId}
                    </span>
                    {p.externalPostUrl ? (
                      <a
                        href={p.externalPostUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-terracotta-500 hover:underline"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                ))}
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-medium text-ink-900">
                    WordPress Publishing Analytics
                  </h3>
                  <Badge
                    variant={
                      overview.platforms.wordpress.connected
                        ? "success"
                        : "default"
                    }
                  >
                    {overview.platforms.wordpress.connected
                      ? "CONNECTED"
                      : "DISCONNECTED"}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.wordpress.publishedArticlesCount}
                    </p>
                    <p className="text-ink-500">Published</p>
                  </div>
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.wordpress.draftArticlesCount}
                    </p>
                    <p className="text-ink-500">Blog Drafts</p>
                  </div>
                  <div className="rounded-xl border border-hairline bg-ivory p-2.5">
                    <p className="font-serif text-lg text-ink-900">
                      {overview.platforms.wordpress.failedArticlesCount}
                    </p>
                    <p className="text-ink-500">Failed</p>
                  </div>
                </div>

                <p className="text-xs text-ink-500">
                  {overview.platforms.wordpress.limitationNote}
                </p>

                {overview.platforms.wordpress.publishedArticles.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between border-t border-hairline pt-2 text-xs"
                  >
                    <span className="truncate font-medium text-ink-900">
                      {a.title}
                    </span>
                    {a.externalPostUrl ? (
                      <a
                        href={a.externalPostUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-terracotta-500 hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                ))}
              </Card>
            </div>

            {/* Campaign Analytics Table */}
            <Card className="space-y-3">
              <h3 className="font-serif text-base font-medium text-ink-900">
                Campaign Performance Table
              </h3>
              {overview.campaigns.length === 0 ? (
                <p className="text-xs text-ink-500">
                  No campaigns found in this workspace.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-hairline text-ink-500">
                        <th className="py-2 pr-4 font-semibold">Campaign</th>
                        <th className="py-2 pr-4 font-semibold">Status</th>
                        <th className="py-2 pr-4 font-semibold">Generated</th>
                        <th className="py-2 pr-4 font-semibold">Approved</th>
                        <th className="py-2 pr-4 font-semibold">Published</th>
                        <th className="py-2 pr-4 font-semibold">Failed</th>
                        <th className="py-2 font-semibold">External Metrics</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline text-ink-700">
                      {overview.campaigns.map((c) => (
                        <tr key={c.campaignId}>
                          <td className="py-2.5 pr-4 font-semibold text-ink-900">
                            {c.title}
                          </td>
                          <td className="py-2.5 pr-4">{c.status}</td>
                          <td className="py-2.5 pr-4">{c.generatedPosts}</td>
                          <td className="py-2.5 pr-4">{c.approvedPosts}</td>
                          <td className="py-2.5 pr-4">{c.publishedPosts}</td>
                          <td className="py-2.5 pr-4">{c.failedPosts}</td>
                          <td className="py-2.5">
                            {c.externalMetricsAvailable
                              ? `${c.impressions ?? 0} impr`
                              : "Unavailable"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        ) : activeTab === "intelligence" && intelligence ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <p className="text-xs font-medium text-ink-500">
                  Avg Approval Turnaround
                </p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {intelligence.averageApprovalTurnaroundHours === null
                    ? "N/A"
                    : `${intelligence.averageApprovalTurnaroundHours} hrs`}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-ink-500">
                  Active Publishing Days (30d)
                </p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {intelligence.publishingConsistencyDaysLast30} days
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-ink-500">
                  7-Day Failure Trend
                </p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {intelligence.publishingFailureTrend.direction}
                </p>
                <p className="text-xs text-ink-500">
                  {intelligence.publishingFailureTrend.recent7DaysFailures}{" "}
                  recent vs{" "}
                  {intelligence.publishingFailureTrend.previous7DaysFailures}{" "}
                  prior
                </p>
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="space-y-3">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Top Campaigns (Published Output)
                </h3>
                {intelligence.bestPerformingCampaigns.length === 0 ? (
                  <p className="text-xs text-ink-500">No campaigns yet.</p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {intelligence.bestPerformingCampaigns.map((c) => (
                      <div
                        key={c.campaignId}
                        className="flex items-center justify-between py-2.5"
                      >
                        <span className="font-semibold text-ink-900">
                          {c.title}
                        </span>
                        <span className="text-ink-600">
                          {c.publishedCount} published / {c.totalAssets} assets
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Campaigns With Unscheduled Assets
                </h3>
                {intelligence.incompleteCampaignSchedules.length === 0 ? (
                  <p className="text-xs text-ink-500">
                    All campaign assets are scheduled or published.
                  </p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {intelligence.incompleteCampaignSchedules.map((c) => (
                      <div
                        key={c.campaignId}
                        className="flex items-center justify-between py-2.5"
                      >
                        <span className="font-semibold text-ink-900">
                          {c.title}
                        </span>
                        <Badge variant="warning">
                          {c.unscheduledAssets} pending schedule
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        ) : activeTab === "ai-usage" && aiUsage ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="text-xs text-ink-500">Total AI Requests</p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {aiUsage.summary.totalRequests}
                </p>
                <p className="text-xs text-ink-500">
                  {aiUsage.summary.groqRequests} Groq •{" "}
                  {aiUsage.summary.fallbackRequests} Fallback
                </p>
              </Card>
              <Card>
                <p className="text-xs text-ink-500">Success / Failed</p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {aiUsage.summary.successfulRequests} /{" "}
                  {aiUsage.summary.failedRequests}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-ink-500">Measured Tokens</p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {aiUsage.summary.totalTokens ?? "Unavailable"}
                </p>
                <p className="text-xs text-ink-500">
                  Reported by Groq API when active
                </p>
              </Card>
              <Card>
                <p className="text-xs text-ink-500">Estimated Cost</p>
                <p className="mt-1 font-serif text-2xl text-ink-900">
                  {aiUsage.summary.estimatedCostUsd !== null
                    ? `$${aiUsage.summary.estimatedCostUsd}`
                    : "Not configured"}
                </p>
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="space-y-3">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Usage by Feature
                </h3>
                {aiUsage.byFeature.length === 0 ? (
                  <p className="text-xs text-ink-500">No AI usage logged yet.</p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {aiUsage.byFeature.map((f) => (
                      <div
                        key={f.feature}
                        className="flex items-center justify-between py-2"
                      >
                        <span className="font-semibold text-ink-900">
                          {f.feature}
                        </span>
                        <span className="text-ink-600">
                          {f.requests} requests ({f.successful} ok)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Usage by User
                </h3>
                {aiUsage.byUser.length === 0 ? (
                  <p className="text-xs text-ink-500">No user logs yet.</p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {aiUsage.byUser.map((u, idx) => (
                      <div
                        key={u.userId || idx}
                        className="flex items-center justify-between py-2"
                      >
                        <span className="font-semibold text-ink-900">
                          {u.name}
                        </span>
                        <span className="text-ink-600">
                          {u.requests} requests
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  Recent AI Usage Logs
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={usagePage <= 1}
                    onClick={() => setUsagePage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span>
                    Page {aiUsage.pagination.page} /{" "}
                    {aiUsage.pagination.totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={usagePage >= aiUsage.pagination.totalPages}
                    onClick={() => setUsagePage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-ink-500">
                      <th className="py-2 pr-3 font-semibold">Feature</th>
                      <th className="py-2 pr-3 font-semibold">Provider</th>
                      <th className="py-2 pr-3 font-semibold">Model</th>
                      <th className="py-2 pr-3 font-semibold">Tokens</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-ink-700">
                    {aiUsage.logs.map((log) => (
                      <tr key={log._id}>
                        <td className="py-2 pr-3 font-medium text-ink-900">
                          {log.feature}
                        </td>
                        <td className="py-2 pr-3">{log.provider}</td>
                        <td className="py-2 pr-3 font-mono">{log.model}</td>
                        <td className="py-2 pr-3">
                          {log.totalTokens ?? "Unavailable"}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge
                            variant={
                              log.status === "SUCCESS" ? "success" : "danger"
                            }
                          >
                            {log.status}
                          </Badge>
                        </td>
                        <td className="py-2">
                          {formatShortDate(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        ) : activeTab === "reports" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-4 lg:col-span-5">
              <h3 className="font-serif text-lg font-medium text-ink-900">
                Weekly Performance Reports
              </h3>
              {canGenerateReports ? (
                <form
                  onSubmit={(e) => void handleGenerateReport(e)}
                  className="space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Period Start"
                      type="date"
                      value={reportStart}
                      onChange={(e) => setReportStart(e.target.value)}
                      required
                    />
                    <Input
                      label="Period End"
                      type="date"
                      value={reportEnd}
                      onChange={(e) => setReportEnd(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="accent"
                    className="w-full"
                    isLoading={actionLoading}
                  >
                    Generate Weekly Report
                  </Button>
                </form>
              ) : null}

              <div className="space-y-2 border-t border-hairline pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Saved Reports ({reports.length})
                </p>
                {reports.map((rep) => (
                  <button
                    key={rep._id}
                    type="button"
                    onClick={() => setSelectedReport(rep)}
                    className={`w-full rounded-xl border p-3 text-left text-xs ${
                      selectedReport?._id === rep._id
                        ? "border-terracotta-200 bg-peach/70"
                        : "border-hairline bg-white hover:bg-ivory"
                    }`}
                  >
                    <p className="font-semibold text-ink-900">
                      {formatShortDate(rep.periodStart)} —{" "}
                      {formatShortDate(rep.periodEnd)}
                    </p>
                    <p className="text-ink-500">
                      {rep.aiProvider} • {formatShortDate(rep.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="space-y-4 lg:col-span-7">
              {selectedReport ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-ink-900">
                        Report Summary
                      </h3>
                      <p className="text-xs text-ink-500">
                        {formatShortDate(selectedReport.periodStart)} to{" "}
                        {formatShortDate(selectedReport.periodEnd)} •{" "}
                        {selectedReport.aiProvider}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDownloadReport(selectedReport)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Markdown
                    </Button>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                    {selectedReport.summaryNarrative}
                  </p>

                  <ReportSection
                    title="Successful Activities"
                    items={selectedReport.successfulActivities}
                  />
                  <ReportSection
                    title="Areas Requiring Improvement"
                    items={selectedReport.areasForImprovement}
                  />
                  <ReportSection
                    title="Suggested Next-Week Actions"
                    items={selectedReport.suggestedNextActions}
                  />
                </>
              ) : (
                <p className="py-10 text-center text-sm text-ink-500">
                  Generate or select a saved weekly report to inspect metrics and
                  recommendations.
                </p>
              )}
            </Card>
          </div>
        ) : activeTab === "reply-assistant" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <div>
                <h3 className="font-serif text-lg font-medium text-ink-900">
                  Manual Comment Reply Assistant
                </h3>
                <p className="text-xs text-ink-500">
                  Suggestion-only helper using Brand DNA. Does not fetch
                  external comments or auto-post without your confirmation.
                </p>
              </div>
              <form
                onSubmit={(e) => void handleGenerateReply(e)}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={replyBrandId}
                    onChange={(e) => setReplyBrandId(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                    required
                  >
                    {brands.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.brandName}
                      </option>
                    ))}
                  </select>
                  <select
                    value={replyPlatform}
                    onChange={(e) =>
                      setReplyPlatform(
                        e.target.value as
                          | "LINKEDIN"
                          | "INSTAGRAM"
                          | "FACEBOOK"
                          | "WORDPRESS"
                      )
                    }
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                  >
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="INSTAGRAM">Instagram</option>
                    <option value="FACEBOOK">Facebook</option>
                    <option value="WORDPRESS">WordPress</option>
                  </select>
                </div>
                <Input
                  label="Post Context (Optional)"
                  placeholder="Topic of the post receiving this comment"
                  value={postContext}
                  onChange={(e) => setPostContext(e.target.value)}
                />
                <Textarea
                  label="Paste Audience Comment *"
                  rows={4}
                  placeholder="Paste the comment text you received..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  required
                />
                <Button
                  type="submit"
                  variant="accent"
                  isLoading={actionLoading}
                  disabled={!replyBrandId}
                >
                  Generate Reply Suggestion
                </Button>
              </form>
            </Card>

            <Card className="space-y-4">
              <h3 className="font-serif text-lg font-medium text-ink-900">
                Review & Confirm Suggestion
              </h3>
              <Textarea
                label="Editable Suggested Reply"
                rows={6}
                value={suggestedReply}
                onChange={(e) => setSuggestedReply(e.target.value)}
                placeholder="Generated suggestion will appear here for manual review..."
              />
              {suggestedReply ? (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      void navigator.clipboard?.writeText(suggestedReply);
                      setReplyConfirmed(true);
                    }}
                  >
                    <Send className="h-4 w-4" />
                    Confirm & Copy Reply
                  </Button>
                  {replyConfirmed ? (
                    <Alert
                      type="success"
                      message="Reply confirmed and copied to clipboard for manual posting."
                    />
                  ) : null}
                </div>
              ) : null}
            </Card>
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
};

const ReportSection: React.FC<{ title: string; items: string[] }> = ({
  title,
  items
}) => (
  <div className="space-y-1.5">
    <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
      {title}
    </h4>
    <ul className="space-y-1 text-xs text-ink-700">
      {items.map((item) => (
        <li key={item}>• {item}</li>
      ))}
    </ul>
  </div>
);
