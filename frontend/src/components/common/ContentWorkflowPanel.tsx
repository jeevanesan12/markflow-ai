import React from "react";
import { ContentWorkflowDetails } from "../../types";
import { formatShortDate } from "../../utils/formatters";
import { Badge } from "./Badge";
import { Card } from "./Card";

interface ContentWorkflowPanelProps {
  details: ContentWorkflowDetails;
  displayTimezone?: string;
}

export const statusBadgeVariant = (
  status: string
): "default" | "accent" | "success" | "warning" | "danger" => {
  switch (status) {
    case "APPROVED":
    case "PUBLISHED":
      return "success";
    case "IN_REVIEW":
    case "PENDING":
    case "REVISION_REQUESTED":
      return "warning";
    case "REJECTED":
    case "FAILED":
      return "danger";
    case "SCHEDULED":
      return "accent";
    default:
      return "default";
  }
};

export const formatInSelectedTimezone = (
  iso?: string,
  timeZone = "UTC"
): string => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short"
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

export const ContentWorkflowPanel: React.FC<ContentWorkflowPanelProps> = ({
  details,
  displayTimezone = "UTC"
}) => {
  const { content, approvals, history, scheduledPosts, publishingRecords = [] } =
    details;
  const latestSchedule = scheduledPosts[0];

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg font-medium text-ink-900">
              {content.seoTitle || content.title || `${content.platform} Content`}
            </h3>
            <Badge variant="accent">{content.platform}</Badge>
            <Badge variant={statusBadgeVariant(content.status)}>
              {content.status}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-500">
            Language: {content.language} • Updated{" "}
            {formatShortDate(content.updatedAt)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-hairline bg-ivory p-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
          Content Body
        </p>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-900">
          {content.body}
        </p>
        {content.cta ? (
          <p className="mt-2 text-xs font-medium text-terracotta-600">
            CTA: {content.cta}
          </p>
        ) : null}
        {content.hashtags && content.hashtags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {content.hashtags.map((h) => (
              <Badge key={h} variant="default">
                {h}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      {content.lastFeedback ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <span className="font-semibold">Latest Reviewer Feedback: </span>
          {content.lastFeedback}
        </div>
      ) : null}

      {latestSchedule ? (
        <div className="rounded-xl border border-hairline bg-white p-3.5 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink-900">
              Latest Schedule & Publishing Attempts
            </span>
            <Badge variant={statusBadgeVariant(latestSchedule.status)}>
              {latestSchedule.status}
            </Badge>
          </div>
          <p className="text-ink-600">
            Scheduled ({displayTimezone}):{" "}
            <span className="font-medium text-ink-900">
              {formatInSelectedTimezone(
                latestSchedule.scheduledAt,
                displayTimezone
              )}
            </span>{" "}
            (Job TZ: {latestSchedule.timezone})
          </p>
          <p className="text-ink-600">
            Attempts:{" "}
            <span className="font-medium text-ink-900">
              {latestSchedule.attempts} / {latestSchedule.maxAttempts}
            </span>
            {latestSchedule.targetProvider
              ? ` • Destination: ${latestSchedule.targetProvider}`
              : ""}
            {latestSchedule.providerName
              ? ` • Provider: ${latestSchedule.providerName}`
              : ""}
            {latestSchedule.externalPostId
              ? ` • External ID: ${latestSchedule.externalPostId}`
              : ""}
          </p>
          {latestSchedule.externalPostUrl ? (
            <p className="text-xs">
              <a
                href={latestSchedule.externalPostUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-terracotta-500 hover:underline"
              >
                Open Live Published Post ↗
              </a>
            </p>
          ) : null}
          {latestSchedule.lastError ? (
            <p className="text-red-700">
              Last Error: {latestSchedule.lastError}
            </p>
          ) : null}
        </div>
      ) : null}

      {content.externalPostUrl || publishingRecords.length > 0 ? (
        <div className="rounded-xl border border-hairline bg-white p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink-900">
              External Publishing Records ({publishingRecords.length})
            </span>
            {content.externalPostUrl ? (
              <a
                href={content.externalPostUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-terracotta-500 hover:underline"
              >
                View External URL ↗
              </a>
            ) : null}
          </div>
          {publishingRecords.map((rec) => (
            <div
              key={rec._id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2"
            >
              <div>
                <span className="font-semibold text-ink-900">
                  {rec.provider}
                </span>{" "}
                • Attempt #{rec.attemptCount}
                {rec.isSimulated ? " (Simulated)" : ""}
                {rec.lastError ? (
                  <p className="text-red-700">{rec.lastError}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {rec.externalPostUrl ? (
                  <a
                    href={rec.externalPostUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-terracotta-500 hover:underline"
                  >
                    Open Post ↗
                  </a>
                ) : null}
                <Badge variant={statusBadgeVariant(rec.publishingStatus)}>
                  {rec.publishingStatus}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Approval History ({approvals.length})
          </h4>
          {approvals.length === 0 ? (
            <p className="text-xs text-ink-400">No approval submissions yet.</p>
          ) : (
            <div className="space-y-2">
              {approvals.map((app) => (
                <div
                  key={app._id}
                  className="rounded-xl border border-hairline bg-ivory p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-900">
                      v{app.version}
                    </span>
                    <Badge variant={statusBadgeVariant(app.status)}>
                      {app.status}
                    </Badge>
                  </div>
                  {app.feedback ? (
                    <p className="mt-1 text-ink-700">“{app.feedback}”</p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-ink-400">
                    Submitted {formatShortDate(app.submittedAt)}
                    {app.reviewedAt
                      ? ` • Reviewed ${formatShortDate(app.reviewedAt)}`
                      : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Workflow Audit Log ({history.length})
          </h4>
          {history.length === 0 ? (
            <p className="text-xs text-ink-400">No workflow transitions yet.</p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {history.map((entry) => (
                <div
                  key={entry._id}
                  className="rounded-xl border border-hairline bg-white p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-900">
                      {entry.action}
                    </span>
                    <span className="text-[11px] text-ink-400">
                      {formatShortDate(entry.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-600">
                    {entry.fromStatus ? `${entry.fromStatus} → ` : ""}
                    {entry.toStatus}
                  </p>
                  {entry.note ? (
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      {entry.note}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
