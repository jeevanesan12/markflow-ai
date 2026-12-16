import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = "" }) => {
  return (
    <div
      className={`rounded-2xl border border-hairline bg-white p-5 shadow-[0_2px_12px_rgba(24,24,27,0.03)] ${className}`}
    >
      {children}
    </div>
  );
};
