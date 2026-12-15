"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Play, Trophy } from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore } from "@/store/circuit";
import { CHALLENGE_BY_MODULE } from "@/lib/challenges";
import { CURRICULUM_MODULES } from "@/lib/curriculum-meta";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { ProgressBar } from "@/components/ui/ProgressIndicators";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";

interface LessonRowItem {
  id: string;
  title: string;
  duration: string;
}

export function ModuleLessonsClient({
  moduleId,
  moduleTitle,
  lessons,
}: {
  moduleId: string;
  moduleTitle: string;
  lessons: LessonRowItem[];
}) {
  const router = useRouter();
  const { moduleProgress } = useUserStore();
  const { gates, clearCircuit, setQubits, loadGates, setActiveChallenge } = useCircuitStore();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const prog = moduleProgress[moduleId];
  const isModuleDone = Boolean(prog?.isCompleted);
  const completedSet = new Set(prog?.completedLessons || []);
  const modMeta = CURRICULUM_MODULES.find((m) => m.id === moduleId);
  const completedCount = isModuleDone
    ? lessons.length
    : lessons.filter((l) => completedSet.has(l.id)).length;

  const nextLesson =
    lessons.find((l) => !isModuleDone && !completedSet.has(l.id)) || lessons[0];

  const linkedChallenge = CHALLENGE_BY_MODULE[moduleId];

  const launchLinkedChallenge = () => {
    if (!linkedChallenge) return;
    clearCircuit();
    setQubits(linkedChallenge.starterQubits);
    setActiveChallenge({
      id: linkedChallenge.id,
      title: linkedChallenge.title,
      objective: linkedChallenge.objective,
      xp: linkedChallenge.xp,
    });
    if (linkedChallenge.starterGates.length > 0) {
      loadGates(linkedChallenge.starterGates);
    }
    router.push("/dashboard/lab");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <div>
        <Link
          href="/dashboard/learn"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A73E8] hover:underline mb-3"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to curriculum</span>
        </Link>
        <PageHeading
          title={moduleTitle.replace(/^#\s*/, "")}
          subtitle={modMeta?.description}
          action={
            nextLesson ? (
              <Link
                href={`/dashboard/learn/${moduleId}/${nextLesson.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
              >
                <span>{completedCount === 0 ? "Start lesson 1" : isModuleDone ? "Review module" : "Continue next lesson"}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : null
          }
        />
      </div>

      {/* Progress Summary */}
      <SurfaceCard variant="white" padding="md" className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-[#0D1B2A]">
            {completedCount} of {lessons.length} lessons completed
          </span>
          {isModuleDone && <StatusBadge tone="success" label="Module completed" />}
        </div>
        <ProgressBar value={completedCount} max={lessons.length} label={`${moduleTitle} completion`} />
      </SurfaceCard>

      {/* Numbered Lesson List */}
      <SurfaceCard variant="white" padding="none" className="divide-y divide-[#E6E9EC] overflow-hidden">
        {lessons.map((lesson, idx) => {
          const isDone = isModuleDone || completedSet.has(lesson.id);
          const isNext = !isDone && nextLesson?.id === lesson.id;

          return (
            <Link
              key={lesson.id}
              href={`/dashboard/learn/${moduleId}/${lesson.id}`}
              className={`flex items-center justify-between gap-4 px-5 py-4 transition-colors ${
                isNext ? "bg-[#EBF3FE] hover:bg-[#DCEBFC]" : "hover:bg-[#F8FAFC]"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                    isDone
                      ? "bg-[#E9F9F2] text-[#126345]"
                      : isNext
                      ? "bg-[#1A73E8] text-white"
                      : "bg-[#E6E9EC] text-[#475569]"
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : String(idx + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#0D1B2A] truncate">
                    {lesson.title}
                  </h2>
                  {lesson.duration && (
                    <p className="text-xs text-[#475569] mt-0.5">{lesson.duration}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {isDone ? (
                  <StatusBadge tone="success" label="Completed" />
                ) : isNext ? (
                  <StatusBadge tone="info" label="Next" showIcon={false} />
                ) : null}
                <span className="w-8 h-8 rounded-full border border-[#D5DBE1] bg-white flex items-center justify-center text-[#0D1B2A]">
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </SurfaceCard>

      {/* Contextual Challenge Handoff Card */}
      {linkedChallenge && (
        <SurfaceCard variant="tint" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-white border border-[#BFD8FA] text-[#1A73E8] flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0D1B2A]">
                Practice challenge: {linkedChallenge.title}
              </h3>
              <p className="text-xs text-[#475569] mt-0.5">{linkedChallenge.objective}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (gates.length > 0) {
                setConfirmOpen(true);
              } else {
                launchLinkedChallenge();
              }
            }}
            className="px-4 py-2 rounded-lg bg-white border border-[#1A73E8] text-[#1A73E8] hover:bg-[#1A73E8] hover:text-white text-sm font-semibold transition-colors shrink-0"
          >
            Try {linkedChallenge.title} challenge
          </button>
        </SurfaceCard>
      )}

      <AccessibleDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Replace current circuit?"
        description="Your Circuit Lab canvas contains unsaved gates."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              Keep my draft
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                launchLinkedChallenge();
              }}
              className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2]"
            >
              Load challenge
            </button>
          </>
        }
      >
        <p className="text-sm text-[#475569]">
          Loading {linkedChallenge?.title} will replace the {gates.length} gate(s) currently on your canvas.
        </p>
      </AccessibleDialog>
    </div>
  );
}
