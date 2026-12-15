import React from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export type BadgeTone = "success" | "info" | "warning" | "error" | "neutral";

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
  showIcon?: boolean;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, { cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
  success: {
    cls: "bg-[#E9F9F2] text-[#126345] border-[#B6EBD4]",
    Icon: CheckCircle2,
  },
  info: {
    cls: "bg-[#EBF3FE] text-[#1A73E8] border-[#BFD8FA]",
    Icon: Info,
  },
  warning: {
    cls: "bg-[#FEF7E6] text-[#925700] border-[#F7DF9C]",
    Icon: AlertTriangle,
  },
  error: {
    cls: "bg-[#FEF2F2] text-[#B42318] border-[#F8C9C6]",
    Icon: XCircle,
  },
  neutral: {
    cls: "bg-[#E6E9EC] text-[#475569] border-[#D5DBE1]",
    Icon: Clock,
  },
};

export function StatusBadge({ tone, label, showIcon = true, className }: StatusBadgeProps) {
  const { cls, Icon } = TONE_MAP[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold leading-none whitespace-nowrap",
        cls,
        className
      )}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
