import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  Play,
  RefreshCw,
  Send,
  XCircle
} from "lucide-react";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import {
  ContentWorkflowPanel,
  formatInSelectedTimezone,
  statusBadgeVariant
} from "../../components/common/ContentWorkflowPanel";
import { Input } from "../../components/common/Input";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import {
  listIntegrationsRequest,
  publishNowRequest
} from "../../services/integration.service";
import {
  cancelScheduledPostRequest,
  getCalendarDataRequest,
  getContentWorkflowRequest,
  processDueSchedulesRequest,
  reschedulePostRequest,
  scheduleContentRequest
} from "../../services/schedule.service";
import {
  CalendarResponseData,
  ConnectedIntegrationItem,
  ContentItem,
  ContentWorkflowDetails,
  PublishTargetProvider,
  ScheduledPostItem
} from "../../types";
import { extractApiErrorMessage } from "../../utils/formatters";

type CalendarView = "daily" | "weekly" | "monthly";

const COMMON_TIMEZONES = [
  "UTC",
  "Asia/Kolkata",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Singapore"
];

const getDefaultTimezone = (): string => {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return detected || "UTC";
  } catch {
    return "UTC";
  }
};

const toLocalDatetimeInputValue = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const CalendarPage: React.FC = () => {
  const { user } = useAuth();
  const canManageSchedule =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const detectedTz = useMemo(() => getDefaultTimezone(), []);
  const timezoneOptions = useMemo(
    () =>
      COMMON_TIMEZONES.includes(detectedTz)
        ? COMMON_TIMEZONES
        : [detectedTz, ...COMMON_TIMEZONES],
    [detectedTz]
  );

  const [viewMode, setViewMode] = useState<CalendarView>("weekly");
  const [anchorDate, setAnchorDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [timezone, setTimezone] = useState<string>(detectedTz);
  const [platformFilter, setPlatformFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [calendarData, setCalendarData] = useState<CalendarResponseData | null>(
    null
  );
  const [integrations, setIntegrations] = useState<ConnectedIntegrationItem[]>(
    []
  );
  const [selectedDetails, setSelectedDetails] =
    useState<ContentWorkflowDetails | null>(null);
  const [selectedSchedule, setSelectedSchedule] =
    useState<ScheduledPostItem | null>(null);

  // Schedule approved form
  const [scheduleContentId, setScheduleContentId] = useState("");
  const [scheduleDateTime, setScheduleDateTime] = useState(() =>
    toLocalDatetimeInputValue(new Date(Date.now() + 3600 * 1000))
  );
  const [targetProvider, setTargetProvider] =
    useState<PublishTargetProvider>("LINKEDIN");

  // Publish now form
  const [publishProvider, setPublishProvider] =
    useState<PublishTargetProvider>("LINKEDIN");
  const [wpAsDraft, setWpAsDraft] = useState(false);

  // Reschedule input
  const [rescheduleDateTime, setRescheduleDateTime] = useState(() =>
    toLocalDatetimeInputValue(new Date(Date.now() + 7200 * 1000))
  );

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    setError(null);
    try {
      const [data, intList] = await Promise.all([
        getCalendarDataRequest({
          platform: platformFilter || undefined,
          campaignId: campaignFilter || undefined,
          status: statusFilter || undefined,
          timezone
        }),
        listIntegrationsRequest()
      ]);
      setCalendarData(data);
      setIntegrations(intList);
      const firstApproved = data.contents.find((c) => c.status === "APPROVED");
      if (firstApproved && !scheduleContentId) {
        setScheduleContentId(firstApproved._id);
        setTargetProvider(
          firstApproved.platform === "BLOG" ? "WORDPRESS" : "LINKEDIN"
        );
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load calendar data"));
    } finally {
      setLoading(false);
    }
  }, [platformFilter, campaignFilter, statusFilter, timezone, scheduleContentId]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  const approvedContent = useMemo(
    () =>
      (calendarData?.contents || []).filter((c) => c.status === "APPROVED"),
    [calendarData]
  );

  const isProviderConnected = (provider: PublishTargetProvider): boolean => {
    if (provider === "MOCK") return true;
    return integrations.some(
      (i) => i.provider === provider && i.connectionStatus === "CONNECTED"
    );
  };

  const filteredScheduled = useMemo(() => {
    const list = calendarData?.scheduledPosts || [];
    const anchor = new Date(`${anchorDate}T00:00:00`);

    return list.filter((item) => {
      const d = new Date(item.scheduledAt);
      if (viewMode === "daily") {
        return d.toISOString().slice(0, 10) === anchorDate;
      }
      if (viewMode === "weekly") {
        const start = new Date(anchor);
        start.setDate(anchor.getDate() - anchor.getDay());
        const end = new Date(start);
        end.setDate(start.getDate() + 7);
        return d >= start && d <= end;
      }
      return (
        d.getFullYear() === anchor.getFullYear() &&
        d.getMonth() === anchor.getMonth()
      );
    });
  }, [calendarData, anchorDate, viewMode]);

  const handleOpenDetails = async (
    contentId: string,
    schedule?: ScheduledPostItem
  ) => {
    setError(null);
    setSelectedSchedule(schedule || null);
    try {
      const details = await getContentWorkflowRequest(contentId);
      setSelectedDetails(details);
      setPublishProvider(
        details.content.platform === "BLOG" ? "WORDPRESS" : "LINKEDIN"
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load content details"));
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleContentId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await scheduleContentRequest({
        contentId: scheduleContentId,
        scheduledAt: scheduleDateTime,
        timezone,
        targetProvider
      });
      setSuccess(
        `Content scheduled for ${targetProvider} in ${timezone}.`
      );
      setScheduleContentId("");
      await loadCalendar();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to schedule content"));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishNow = async () => {
    if (!selectedDetails) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await publishNowRequest({
        contentId: selectedDetails.content._id,
        targetProvider: publishProvider,
        publishAsDraft:
          publishProvider === "WORDPRESS" ? wpAsDraft : undefined
      });
      setSuccess(
        res.result.externalPostUrl
          ? `${res.result.message} — ${res.result.externalPostUrl}`
          : res.result.message
      );
      await loadCalendar();
      await handleOpenDetails(selectedDetails.content._id);
    } catch (err) {
      setError(extractApiErrorMessage(err, "External publish failed"));
      await loadCalendar();
      await handleOpenDetails(selectedDetails.content._id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedSchedule) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await reschedulePostRequest(selectedSchedule._id, {
        scheduledAt: rescheduleDateTime,
        timezone
      });
      setSuccess("Scheduled post updated.");
      await loadCalendar();
      const cid =
        typeof selectedSchedule.contentId === "string"
          ? selectedSchedule.contentId
          : selectedSchedule.contentId._id;
      await handleOpenDetails(cid);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to reschedule post"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSchedule = async () => {
    if (!selectedSchedule) return;
    if (!window.confirm("Cancel this scheduled post?")) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await cancelScheduledPostRequest(
        selectedSchedule._id,
        "Cancelled from Content Calendar"
      );
      setSuccess("Scheduled post cancelled.");
      await loadCalendar();
      const cid =
        typeof selectedSchedule.contentId === "string"
          ? selectedSchedule.contentId
          : selectedSchedule.contentId._id;
      await handleOpenDetails(cid);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to cancel scheduled post"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessDueNow = async () => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await processDueSchedulesRequest();
      if (res.skipped) {
        setSuccess("Scheduler tick already running.");
      } else {
        setSuccess(
          `Processed ${res.summary?.processed || 0} due job(s): ${res.summary?.published || 0} published, ${res.summary?.retried || 0} retried, ${res.summary?.failed || 0} failed.`
        );
      }
      await loadCalendar();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to trigger scheduler run"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Content Calendar">
      <div className="space-y-6">
        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        {/* Filters & View Controls */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(["daily", "weekly", "monthly"] as CalendarView[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    viewMode === mode
                      ? "border-terracotta-200 bg-peach text-terracotta-600"
                      : "border-hairline bg-ivory text-ink-600 hover:bg-sand"
                  }`}
                >
                  {mode} View
                </button>
              ))}
            </div>

            {canManageSchedule ? (
              <Button
                variant="secondary"
                size="sm"
                isLoading={submitting}
                onClick={() => void handleProcessDueNow()}
              >
                <Play className="h-3.5 w-3.5 text-terracotta-500" />
                Run Due Jobs Now
              </Button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Reference Date"
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-700">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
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
                <option value="BLOG">Blog</option>
                <option value="PROMO">Promo</option>
              </select>
            </div>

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
                {(calendarData?.campaigns || []).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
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
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Schedule Approved Content Form */}
        {canManageSchedule ? (
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-terracotta-500" />
                <h2 className="font-serif text-base font-medium text-ink-900">
                  Schedule Approved Content
                </h2>
              </div>
              <Link
                to="/settings"
                className="text-xs font-medium text-terracotta-500 hover:underline"
              >
                Manage Connections
              </Link>
            </div>
            {approvedContent.length === 0 ? (
              <p className="text-xs text-ink-500">
                No APPROVED content ready to schedule right now. Approve drafts
                in the Approval Center first.
              </p>
            ) : (
              <form
                onSubmit={(e) => void handleScheduleSubmit(e)}
                className="space-y-3"
              >
                <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-ink-700">
                      Approved Content *
                    </label>
                    <select
                      value={scheduleContentId}
                      onChange={(e) => setScheduleContentId(e.target.value)}
                      className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                      required
                    >
                      <option value="">Select approved item...</option>
                      {approvedContent.map((c) => (
                        <option key={c._id} value={c._id}>
                          [{c.platform}]{" "}
                          {c.seoTitle || c.title || "Approved Item"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-ink-700">
                      Publishing Destination *
                    </label>
                    <select
                      value={targetProvider}
                      onChange={(e) =>
                        setTargetProvider(
                          e.target.value as PublishTargetProvider
                        )
                      }
                      className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                    >
                      <option value="LINKEDIN">LinkedIn (Real OAuth)</option>
                      <option value="WORDPRESS">WordPress (REST API)</option>
                      <option value="MOCK">Mock Sandbox</option>
                    </select>
                  </div>

                  <Input
                    label={`Publish Date & Time (${timezone}) *`}
                    type="datetime-local"
                    value={scheduleDateTime}
                    onChange={(e) => setScheduleDateTime(e.target.value)}
                    required
                  />

                  <Button
                    type="submit"
                    variant="accent"
                    isLoading={submitting}
                    disabled={!isProviderConnected(targetProvider)}
                  >
                    <Clock className="h-4 w-4" />
                    Schedule Post
                  </Button>
                </div>

                {!isProviderConnected(targetProvider) ? (
                  <p className="text-xs text-amber-800">
                    {targetProvider} is not connected for this workspace.{" "}
                    <Link
                      to="/settings"
                      className="font-semibold text-terracotta-600 underline"
                    >
                      Connect {targetProvider} in Settings
                    </Link>{" "}
                    before scheduling live publication.
                  </p>
                ) : null}
              </form>
            )}
          </Card>
        ) : null}

        {/* Calendar Grid + Detail Panel */}
        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-500">
            Loading MongoDB calendar schedule and workspace content...
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-medium text-ink-900">
                    Scheduled & Published Queue ({filteredScheduled.length})
                  </h3>
                  <Badge variant="default">{timezone}</Badge>
                </div>
                {filteredScheduled.length === 0 ? (
                  <p className="text-xs text-ink-500">
                    No scheduled jobs in this {viewMode} window.
                  </p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {filteredScheduled.map((job) => {
                      const content =
                        typeof job.contentId === "string"
                          ? null
                          : (job.contentId as ContentItem);
                      return (
                        <button
                          key={job._id}
                          type="button"
                          onClick={() =>
                            void handleOpenDetails(
                              content ? content._id : String(job.contentId),
                              job
                            )
                          }
                          className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-ivory/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink-900">
                              {content?.seoTitle ||
                                content?.title ||
                                `${job.platform} Post`}
                            </p>
                            <p className="text-xs text-ink-500">
                              {formatInSelectedTimezone(
                                job.scheduledAt,
                                timezone
                              )}{" "}
                              • {job.targetProvider || job.platform}
                            </p>
                          </div>
                          <Badge variant={statusBadgeVariant(job.status)}>
                            {job.status}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h3 className="font-serif text-base font-medium text-ink-900">
                  All Workspace Content ({calendarData?.contents.length || 0})
                </h3>
                {(calendarData?.contents.length || 0) === 0 ? (
                  <p className="text-xs text-ink-500">
                    No content matching current filters.
                  </p>
                ) : (
                  <div className="max-h-96 divide-y divide-hairline overflow-y-auto pr-1">
                    {(calendarData?.contents || []).map((item) => (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => void handleOpenDetails(item._id)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-ivory/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink-900">
                            {item.seoTitle ||
                              item.title ||
                              `${item.platform} Item`}
                          </p>
                          <p className="text-xs text-ink-500">
                            {item.platform}
                            {item.scheduledFor
                              ? ` • ${formatInSelectedTimezone(
                                  item.scheduledFor,
                                  timezone
                                )}`
                              : ""}
                            {item.externalPostUrl ? " • Published URL" : ""}
                          </p>
                        </div>
                        <Badge variant={statusBadgeVariant(item.status)}>
                          {item.status}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className="space-y-4 lg:col-span-6">
              {selectedDetails ? (
                <>
                  <ContentWorkflowPanel
                    details={selectedDetails}
                    displayTimezone={timezone}
                  />

                  {canManageSchedule &&
                  (selectedDetails.content.status === "APPROVED" ||
                    selectedDetails.content.status === "FAILED") ? (
                    <Card className="space-y-4">
                      <h4 className="font-serif text-base font-medium text-ink-900">
                        {selectedDetails.content.status === "FAILED"
                          ? "Retry External Publication"
                          : "Publish Approved Content Now"}
                      </h4>
                      <div className="grid items-end gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-ink-700">
                            Destination Provider
                          </label>
                          <select
                            value={publishProvider}
                            onChange={(e) =>
                              setPublishProvider(
                                e.target.value as PublishTargetProvider
                              )
                            }
                            className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900"
                          >
                            <option value="LINKEDIN">LinkedIn</option>
                            <option value="WORDPRESS">WordPress</option>
                            <option value="MOCK">Mock Sandbox</option>
                          </select>
                        </div>

                        <Button
                          type="button"
                          variant="accent"
                          isLoading={submitting}
                          disabled={!isProviderConnected(publishProvider)}
                          onClick={() => void handlePublishNow()}
                        >
                          <Send className="h-4 w-4" />
                          {selectedDetails.content.status === "FAILED"
                            ? "Retry Publish Now"
                            : "Publish Now"}
                        </Button>
                      </div>

                      {publishProvider === "WORDPRESS" ? (
                        <label className="inline-flex items-center gap-2 text-xs text-ink-700">
                          <input
                            type="checkbox"
                            checked={wpAsDraft}
                            onChange={(e) => setWpAsDraft(e.target.checked)}
                            className="rounded border-hairline text-terracotta-500"
                          />
                          Create as WordPress Draft instead of immediate public
                          post
                        </label>
                      ) : null}

                      {!isProviderConnected(publishProvider) ? (
                        <p className="text-xs text-amber-800">
                          {publishProvider} is not connected.{" "}
                          <Link
                            to="/settings"
                            className="font-semibold text-terracotta-600 underline"
                          >
                            Configure {publishProvider} in Settings
                          </Link>
                          .
                        </p>
                      ) : null}
                    </Card>
                  ) : null}

                  {selectedDetails.content.externalPostUrl ? (
                    <Card className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-700">
                        Live External Publication URL
                      </span>
                      <a
                        href={selectedDetails.content.externalPostUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-500 hover:underline"
                      >
                        Open on{" "}
                        {selectedDetails.content.publishedProvider || "Provider"}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Card>
                  ) : null}

                  {canManageSchedule &&
                  selectedSchedule &&
                  (selectedSchedule.status === "SCHEDULED" ||
                    selectedSchedule.status === "FAILED") ? (
                    <Card className="space-y-4">
                      <h4 className="font-serif text-base font-medium text-ink-900">
                        Manage Scheduled Slot
                      </h4>
                      <div className="grid items-end gap-3 sm:grid-cols-2">
                        <Input
                          label={`New Time (${timezone})`}
                          type="datetime-local"
                          value={rescheduleDateTime}
                          onChange={(e) =>
                            setRescheduleDateTime(e.target.value)
                          }
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={submitting}
                            onClick={() => void handleReschedule()}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Reschedule
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            isLoading={submitting}
                            onClick={() => void handleCancelSchedule()}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel Slot
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ) : null}
                </>
              ) : (
                <Card className="py-12 text-center text-sm text-ink-500">
                  Select any scheduled post or workspace content item to inspect
                  approval history, feedback, timezone schedule, and live
                  publishing actions.
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
