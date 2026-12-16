import React from "react";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
  id,
  className = "",
  rows = 3,
  ...props
}) => {
  const textareaId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={textareaId}
          className="block text-xs font-medium text-ink-700"
        >
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition-colors focus:outline-none focus:ring-2 focus:ring-terracotta-500/20 ${
          error
            ? "border-red-400 focus:border-red-500"
            : "border-hairline focus:border-terracotta-500"
        } ${className}`}
        {...props}
      />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {!error && helperText ? (
        <p className="text-xs text-ink-500">{helperText}</p>
      ) : null}
    </div>
  );
};
