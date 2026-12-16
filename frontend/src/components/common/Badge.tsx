import React from "react";

interface BadgeProps {
  variant?: "default" | "violet" | "accent" | "success" | "warning" | "danger";
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-ivory text-ink-600 border-hairline",
  violet: "bg-peach text-terracotta-600 border-terracotta-200",
  accent: "bg-peach text-terracotta-600 border-terracotta-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200"
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  children,
  className = ""
}) => {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
