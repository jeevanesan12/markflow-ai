import React from "react";
import { Badge } from "../common/Badge";
import { Card } from "../common/Card";

export interface ActivityItem {
  id: string;
  campaign: string;
  channel: string;
  status: "Draft" | "Pending Approval" | "Scheduled" | "Published";
  updatedAt: string;
}

const statusVariantMap: Record<
  ActivityItem["status"],
  "default" | "warning" | "accent" | "success"
> = {
  Draft: "default",
  "Pending Approval": "warning",
  Scheduled: "accent",
  Published: "success"
};

interface RecentActivityListProps {
  items: ActivityItem[];
  isSample?: boolean;
}

export const RecentActivityList: React.FC<RecentActivityListProps> = ({
  items,
  isSample = true
}) => {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink-900">
            Recent Campaign Activity
          </h2>
          <p className="text-xs text-ink-500">
            {isSample
              ? "Preview of upcoming campaign feed"
              : "Latest workspace campaigns and drafts"}
          </p>
        </div>
        {isSample ? <Badge variant="default">Sample Data</Badge> : <Badge variant="accent">Live</Badge>}
      </div>

      <div className="divide-y divide-hairline">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-900">
                {item.campaign}
              </p>
              <p className="text-xs text-ink-500">
                {item.channel} • {item.updatedAt}
              </p>
            </div>
            <Badge variant={statusVariantMap[item.status]}>{item.status}</Badge>
          </div>
        ))}
      </div>
    </Card>
  );
};
