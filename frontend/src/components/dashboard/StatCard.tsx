import React from "react";
import { LucideIcon } from "lucide-react";
import { Badge } from "../common/Badge";
import { Card } from "../common/Card";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  helperText?: string;
  isSample?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  helperText,
  isSample = false
}) => {
  return (
    <Card className="flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-terracotta-200/70 bg-peach text-terracotta-500">
          <Icon className="h-4 w-4" />
        </div>
        {isSample ? <Badge variant="default">Sample</Badge> : null}
      </div>

      <div>
        <span className="font-serif text-3xl font-normal tabular-nums text-ink-900">
          {value}
        </span>
        <p className="mt-1 text-xs font-semibold text-ink-700">{label}</p>
        {helperText ? (
          <p className="mt-0.5 text-xs text-ink-500">{helperText}</p>
        ) : null}
      </div>
    </Card>
  );
};
