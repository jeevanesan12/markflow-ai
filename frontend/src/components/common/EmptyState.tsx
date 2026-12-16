import React from "react";
import { LucideIcon } from "lucide-react";
import { Badge } from "./Badge";
import { Card } from "./Card";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  phaseBadge?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  phaseBadge,
  action
}) => {
  return (
    <Card className="flex flex-col items-center justify-center py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-terracotta-200 bg-peach text-terracotta-500">
        <Icon className="h-5 w-5" />
      </div>
      {phaseBadge ? (
        <Badge variant="accent" className="mb-3">
          {phaseBadge}
        </Badge>
      ) : null}
      <h2 className="font-serif text-xl font-medium text-ink-900">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-ink-500">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
};
