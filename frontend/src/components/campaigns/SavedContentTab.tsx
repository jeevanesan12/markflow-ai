import React, { useState } from "react";
import { Pencil, Save, Send, Trash2, X } from "lucide-react";
import { submitForApprovalRequest } from "../../services/approval.service";
import {
  deleteContentRequest,
  updateContentRequest
} from "../../services/content.service";
import { ContentItem, ContentPlatform } from "../../types";
import {
  extractApiErrorMessage,
  formatShortDate
} from "../../utils/formatters";
import { Alert } from "../common/Alert";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Card } from "../common/Card";
import { statusBadgeVariant } from "../common/ContentWorkflowPanel";
import { Input } from "../common/Input";
import { Textarea } from "../common/Textarea";

interface SavedContentTabProps {
  items: ContentItem[];
  canDelete: boolean;
  onContentChanged: () => Promise<void>;
}

const FILTER_OPTIONS: Array<"ALL" | ContentPlatform> = [
  "ALL",
  "LINKEDIN",
  "INSTAGRAM",
  "FACEBOOK",
  "BLOG",
  "PROMO"
];

export const SavedContentTab: React.FC<SavedContentTabProps> = ({
  items,
  canDelete,
  onContentChanged
}) => {
  const [filter, setFilter] = useState<"ALL" | ContentPlatform>("ALL");
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editCta, setEditCta] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const visibleItems =
    filter === "ALL" ? items : items.filter((i) => i.platform === filter);

  const startEdit = (item: ContentItem) => {
    setEditing(item);
    setEditTitle(item.seoTitle || item.title || "");
    setEditBody(item.body);
    setEditCta(item.cta || "");
    setEditImageUrl(item.imageUrl || "");
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await updateContentRequest(editing._id, {
        title: editTitle.trim(),
        body: editBody,
        cta: editCta.trim(),
        imageUrl: editImageUrl.trim()
      });
      setEditing(null);
      setSuccess("Saved content draft updated.");
      await onContentChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to update content"));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForApproval = async (id: string) => {
    setSubmittingId(id);
    setError(null);
    setSuccess(null);
    try {
      await submitForApprovalRequest(id);
      setSuccess("Content submitted to Approval Center.");
      await onContentChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to submit for approval"));
    } finally {
      setSubmittingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this saved draft from MongoDB?")) return;
    setError(null);
    try {
      await deleteContentRequest(id);
      if (editing?._id === id) setEditing(null);
      await onContentChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to delete content"));
    }
  };

  return (
    <div className="space-y-4">
      {error ? <Alert type="error" message={error} /> : null}
      {success ? <Alert type="success" message={success} /> : null}

      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setFilter(opt)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filter === opt
                ? "border-terracotta-200 bg-peach text-terracotta-600"
                : "border-hairline bg-white text-ink-600 hover:bg-ivory"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {editing ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-medium text-ink-900">
              Edit Saved {editing.platform} Draft
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg p-1 text-ink-500 hover:bg-ivory"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <Input
            label="Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Textarea
            label="Body"
            rows={7}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
          />
          <Input
            label="CTA"
            value={editCta}
            onChange={(e) => setEditCta(e.target.value)}
          />
          <Input
            label="Optional Image URL (https://...)"
            type="url"
            placeholder="https://example.com/banner.jpg"
            value={editImageUrl}
            onChange={(e) => setEditImageUrl(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleSave()}
              isLoading={saving}
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </Card>
      ) : null}

      {visibleItems.length === 0 ? (
        <Card className="py-10 text-center text-sm text-ink-500">
          No saved content drafts found for this filter yet.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleItems.map((item) => {
            const submittable =
              item.status === "DRAFT" ||
              item.status === "REJECTED" ||
              item.status === "REVISION_REQUESTED";

            return (
              <Card
                key={item._id}
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent">{item.platform}</Badge>
                      <Badge variant={statusBadgeVariant(item.status)}>
                        {item.status}
                      </Badge>
                      <Badge variant="default">{item.language}</Badge>
                    </div>
                    <span className="text-xs text-ink-400">
                      {formatShortDate(item.updatedAt)}
                    </span>
                  </div>
                  <h4 className="font-semibold text-ink-900">
                    {item.seoTitle || item.title || `${item.platform} Draft`}
                  </h4>
                  <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-ink-600">
                    {item.body}
                  </p>
                  {item.lastFeedback ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                      Feedback: {item.lastFeedback}
                    </p>
                  ) : null}
                  {item.externalPostUrl ? (
                    <a
                      href={item.externalPostUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-terracotta-500 hover:underline"
                    >
                      View Published Post ({item.publishedProvider || "External"}) ↗
                    </a>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs text-ink-500">
                  <span>{item.wordCount || 0} words</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {submittable ? (
                      <Button
                        variant="accent"
                        size="sm"
                        isLoading={submittingId === item._id}
                        onClick={() => void handleSubmitForApproval(item._id)}
                      >
                        <Send className="h-3 w-3" />
                        Submit
                      </Button>
                    ) : null}
                    {item.status !== "PUBLISHED" &&
                    item.status !== "IN_REVIEW" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => startEdit(item)}
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </Button>
                    ) : null}
                    {canDelete ? (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => void handleDelete(item._id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
