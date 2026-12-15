"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, Flame, Sparkles, Trophy } from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore, type SavedCircuit } from "@/store/circuit";
import { useHasMounted } from "@/lib/use-has-mounted";
import { CURRICULUM_MODULES } from "@/lib/curriculum-meta";
import { CHALLENGES } from "@/lib/challenges";
import { getModuleCompletedCount, getResumeRecommendation } from "@/lib/resume";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { WaveMotif } from "@/components/ui/WaveMotif";
import { ProgressRing } from "@/components/ui/ProgressIndicators";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CircuitThumbnail } from "@/components/ui/CircuitThumbnail";
import { ActivityHeatmap } from "@/components/ui/ActivityHeatmap";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";
import { EmptyState } from "@/components/ui/Feedback";

export default function DashboardPage() {
  const router = useRouter();
  const mounted = useHasMounted();
  const {
    streakDays: rawStreakDays,
    xp: rawXp,
    level: rawLevel,
    moduleProgress: rawModuleProgress,
    lastViewedLesson: rawLastViewedLesson,
    completedChallenges: rawCompletedChallenges,
  } = useUserStore();
  const { savedCircuits: rawSavedCircuits, loadCircuit, gates, setQubits, loadGates, clearCircuit, setActiveChallenge } =
    useCircuitStore();

  const streakDays = mounted ? rawStreakDays : 1;
  const xp = mounted ? rawXp : 0;
  const level = mounted ? rawLevel : 1;
  const moduleProgress = mounted ? rawModuleProgress : {};
  const lastViewedLesson = mounted ? rawLastViewedLesson : null;
  const completedChallenges = mounted ? rawCompletedChallenges : [];
  const savedCircuits = mounted ? rawSavedCircuits : [];

  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(null);

  const resume = getResumeRecommendation(moduleProgress, lastViewedLesson);
  const recentCircuits = [...savedCircuits]
    .sort((a, b) => (b.accessedAt || b.createdAt) - (a.accessedAt || a.createdAt))
    .slice(0, 3);

  const totalLessonsCompleted = CURRICULUM_MODULES.reduce(
    (sum, mod) => sum + getModuleCompletedCount(mod, moduleProgress[mod.id]),
    0
  );
  const totalCourseLessons = CURRICULUM_MODULES.reduce((sum, mod) => sum + mod.lessons, 0);

  const featuredChallenge =
    CHALLENGES.find((c) => c.id === "bell-state" && !completedChallenges.includes(c.id)) ||
    CHALLENGES.find((c) => !completedChallenges.includes(c.id)) ||
    CHALLENGES[0];

  const launchChallenge = (challengeId: string) => {
    const ch = CHALLENGES.find((c) => c.id === challengeId);
    if (!ch) return;
    clearCircuit();
    setQubits(ch.starterQubits);
    setActiveChallenge({
      id: ch.id,
      title: ch.title,
      objective: ch.objective,
      xp: ch.xp,
    });
    if (ch.starterGates.length > 0) {
      loadGates(ch.starterGates);
    }
    router.push("/dashboard/lab");
  };

  const handleOpenFeaturedChallenge = () => {
    if (gates.length > 0) {
      setPendingChallengeId(featuredChallenge.id);
    } else {
      launchChallenge(featuredChallenge.id);
    }
  };

  const handleOpenSavedCircuit = (circuit: SavedCircuit) => {
    loadCircuit(circuit);
    router.push("/dashboard/lab");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Learning dashboard"
        subtitle={
          resume.isNewLearner
            ? "Start your quantum learning path."
            : "Pick up where you left off."
        }
      />

      {/* Desktop 2/3 + 1/3 layout; Mobile strict single-column priority order */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 items-start">
        {/* 1. Resume Card (Main Top) */}
        <SurfaceCard
          variant="navy"
          padding="lg"
          className="w-full order-1 lg:order-none lg:col-start-1 lg:col-span-8 lg:row-start-1 relative overflow-hidden"
        >
          <WaveMotif
            variant="card"
            className="hidden sm:block absolute right-0 bottom-0 h-full w-64 opacity-90"
          />
          <div className="relative z-10 sm:pr-44 flex flex-col items-start gap-2">
            <span className="label-caps text-[#2BC48A]">
              {resume.activeModule.numberLabel}
            </span>
            <h2 className="text-2xl sm:text-[26px] font-bold leading-snug text-white">
              {resume.activeModule.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              {resume.isCourseCompleted ? resume.nextLessonTitle : `Next: ${resume.nextLessonTitle}`}
            </p>
            <Link
              href={resume.href}
              className="mt-3 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
            >
              <span>{resume.actionLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SurfaceCard>

        {/* 2. Right Column Top: Progress Ring */}
        <SurfaceCard
          variant="white"
          padding="lg"
          className="w-full order-2 lg:order-none lg:col-start-9 lg:col-span-4 lg:row-start-1 flex flex-col items-center text-center gap-3"
        >
          <h2 className="text-base font-semibold text-[#0D1B2A] self-start">
            Module progress
          </h2>
          <ProgressRing
            value={resume.completedInActiveModule}
            max={resume.totalInActiveModule}
            label={`${resume.activeModule.title} progress`}
          />
          <div>
            <p className="text-sm font-semibold text-[#0D1B2A]">
              {resume.completedInActiveModule} of {resume.totalInActiveModule} lessons completed
            </p>
            <p className="text-xs text-[#475569] mt-0.5">
              {resume.activeModule.numberLabel} · {totalLessonsCompleted} of {totalCourseLessons} overall
            </p>
          </div>
        </SurfaceCard>

        {/* 3. Learning Path Sequence */}
        <SurfaceCard
          variant="white"
          padding="lg"
          className="w-full order-3 lg:order-none lg:col-start-1 lg:col-span-8 lg:row-start-2 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#0D1B2A]">Learning path</h2>
            <Link
              href="/dashboard/learn"
              className="text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>All 16 modules</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-[#E6E9EC]">
            {resume.sequenceModules.map((mod) => {
              const prog = moduleProgress[mod.id];
              const doneCount = getModuleCompletedCount(mod, prog);
              const isDone = Boolean(prog?.isCompleted) || doneCount >= mod.lessons;
              const isCurrent = mod.id === resume.activeModule.id && !isDone;
              const modNumber = mod.id.replace("m", "");

              return (
                <Link
                  key={mod.id}
                  href={`/dashboard/learn/${mod.id}`}
                  className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-lg transition-colors ${
                    isCurrent
                      ? "bg-[#EBF3FE] hover:bg-[#DCEBFC]"
                      : "hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                        isDone
                          ? "bg-[#E9F9F2] text-[#126345]"
                          : isCurrent
                          ? "bg-[#1A73E8] text-white"
                          : "bg-[#E6E9EC] text-[#475569]"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : modNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0D1B2A] truncate">
                        {mod.title}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {doneCount} of {mod.lessons} lessons · {mod.hours}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isDone ? (
                      <StatusBadge tone="success" label="Completed" />
                    ) : isCurrent ? (
                      <StatusBadge tone="info" label="Current" showIcon={false} />
                    ) : (
                      <span className="text-xs font-medium text-[#475569]">
                        {mod.level}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </SurfaceCard>

        {/* 4. Right Column Bottom: Challenge Card (Pale Blue) */}
        <SurfaceCard
          variant="tint"
          padding="lg"
          className="w-full order-4 lg:order-none lg:col-start-9 lg:col-span-4 lg:row-start-2 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Challenge</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-[#0D1B2A] border border-[#BFD8FA] text-xs font-semibold font-mono">
              +{featuredChallenge.xp} XP
            </span>
          </div>

          <h2 className="text-lg font-bold text-[#0D1B2A]">{featuredChallenge.title}</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            {featuredChallenge.description}
          </p>

          <div className="pt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={handleOpenFeaturedChallenge}
              className="px-4 py-2 rounded-lg bg-white border border-[#1A73E8] text-[#1A73E8] hover:bg-[#1A73E8] hover:text-white text-sm font-semibold transition-colors"
            >
              Open challenge
            </button>
            <Link
              href="/dashboard/challenges"
              className="text-xs font-semibold text-[#475569] hover:text-[#0D1B2A] hover:underline"
            >
              All challenges
            </Link>
          </div>
        </SurfaceCard>

        {/* 5. Recent Circuits */}
        <SurfaceCard
          variant="white"
          padding="lg"
          className="w-full order-5 lg:order-none lg:col-start-1 lg:col-span-8 lg:row-start-3 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#0D1B2A]">Recent circuits</h2>
            <Link
              href="/dashboard/saved"
              className="text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>Saved circuits</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {recentCircuits.length === 0 ? (
            <EmptyState
              title="No saved circuits yet"
              description="Build a circuit in the lab and save it to reopen it quickly from here."
              action={
                <Link
                  href="/dashboard/lab"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
                >
                  Open Circuit Lab
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col divide-y divide-[#E6E9EC]">
              {recentCircuits.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleOpenSavedCircuit(c)}
                  className="flex items-center justify-between gap-4 py-3 px-2 -mx-2 rounded-lg hover:bg-[#F8FAFC] transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CircuitThumbnail qubits={c.qubits} gates={c.gates} name={c.name} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0D1B2A] truncate">{c.name}</p>
                      <p className="text-xs text-[#475569] mt-0.5 font-mono">
                        {c.qubits} {c.qubits === 1 ? "qubit" : "qubits"} · {c.gates.length}{" "}
                        {c.gates.length === 1 ? "gate" : "gates"}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#1A73E8] shrink-0">
                    Open in Lab →
                  </span>
                </button>
              ))}
            </div>
          )}
        </SurfaceCard>

        {/* 6. Secondary Activity Section */}
        <SurfaceCard
          variant="white"
          padding="lg"
          className="w-full order-6 lg:order-none lg:col-span-12 lg:row-start-4 flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E6E9EC]">
            <div>
              <h2 className="text-base font-semibold text-[#0D1B2A]">Progress summary</h2>
              <p className="text-xs text-[#475569]">
                Your study streak, experience points, and daily activity log
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#D5DBE1] text-xs font-semibold text-[#0D1B2A]">
                <Flame className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                <span>{streakDays}-day streak</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#D5DBE1] text-xs font-semibold text-[#0D1B2A]">
                <Sparkles className="w-4 h-4 text-[#1A73E8]" aria-hidden="true" />
                <span>
                  Level {level} · {xp} XP
                </span>
              </div>
            </div>
          </div>

          <ActivityHeatmap />
        </SurfaceCard>
      </div>

      {/* Unsaved draft protection dialog when opening challenge */}
      <AccessibleDialog
        open={pendingChallengeId !== null}
        onClose={() => setPendingChallengeId(null)}
        title="Replace current circuit?"
        description="Your Circuit Lab canvas currently contains unsaved gates. Opening this challenge will load its starter circuit."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingChallengeId(null)}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC] transition-colors"
            >
              Keep my draft
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingChallengeId) {
                  const id = pendingChallengeId;
                  setPendingChallengeId(null);
                  launchChallenge(id);
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2] transition-colors"
            >
              Load challenge
            </button>
          </>
        }
      >
        <p className="text-sm text-[#475569]">
          You currently have {gates.length} {gates.length === 1 ? "gate" : "gates"} on the wireboard.
          Save your circuit in the Lab first if you want to keep it.
        </p>
      </AccessibleDialog>
    </div>
  );
}
