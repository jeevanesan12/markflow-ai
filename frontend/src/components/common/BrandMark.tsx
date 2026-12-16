import React from "react";

interface BrandMarkProps {
  size?: "sm" | "md";
  dark?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = "md",
  dark = false
}) => {
  const dim = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 36 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={dim}
        aria-hidden="true"
      >
        <path
          d="M3 7C6.5 18 11 22 14.5 14C18 6 21.5 6 24.5 14C27.5 22 30.5 18 33 7"
          stroke={dark ? "#FFFFFF" : "#18181B"}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6 12C9 21 13.5 24 18 15.5C22.5 7 27 21 31 12"
          stroke="#D15B28"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`text-sm font-semibold tracking-[0.22em] uppercase ${
          dark ? "text-white" : "text-ink-900"
        }`}
      >
        MARKFLOW
      </span>
    </div>
  );
};
