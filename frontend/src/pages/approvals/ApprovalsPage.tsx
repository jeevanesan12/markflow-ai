import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  Send,
  XCircle
} from "lucide-react";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import {
  ContentWorkflowPanel,
  statusBadgeVariant
} from "../../components/common/ContentWorkflowPanel";
import { Textarea } from "../../components/common/Textarea";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import {
  approveContentRequest,
  listApprovalHistoryRequest,
  listPendingApprovalsRequest,
  rejectContentRequest,
  requestRevisionRequest,
  resubmitApprovalRequest,
  submitForApprovalRequest
} from "../../services/approval.service";
import { listContentRequest } from "../../services/content.service";
import { getContentWorkflowRequest } from "../../services/schedule.service";
import {
  ApprovalRecord,
  ContentItem,
  ContentWorkflowDetails,
  WorkflowHistoryEntry
} from "../../types";
import {
  extractApiErrorMessage,
  formatShortDate
} from "../../utils/formatters";

export const ApprovalsPage: React.FC = () => {
  const { user } = useAuth();
  const canReview =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const [tab, setTab] = useState<"pending" | "submit" | "history">("pending");
  const [pending, setPending] = useState<ApprovalRecord[]>([]);
  const [historyApprovals, setHistoryApprovals] = useState<ApprovalRecord[]>(
    []
  );
  const [historyLogs, setHistoryLogs] = useState<WorkflowHistoryEntry[]>([]);
  const [workspaceContent, setWorkspaceContent] = useState<ContentItem[]>([]);

  const [selectedApproval, setSelectedApproval] =
    useState<ApprovalRecord | null>(null);
  const [selectedDetails, setSelectedDetails] =
    useState<ContentWorkflowDetails | null>(null);
  const [feedback, setFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [pendingList, histData, contents] = await Promise.all([
        listPendingApprovalsRequest(),
        listApprovalHistoryRequest(),
        listContentRequest()
      ]);
      setPending(pendingList);
      setHistoryApprovals(histData.approvals);
      setHistoryLogs(histData.history);
      setWorkspaceContent(contents);

      if (pendingList.length > 0) {
        const nextSelected =
          pendingList.find((p) => p._id === selectedApproval?._id) ||
          pendingList[0];
        setSelectedApproval(nextSelected);
        const contentId =
          typeof nextSelected.contentId === "string"
            ? nextSelected.contentId
            : nextSelected.contentId._id;
        const details = await getContentWorkflowRequest(contentId);
        setSelectedDetails(details);
      } else {
        setSelectedApproval(null);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load approval center"));
    } finally {
      setLoading(false);
    }
  }, [selectedApproval?._id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSelectApproval = async (approval: ApprovalRecord) => {
    setSelectedApproval(approval);
    setFeedback("");
    setError(null);
    setSuccess(null);
    try {
      const contentId =
        typeof approval.contentId === "string"
          ? approval.contentId
          : approval.contentId._id;
      const details = await getContentWorkflowRequest(contentId);
      setSelectedDetails(details);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load content details"));
    }
  };

  const handleInspectContent = async (contentId: string) => {
    setError(null);
    try {
      const details = await getContentWorkflowRequest(contentId);
      setSelectedDetails(details);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load workflow details"));
    }
  };

  const handleReviewAction = async (
    action: "approve" | "reject" | "revision"
  ) => {
    if (!selectedApproval) return;
    if (action !== "approve" && feedback.trim().length < 3) {
      setError(
        "Please provide at least 3 characters of feedback when rejecting or requesting revisions."
      );
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (action === "approve") {
        await approveContentRequest(
          selectedApproval._id,
          feedback.trim() || undefined
        );
        setSuccess("Content approved and unlocked for scheduling.");
      } else if (action === "reject") {
        await rejectContentRequest(selectedApproval._id, feedback.trim());
        setSuccess("Content rejected with reviewer feedback.");
      } else {
        await requestRevisionRequest(selectedApproval._id, feedback.trim());
        setSuccess("Revision requested from author.");
      }
      setFeedback("");
      await loadAll();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to process approval action"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitDraft = async (contentId: string) => {
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await submitForApprovalRequest(contentId);
      setSuccess("Content submitted for editorial approval.");
      await loadAll();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to submit content"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleResubmit = async (approvalId: string) => {
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await resubmitApprovalRequest(approvalId);
      setSuccess("Revised content resubmitted for approval.");
      await loadAll();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to resubmit content"));
    } finally {
      setActionLoading(false);
    }
  };

  const submittableContent = workspaceContent.filter(
    (c) =>
      c.status === "DRAFT" ||
      c.status === "REJECTED" ||
      c.status === "REVISION_REQUESTED"
  );

  const selectedSubmittedById = selectedApproval
    ? typeof selectedApproval.submittedBy === "string"
      ? selectedApproval.submittedBy
      : selectedApproval.submittedBy._id
    : null;
  const selectedAuthorId = selectedDetails?.content.authorId
    ? typeof selectedDetails.content.authorId === "string"
      ? selectedDetails.content.authorId
      : selectedDetails.content.authorId._id
    : null;
  const isSelfAuthored =
    Boolean(user?.id) &&
    (selectedSubmittedById === user?.id || selectedAuthorId === user?.id);

  return (
    <AppLayout title="Approval Center">
      <div className="space-y-6">
        {error ? <Alert type="error" message={error} /> : null}
        {success ? <Alert type="success" message={success} /> : null}

        <div className="flex flex-wrap gap-2 rounded-2xl border border-hairline bg-white p-2 shadow-[0_2px_12px_rgba(24,24,27,0.03)]">
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === "pending"
                ? "border-terracotta-200 bg-peach text-terracotta-600"
                : "border-transparent text-ink-600 hover:bg-ivory hover:text-ink-900"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Pending Queue
            <span className="rounded-full bg-ivory px-1.5 py-0.5 text-[10px] text-ink-700">
              {pending.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("submit")}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === "submit"
                ? "border-terracotta-200 bg-peach text-terracotta-600"
                : "border-transparent text-ink-600 hover:bg-ivory hover:text-ink-900"
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            Submit / Revise Drafts
            <span className="rounded-full bg-ivory px-1.5 py-0.5 text-[10px] text-ink-700">
              {submittableContent.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("history")}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === "history"
                ? "border-terracotta-200 bg-peach text-terracotta-600"
                : "border-transparent text-ink-600 hover:bg-ivory hover:text-ink-900"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Workflow History ({historyLogs.length})
          </button>
        </div>

        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-500">
            Loading approval queues and workflow history...
          </Card>
        ) : tab === "pending" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {pending.length === 0 ? (
                <Card className="py-10 text-center text-sm text-ink-500">
                  No content items are currently awaiting approval.
                </Card>
              ) : (
                pending.map((item) => {
                  const content =
                    typeof item.contentId === "string" ? null : item.contentId;
                  const submitter =
                    typeof item.submittedBy === "string"
                      ? null
                      : item.submittedBy;
                  const active = selectedApproval?._id === item._id;

                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => void handleSelectApproval(item)}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        active
                          ? "border-terracotta-200 bg-peach/70 shadow-sm"
                          : "border-hairline bg-white hover:bg-ivory"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-ink-900">
                          {content?.seoTitle ||
                            content?.title ||
                            `${content?.platform || "Content"} Draft`}
                        </p>
                        <Badge variant="accent">
                          {content?.platform || "POST"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-500">
                        Submitted by{" "}
                        {submitter
                          ? `${submitter.firstName} ${submitter.lastName}`
                          : "Workspace Member"}{" "}
                        • v{item.version}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        {formatShortDate(item.submittedAt)}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            <div className="space-y-5 lg:col-span-8">
              {selectedApproval && selectedDetails ? (
                <>
                  <ContentWorkflowPanel details={selectedDetails} />

                  <Card className="space-y-4">
                    <h3 className="font-serif text-base font-medium text-ink-900">
                      Editorial Review Decision
                    </h3>

                    {!canReview ? (
                      <p className="text-xs text-ink-500">
                        Only Marketing Managers or Workspace Admins can approve
                        or reject submitted content.
                      </p>
                    ) : isSelfAuthored ? (
                      <Alert
                        type="info"
                        message="Self-approval is disabled: another Marketing Manager or Admin must review content you authored or submitted."
                      />
                    ) : (
                      <>
                        <Textarea
                          label="Reviewer Feedback (required for Reject or Request Revisions)"
                          rows={3}
                          placeholder="Provide actionable editorial feedback or approval notes..."
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                        />

                        <div className="flex flex-wrap gap-2.5">
                          <Button
                            type="button"
                            variant="primary"
                            isLoading={actionLoading}
                            onClick={() => void handleReviewAction("approve")}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            isLoading={actionLoading}
                            onClick={() => void handleReviewAction("revision")}
                          >
                            <RotateCcw className="h-4 w-4" />
                            Request Revisions
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            isLoading={actionLoading}
                            onClick={() => void handleReviewAction("reject")}
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                        </div>
                      </>
                    )}
                  </Card>
                </>
              ) : (
                <Card className="py-12 text-center text-sm text-ink-500">
                  Select an approval request to inspect content details and
                  workflow history.
                </Card>
              )}
            </div>
          </div>
        ) : tab === "submit" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-6">
              {submittableContent.length === 0 ? (
                <Card className="py-10 text-center text-sm text-ink-500">
                  No drafts or revision-requested items available. Create drafts
                  in the Campaigns & AI Studio page.
                </Card>
              ) : (
                submittableContent.map((item) => (
                  <Card key={item._id} className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-ink-900">
                            {item.seoTitle ||
                              item.title ||
                              `${item.platform} Draft`}
                          </h4>
                          <Badge variant="accent">{item.platform}</Badge>
                          <Badge variant={statusBadgeVariant(item.status)}>
                            {item.status}
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-ink-600">
                          {item.body}
                        </p>
                      </div>
                    </div>

                    {item.lastFeedback ? (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                        <span className="font-semibold">Feedback: </span>
                        {item.lastFeedback}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5">
                      <button
                        type="button"
                        onClick={() => void handleInspectContent(item._id)}
                        className="text-xs font-medium text-terracotta-500 hover:underline"
                      >
                        Inspect Workflow History
                      </button>

                      {item.latestApprovalId &&
                      (item.status === "REJECTED" ||
                        item.status === "REVISION_REQUESTED") ? (
                        <Button
                          size="sm"
                          variant="accent"
                          isLoading={actionLoading}
                          onClick={() =>
                            void handleResubmit(item.latestApprovalId!)
                          }
                        >
                          <Send className="h-3.5 w-3.5" />
                          Resubmit for Approval
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="accent"
                          isLoading={actionLoading}
                          onClick={() => void handleSubmitDraft(item._id)}
                        >
                          <Send className="h-3.5 w-3.5" />
                          Submit for Approval
                        </Button>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>

            <div className="lg:col-span-6">
              {selectedDetails ? (
                <ContentWorkflowPanel details={selectedDetails} />
              ) : (
                <Card className="py-12 text-center text-sm text-ink-500">
                  Click “Inspect Workflow History” on any draft to view full
                  feedback and lifecycle events.
                </Card>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-3 lg:col-span-6">
              <h3 className="font-serif text-base font-medium text-ink-900">
                Approval Records ({historyApprovals.length})
              </h3>
              {historyApprovals.length === 0 ? (
                <p className="text-xs text-ink-500">No approval records yet.</p>
              ) : (
                <div className="divide-y divide-hairline">
                  {historyApprovals.map((app) => {
                    const content =
                      typeof app.contentId === "string" ? null : app.contentId;
                    return (
                      <div key={app._id} className="space-y-1 py-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink-900">
                            {content?.title || content?.platform || "Content"} (v
                            {app.version})
                          </span>
                          <Badge variant={statusBadgeVariant(app.status)}>
                            {app.status}
                          </Badge>
                        </div>
                        {app.feedback ? (
                          <p className="text-ink-600">“{app.feedback}”</p>
                        ) : null}
                        <p className="text-[11px] text-ink-400">
                          Submitted {formatShortDate(app.submittedAt)}
                          {app.reviewedAt
                            ? ` • Reviewed ${formatShortDate(app.reviewedAt)}`
                            : ""}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="space-y-3 lg:col-span-6">
              <h3 className="font-serif text-base font-medium text-ink-900">
                Workspace Audit Log ({historyLogs.length})
              </h3>
              {historyLogs.length === 0 ? (
                <p className="text-xs text-ink-500">
                  No workflow transitions logged yet.
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {historyLogs.map((entry) => {
                    const content =
                      typeof entry.contentId === "string"
                        ? null
                        : entry.contentId;
                    return (
                      <div key={entry._id} className="space-y-0.5 py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink-900">
                            {entry.action} —{" "}
                            {content?.title || content?.platform || "Item"}
                          </span>
                          <span className="text-[11px] text-ink-400">
                            {formatShortDate(entry.createdAt)}
                          </span>
                        </div>
                        <p className="text-ink-600">
                          {entry.fromStatus ? `${entry.fromStatus} → ` : ""}
                          {entry.toStatus}
                        </p>
                        {entry.note ? (
                          <p className="text-ink-500">{entry.note}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
