import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface InlineAlertProps {
  tone: "error" | "success" | "info" | "warning";
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function InlineAlert({
  tone,
  title,
  message,
  onDismiss,
  className,
}: InlineAlertProps) {
  const styles = {
    error: "bg-[#FEF2F2] border-[#F8C9C6] text-[#B42318]",
    success: "bg-[#E9F9F2] border-[#B6EBD4] text-[#126345]",
    info: "bg-[#EBF3FE] border-[#BFD8FA] text-[#1A73E8]",
    warning: "bg-[#FEF7E6] border-[#F7DF9C] text-[#925700]",
  }[tone];

  const Icon = tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 p-3.5 rounded-xl border text-sm",
        styles,
        className
      )}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold text-sm">{title}</p>}
        <p className="text-sm leading-relaxed">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "p-8 rounded-xl bg-white border border-dashed border-[#CBD5E1] flex flex-col items-center justify-center text-center",
        className
      )}
    >
      {icon && <div className="text-[#475569] mb-3">{icon}</div>}
      <h3 className="text-base font-semibold text-[#0D1B2A]">{title}</h3>
      <p className="text-sm text-[#475569] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
