"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CURRICULUM_MODULES } from "@/lib/curriculum-meta";
import { useUserStore } from "@/store/user";
import { getModuleCompletedCount, getResumeRecommendation } from "@/lib/resume";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { ProgressBar } from "@/components/ui/ProgressIndicators";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function LearnView() {
  const { moduleProgress, lastViewedLesson } = useUserStore();
  const resume = getResumeRecommendation(moduleProgress, lastViewedLesson);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Curriculum"
        subtitle="16 modules (~100 hours) from mathematical foundations to hardware compilation."
        action={
          <Link
            href={resume.href}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
          >
            <span>Continue: {resume.activeModule.numberLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CURRICULUM_MODULES.map((mod) => {
          const prog = moduleProgress[mod.id];
          const doneCount = getModuleCompletedCount(mod, prog);
          const isDone = Boolean(prog?.isCompleted) || doneCount >= mod.lessons;
          const isCurrent = mod.id === resume.activeModule.id && !isDone;
          const modNum = mod.id.replace("m", "");

          return (
            <SurfaceCard
              key={mod.id}
              variant={isCurrent ? "tint" : "white"}
              padding="md"
              className="flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? "bg-[#1A73E8] text-white"
                        : isDone
                        ? "bg-[#2BC48A] text-white"
                        : "bg-[#0D1B2A] text-white"
                    }`}
                  >
                    {modNum}
                  </span>
                  <div className="text-xs text-[#475569] font-medium">
                    <span>{mod.level}</span> · <span>{mod.hours}</span>
                  </div>
                </div>

                {isDone ? (
                  <StatusBadge tone="success" label="Completed" />
                ) : isCurrent ? (
                  <StatusBadge tone="info" label="Current" showIcon={false} />
                ) : null}
              </div>

              <div className="flex-1">
                <h2 className="text-lg font-bold text-[#0D1B2A] leading-snug">
                  {mod.title}
                </h2>
                <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
                  {mod.description}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#E6E9EC]">
                <div className="flex items-center justify-between text-xs text-[#475569]">
                  <span>
                    {doneCount} of {mod.lessons} lessons
                  </span>
                  <span className="font-mono font-semibold text-[#0D1B2A]">
                    {Math.round((doneCount / mod.lessons) * 100)}%
                  </span>
                </div>
                <ProgressBar value={doneCount} max={mod.lessons} label={`${mod.title} progress`} />
                <div className="pt-1">
                  <Link
                    href={isCurrent ? resume.href : `/dashboard/learn/${mod.id}`}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                      isCurrent
                        ? "text-[#1A73E8] hover:underline"
                        : "text-[#0D1B2A] hover:text-[#1A73E8]"
                    }`}
                  >
                    <span>
                      {isCurrent
                        ? "Continue"
                        : isDone
                        ? "Review module"
                        : "Open module"}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
}
