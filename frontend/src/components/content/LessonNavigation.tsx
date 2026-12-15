"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Trophy } from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore } from "@/store/circuit";
import { CHALLENGE_BY_MODULE } from "@/lib/challenges";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";

interface LessonNavigationProps {
  moduleId: string;
  lessonId: string;
  prevLessonId?: string;
  nextLessonId?: string;
}

const emptySubscribe = () => () => {};

export function LessonNavigation({
  moduleId,
  lessonId,
  prevLessonId,
  nextLessonId,
}: LessonNavigationProps) {
  const router = useRouter();
  const { completeLesson, completeModule, moduleProgress } = useUserStore();
  const { gates, clearCircuit, setQubits, loadGates, setActiveChallenge } = useCircuitStore();
  const [confirmChallengeOpen, setConfirmChallengeOpen] = useState(false);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const progress = moduleProgress[moduleId];
  const isCompleted =
    Boolean(progress?.isCompleted) || Boolean(progress?.completedLessons.includes(lessonId));
  const linkedChallenge = CHALLENGE_BY_MODULE[moduleId];

  const handleComplete = () => {
    completeLesson(moduleId, lessonId);

    if (!nextLessonId) {
      completeModule(moduleId);
      router.push(`/dashboard/learn/${moduleId}`);
    } else {
      router.push(`/dashboard/learn/${moduleId}/${nextLessonId}`);
    }
  };

  const launchChallenge = () => {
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

  if (!isClient) return <div className="h-20" />;

  return (
    <div className="mt-10 pt-6 border-t border-[#E6E9EC] flex flex-col gap-5">
      {linkedChallenge && (
        <div className="p-4 rounded-xl bg-[#EBF3FE] border border-[#BFD8FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Trophy className="w-4 h-4 text-[#1A73E8] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#0D1B2A]">
                Apply this in the lab: {linkedChallenge.title}
              </p>
              <p className="text-xs text-[#475569]">{linkedChallenge.objective}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (gates.length > 0) {
                setConfirmChallengeOpen(true);
              } else {
                launchChallenge();
              }
            }}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#1A73E8] text-[#1A73E8] hover:bg-[#1A73E8] hover:text-white text-xs font-semibold transition-colors shrink-0"
          >
            Try the {linkedChallenge.title} challenge
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          {prevLessonId ? (
            <Link
              href={`/dashboard/learn/${moduleId}/${prevLessonId}`}
              className="px-4 py-2.5 rounded-lg border border-[#D5DBE1] bg-white hover:bg-[#F8FAFC] transition-colors inline-flex items-center justify-center gap-2 text-[#0D1B2A] text-sm font-semibold"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
          ) : (
            <Link
              href={`/dashboard/learn/${moduleId}`}
              className="px-4 py-2.5 rounded-lg border border-[#D5DBE1] bg-white hover:bg-[#F8FAFC] transition-colors inline-flex items-center justify-center gap-2 text-[#0D1B2A] text-sm font-semibold"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Module overview</span>
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleComplete}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
              isCompleted
                ? "bg-[#E9F9F2] text-[#126345] border border-[#B6EBD4] hover:bg-[#D9F4E8]"
                : "bg-[#1A73E8] text-white hover:bg-[#155EC2]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{isCompleted ? "Completed" : "Mark complete"}</span>
          </button>

          {nextLessonId && (
            <Link
              href={`/dashboard/learn/${moduleId}/${nextLessonId}`}
              className="px-4 py-2.5 rounded-lg border border-[#D5DBE1] bg-white hover:bg-[#F8FAFC] transition-colors inline-flex items-center justify-center gap-2 text-[#0D1B2A] text-sm font-semibold"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <AccessibleDialog
        open={confirmChallengeOpen}
        onClose={() => setConfirmChallengeOpen(false)}
        title="Replace current circuit?"
        description="Your Circuit Lab canvas contains unsaved gates."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmChallengeOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              Keep my draft
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmChallengeOpen(false);
                launchChallenge();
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
