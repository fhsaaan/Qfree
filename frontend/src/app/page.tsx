"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight, BookOpen, Cpu, MessageSquareCode, Layers } from "lucide-react";
import { WaveMotif } from "@/components/ui/WaveMotif";
import { CircuitThumbnail } from "@/components/ui/CircuitThumbnail";

const emptySubscribe = () => () => {};
const getSignedInSnapshot = () =>
  typeof window !== "undefined" && Boolean(localStorage.getItem("token"));

export default function LandingPage() {
  const isSignedIn = useSyncExternalStore(
    emptySubscribe,
    getSignedInSnapshot,
    () => false
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#E6E9EC] text-[#0D1B2A]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#D5DBE1]">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-xl font-bold tracking-tight text-[#0D1B2A]">
              qFREE
            </Link>
            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-5">
              <Link href="/overview" className="text-sm font-medium text-[#475569] hover:text-[#0D1B2A]">
                Platform overview
              </Link>
              <Link href="/dashboard/learn" className="text-sm font-medium text-[#475569] hover:text-[#0D1B2A]">
                Curriculum
              </Link>
              <Link href="/lab" className="text-sm font-medium text-[#475569] hover:text-[#0D1B2A]">
                Circuit Lab
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {isSignedIn ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="px-3 py-2 text-sm font-semibold text-[#0D1B2A] hover:text-[#1A73E8]"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  className="px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10">
          <div className="relative overflow-hidden rounded-2xl bg-[#0D1B2A] text-white border border-[#233B54] p-8 sm:p-12 lg:p-14">
            <WaveMotif
              variant="hero"
              className="hidden md:block absolute right-0 bottom-0 h-full w-[420px] opacity-95"
            />
            <div className="relative z-10 max-w-2xl flex flex-col gap-5">
              <span className="label-caps text-[#2BC48A]">
                Interactive quantum computing workspace
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                Learn quantum algorithms and test circuits in one workspace
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Follow 16 structured modules from complex numbers to variational algorithms, build circuits visually or in OpenQASM 3.0, and run them on Qiskit Aer, Cirq, and PennyLane.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/dashboard/learn"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
                >
                  <span>Start learning</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/lab"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/25 text-white text-sm font-semibold transition-colors"
                >
                  <span>Try the Circuit Lab</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-[#2BC48A] hover:underline"
                >
                  <span>{isSignedIn ? "Return to dashboard" : "Continue as guest"}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-[#0D1B2A]">16-module curriculum</h2>
              <p className="text-sm text-[#475569] leading-relaxed flex-1">
                91 structured lessons covering linear algebra, single-qubit and multi-qubit gates, Grover, QFT, Shor, VQE, QAOA, and error correction with KaTeX math and checkpoint quizzes.
              </p>
              <Link href="/dashboard/learn" className="text-sm font-semibold text-[#1A73E8] hover:underline">
                Browse modules →
              </Link>
            </div>

            <div className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E9F9F2] text-[#126345] flex items-center justify-center">
                <Cpu className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-[#0D1B2A]">Visual & OpenQASM editor</h2>
              <p className="text-sm text-[#475569] leading-relaxed flex-1">
                Place gates by drag-and-drop or keyboard controls, inspect statevectors and measurement probabilities across Qiskit, Cirq, and PennyLane, and verify challenge solutions.
              </p>
              <div className="pt-1 flex items-center justify-between gap-3">
                <CircuitThumbnail
                  qubits={2}
                  name="Bell pair preview"
                  gates={[
                    { id: "h", type: "H", qubit: 0, step: 0 },
                    { id: "cx", type: "CNOT", qubit: 0, target: 1, step: 1 },
                  ]}
                />
                <Link href="/lab" className="text-sm font-semibold text-[#1A73E8] hover:underline">
                  Open Circuit Lab →
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center">
                <MessageSquareCode className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-[#0D1B2A]">AI Tutor & challenges</h2>
              <p className="text-sm text-[#475569] leading-relaxed flex-1">
                Ask concept or debugging questions in the AI Tutor, test your circuits against automated fidelity grading, and track study progress across sessions.
              </p>
              <div className="flex items-center gap-4">
                <Link href="/dashboard/challenges" className="text-sm font-semibold text-[#1A73E8] hover:underline">
                  Challenges →
                </Link>
                <Link href="/overview" className="text-sm font-medium text-[#475569] hover:text-[#0D1B2A] inline-flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Overview</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
