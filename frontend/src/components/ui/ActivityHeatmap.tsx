"use client";

import React from "react";
import { useUserStore } from "@/store/user";
import { useHasMounted } from "@/lib/use-has-mounted";

const PLACEHOLDER_CELLS = Array.from({ length: 140 }, (_, index) => index);

export function ActivityHeatmap() {
  const mounted = useHasMounted();
  const activityLog = useUserStore((state) => state.activityLog);

  const days: string[] = [];
  if (mounted) {
    const today = new Date();
    const todayDayOfWeek = today.getDay();
    const totalDays = 19 * 7 + (todayDayOfWeek + 1);

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push(d.toISOString().split("T")[0]);
    }
  }

  return (
    <div className="flex flex-col w-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-base font-semibold text-[#0D1B2A]">Study activity</h3>
        <span className="text-xs text-[#475569]">Last 20 weeks</span>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="grid grid-rows-7 grid-flow-col gap-[3px] min-w-max">
          {!mounted
            ? PLACEHOLDER_CELLS.map((idx) => (
                <div
                  key={`placeholder-${idx}`}
                  className="w-[13px] h-[13px] rounded-[3px] bg-[#E6E9EC]"
                />
              ))
            : days.map((date) => {
            const data = activityLog?.[date] || { active: false, modulesCompleted: 0 };

            let bgClass = "bg-[#E6E9EC]";
            if (data.active) {
              if (data.modulesCompleted === 0) bgClass = "bg-[#2BC48A]/30";
              else if (data.modulesCompleted === 1) bgClass = "bg-[#2BC48A]/55";
              else if (data.modulesCompleted === 2) bgClass = "bg-[#2BC48A]/80";
              else bgClass = "bg-[#2BC48A]";
            }

            return (
              <div
                key={date}
                className={`w-[13px] h-[13px] rounded-[3px] ${bgClass}`}
                title={`${date}: ${data.modulesCompleted} module(s) completed${
                  data.active && data.modulesCompleted === 0 ? " (Active)" : ""
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="flex justify-end items-center gap-1.5 mt-2 text-xs text-[#475569]">
        <span>Less</span>
        <div className="w-[13px] h-[13px] rounded-[3px] bg-[#E6E9EC]" />
        <div className="w-[13px] h-[13px] rounded-[3px] bg-[#2BC48A]/30" />
        <div className="w-[13px] h-[13px] rounded-[3px] bg-[#2BC48A]/55" />
        <div className="w-[13px] h-[13px] rounded-[3px] bg-[#2BC48A]/80" />
        <div className="w-[13px] h-[13px] rounded-[3px] bg-[#2BC48A]" />
        <span>More</span>
      </div>
    </div>
  );
}
