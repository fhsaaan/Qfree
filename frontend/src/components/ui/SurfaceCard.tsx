import React from "react";
import { cn } from "@/lib/utils";

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "white" | "navy" | "tint";
  padding?: "none" | "sm" | "md" | "lg";
}

export function SurfaceCard({
  variant = "white",
  padding = "md",
  className,
  children,
  ...props
}: SurfaceCardProps) {
  const variantStyles = {
    white: "bg-white border border-[#D5DBE1] text-[#0D1B2A]",
    navy: "bg-[#0D1B2A] border border-[#233B54] text-white",
    tint: "bg-[#EBF3FE] border border-[#BFD8FA] text-[#0D1B2A]",
  }[variant];

  const padStyles = {
    none: "",
    sm: "p-4",
    md: "p-5",
    lg: "p-6",
  }[padding];

  return (
    <div className={cn("rounded-xl", variantStyles, padStyles, className)} {...props}>
      {children}
    </div>
  );
}
