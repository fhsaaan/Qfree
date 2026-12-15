"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trophy, ArrowRight } from "lucide-react";
import { useCircuitStore } from "@/store/circuit";
import { useUserStore } from "@/store/user";
import { CHALLENGES, type QuantumChallenge } from "@/lib/challenges";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge, type BadgeTone } from "@/components/ui/StatusBadge";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";

const DIFFICULTY_TONE: Record<QuantumChallenge["difficulty"], BadgeTone> = {
  Beginner: "success",
  Intermediate: "info",
  Advanced: "warning",
};

export default function ChallengesPage() {
  const router = useRouter();
  const { gates, setQubits, loadGates, clearCircuit, setActiveChallenge } = useCircuitStore();
  const { completedChallenges } = useUserStore();
  const [pendingChallenge, setPendingChallenge] = useState<QuantumChallenge | null>(null);

  const launchChallenge = (challenge: QuantumChallenge) => {
    clearCircuit();
    setQubits(challenge.starterQubits);
    setActiveChallenge({
      id: challenge.id,
      title: challenge.title,
      objective: challenge.objective,
      xp: challenge.xp,
    });
    if (challenge.starterGates.length > 0) {
      loadGates(challenge.starterGates);
    }
    router.push("/dashboard/lab");
  };

  const handleSelectChallenge = (challenge: QuantumChallenge) => {
    if (gates.length > 0) {
      setPendingChallenge(challenge);
    } else {
      launchChallenge(challenge);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Challenges"
        subtitle="Test your circuit design skills against automated statevector and fidelity graders."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {CHALLENGES.map((challenge) => {
          const isCompleted = completedChallenges.includes(challenge.id);

          return (
            <SurfaceCard
              key={challenge.id}
              variant={isCompleted ? "white" : "white"}
              padding="lg"
              className="flex flex-col gap-4 justify-between"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#0D1B2A]">{challenge.title}</h2>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <StatusBadge
                          tone={DIFFICULTY_TONE[challenge.difficulty]}
                          label={challenge.difficulty}
                          showIcon={false}
                        />
                        {isCompleted && <StatusBadge tone="success" label="Completed" />}
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#D5DBE1] text-xs font-mono font-semibold text-[#0D1B2A] shrink-0">
                    +{challenge.xp} XP
                  </span>
                </div>

                <p className="text-sm text-[#475569] leading-relaxed">{challenge.description}</p>

                <div className="p-3 rounded-lg bg-[#0D1B2A] text-white font-mono text-xs">
                  Objective: {challenge.objective}
                </div>

                <p className="text-xs text-[#475569]">
                  <strong className="text-[#0D1B2A]">Hint:</strong> {challenge.hint}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleSelectChallenge(challenge)}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    isCompleted
                      ? "border border-[#1A73E8] bg-white text-[#1A73E8] hover:bg-[#EBF3FE]"
                      : "bg-[#1A73E8] hover:bg-[#155EC2] text-white"
                  }`}
                >
                  <span>{isCompleted ? "Retry challenge" : "Start challenge"}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </SurfaceCard>
          );
        })}
      </div>

      {/* Unsaved draft protection dialog */}
      <AccessibleDialog
        open={pendingChallenge !== null}
        onClose={() => setPendingChallenge(null)}
        title="Replace current circuit?"
        description="Your Circuit Lab canvas contains unsaved gates."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingChallenge(null)}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              Keep my draft
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingChallenge) {
                  const target = pendingChallenge;
                  setPendingChallenge(null);
                  launchChallenge(target);
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold"
            >
              Load challenge
            </button>
          </>
        }
      >
        <p className="text-sm text-[#475569]">
          Loading <strong className="text-[#0D1B2A]">{pendingChallenge?.title}</strong> will replace
          the {gates.length} {gates.length === 1 ? "gate" : "gates"} currently on your canvas. Save
          your work in the Lab first if you want to keep it.
        </p>
      </AccessibleDialog>
    </div>
  );
}
