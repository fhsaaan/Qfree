import React from "react";

interface PageHeadingProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function PageHeading({ title, subtitle, action }: PageHeadingProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <h1 className="text-[32px] sm:text-[34px] font-bold tracking-tight leading-[1.15] text-[#0D1B2A]">
          {title}
        </h1>
        {subtitle && <p className="text-base text-[#475569] mt-1.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
