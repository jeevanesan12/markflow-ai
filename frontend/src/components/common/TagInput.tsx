import React, { useState } from "react";
import { Plus, X } from "lucide-react";

interface TagInputProps {
  label: string;
  values: string[];
  onChange: (nextValues: string[]) => void;
  placeholder?: string;
  helperText?: string;
  chipVariant?: "default" | "danger";
}

export const TagInput: React.FC<TagInputProps> = ({
  label,
  values,
  onChange,
  placeholder = "Type value and press Enter",
  helperText,
  chipVariant = "default"
}) => {
  const [draft, setDraft] = useState("");

  const addTag = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (!values.includes(cleaned)) {
      onChange([...values, cleaned]);
    }
    setDraft("");
  };

  const removeTag = (target: string) => {
    onChange(values.filter((item) => item !== target));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag();
    }
  };

  const chipStyle =
    chipVariant === "danger"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-terracotta-200 bg-peach text-terracotta-600";

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-ink-700">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
        />
        <button
          type="button"
          onClick={addTag}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-hairline bg-ivory px-3.5 py-2 text-xs font-medium text-ink-700 hover:bg-sand"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
      {values.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {values.map((item) => (
            <span
              key={item}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${chipStyle}`}
            >
              {item}
              <button
                type="button"
                onClick={() => removeTag(item)}
                aria-label={`Remove ${item}`}
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {helperText ? (
        <p className="text-xs text-ink-500">{helperText}</p>
      ) : null}
    </div>
  );
};
