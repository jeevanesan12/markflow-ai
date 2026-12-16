import React from "react";
import { AiExecutionMeta } from "../../types";
import { Badge } from "../common/Badge";

export const AiProviderBadge: React.FC<{ meta: AiExecutionMeta | null }> = ({
  meta
}) => {
  if (!meta) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant={meta.isFallback ? "warning" : "success"}>
        {meta.isFallback
          ? `Fallback Mode (${meta.model})`
          : `Groq AI (${meta.model})`}
      </Badge>
      {meta.isFallback && meta.fallbackReason ? (
        <span className="text-xs text-ink-500">{meta.fallbackReason}</span>
      ) : null}
    </div>
  );
};
