import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Dna,
  FileText,
  Megaphone,
  Plus
} from "lucide-react";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import {
  ContentStatusChart,
  ContentStatusItem
} from "../../components/dashboard/ContentStatusChart";
import {
  ActivityItem,
  RecentActivityList
} from "../../components/dashboard/RecentActivityList";
import { StatCard } from "../../components/dashboard/StatCard";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import { listPendingApprovalsRequest } from "../../services/approval.service";
import { listBrandsRequest } from "../../services/brand.service";
import { listCampaignsRequest } from "../../services/campaign.service";
import { listContentRequest } from "../../services/content.service";
import { listSchedulesRequest } from "../../services/schedule.service";
import { formatShortDate } from "../../utils/formatters";

const sampleStatusData: ContentStatusItem[] = [
  { status: "Draft", count: 8 },
  { status: "Pending", count: 5 },
  { status: "Approved", count: 11 },
  { status: "Scheduled", count: 6 },
  { status: "Published", count: 14 }
];

const sampleActivities: ActivityItem[] = [
  {
    id: "1",
    campaign: "Q1 Product Telemetry Launch",
    channel: "LinkedIn & Blog",
    status: "Pending Approval",
    updatedAt: "Sample • 2h ago"
  },
  {
    id: "2",
    campaign: "Developer Observability Series",
    channel: "Instagram & LinkedIn",
    status: "Scheduled",
    updatedAt: "Sample • Yesterday"
  }
];

export const DashboardPage: React.FC = () => {
  const { user, workspace } = useAuth();
  const [brandCount, setBrandCount] = useState<number | null>(null);
  const [campaignCount, setCampaignCount] = useState<number | null>(null);
  const [contentCount, setContentCount] = useState<number | null>(null);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<
    number | null
  >(null);
  const [scheduledPostsCount, setScheduledPostsCount] = useState<number | null>(
    null
  );
  const [statusData, setStatusData] =
    useState<ContentStatusItem[]>(sampleStatusData);
  const [hasLiveContent, setHasLiveContent] = useState(false);
  const [activities, setActivities] =
    useState<ActivityItem[]>(sampleActivities);
  const [hasLiveActivities, setHasLiveActivities] = useState(false);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const [brands, campaigns, contents, pendingApprovals, schedules] =
          await Promise.all([
            listBrandsRequest(),
            listCampaignsRequest(),
            listContentRequest(),
            listPendingApprovalsRequest(),
            listSchedulesRequest({ status: "SCHEDULED" })
          ]);

        if (!active) return;

        setBrandCount(brands.length);
        setCampaignCount(campaigns.length);
        setContentCount(contents.length);
        setPendingApprovalsCount(pendingApprovals.length);
        setScheduledPostsCount(schedules.length);

        if (contents.length > 0) {
          const counts = {
            DRAFT: 0,
            IN_REVIEW: 0,
            APPROVED: 0,
            SCHEDULED: 0,
            PUBLISHED: 0
          };
          for (const item of contents) {
            if (item.status in counts) {
              counts[item.status as keyof typeof counts] += 1;
            }
          }
          setStatusData([
            { status: "Draft", count: counts.DRAFT },
            { status: "In Review", count: counts.IN_REVIEW },
            { status: "Approved", count: counts.APPROVED },
            { status: "Scheduled", count: counts.SCHEDULED },
            { status: "Published", count: counts.PUBLISHED }
          ]);
          setHasLiveContent(true);
        }

        if (campaigns.length > 0 || contents.length > 0) {
          const mapActivityStatus = (
            status: string
          ): ActivityItem["status"] => {
            if (status === "IN_REVIEW") return "Pending Approval";
            if (status === "SCHEDULED") return "Scheduled";
            if (status === "PUBLISHED") return "Published";
            return "Draft";
          };

          const liveItems: ActivityItem[] = [
            ...contents.slice(0, 3).map((c) => ({
              id: c._id,
              campaign: c.title || `${c.platform} Content`,
              channel: c.platform,
              status: mapActivityStatus(c.status),
              updatedAt: formatShortDate(c.updatedAt)
            })),
            ...campaigns.slice(0, 3).map((cam) => ({
              id: cam._id,
              campaign: cam.title,
              channel: cam.objective,
              status: "Draft" as const,
              updatedAt: formatShortDate(cam.updatedAt)
            }))
          ].slice(0, 4);

          setActivities(liveItems);
          setHasLiveActivities(true);
        }
      } catch {
        // Keep graceful defaults if an individual request fails
      }
    };
    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <div className="bg-editorial-showcase flex flex-col justify-between gap-4 rounded-2xl border border-hairline p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-serif text-2xl font-normal text-ink-900">
                Welcome back,{" "}
                <span className="text-terracotta-500">{user?.firstName}</span>
              </h2>
              <Badge variant="accent">Day 3 Workflow Active</Badge>
            </div>
            <p className="mt-1.5 text-sm text-ink-600">
              Workspace{" "}
              <span className="font-semibold text-ink-900">
                {workspace?.name}
              </span>{" "}
              has{" "}
              <span className="font-semibold text-terracotta-600">
                {brandCount === null ? "—" : brandCount}
              </span>{" "}
              Brand DNA profile{brandCount === 1 ? "" : "s"},{" "}
              <span className="font-semibold text-terracotta-600">
                {pendingApprovalsCount === null ? "—" : pendingApprovalsCount}
              </span>{" "}
              pending approval{pendingApprovalsCount === 1 ? "" : "s"}, and{" "}
              <span className="font-semibold text-terracotta-600">
                {scheduledPostsCount === null ? "—" : scheduledPostsCount}
              </span>{" "}
              scheduled post{scheduledPostsCount === 1 ? "" : "s"}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/brand-dna">
              <Button variant="secondary" size="md">
                <Dna className="h-4 w-4 text-terracotta-500" />
                Manage Brand DNA
              </Button>
            </Link>
            <Link to="/campaigns">
              <Button variant="primary" size="md">
                <Plus className="h-4 w-4" />
                Create Campaign
              </Button>
            </Link>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Campaigns"
            value={campaignCount === null ? "—" : campaignCount}
            icon={Megaphone}
            helperText="Live workspace campaigns in MongoDB"
          />
          <StatCard
            label="Content Created"
            value={contentCount === null ? "—" : contentCount}
            icon={FileText}
            helperText="Saved social, blog & repurposed assets"
          />
          <StatCard
            label="Pending Approvals"
            value={pendingApprovalsCount === null ? "—" : pendingApprovalsCount}
            icon={CheckCircle2}
            helperText="Awaiting review in Approval Center"
          />
          <StatCard
            label="Scheduled Posts"
            value={scheduledPostsCount === null ? "—" : scheduledPostsCount}
            icon={CalendarClock}
            helperText="Queued in persistent node-cron scheduler"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ContentStatusChart data={statusData} isSample={!hasLiveContent} />
          </div>
          <div className="lg:col-span-2">
            <RecentActivityList
              items={activities}
              isSample={!hasLiveActivities}
            />
          </div>
        </section>

        <Card className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-semibold text-ink-900">
              Editorial Approval & Scheduling Pipeline
            </h3>
            <p className="text-xs text-ink-500">
              Submit drafts for manager review, approve with audit history, and
              schedule timezone-aware posts in Content Calendar.
            </p>
          </div>
          <Link
            to="/approvals"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-500 hover:text-terracotta-600"
          >
            Open Approval Center
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>
    </AppLayout>
  );
};
