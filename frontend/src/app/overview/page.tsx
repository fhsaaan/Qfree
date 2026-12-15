import Link from "next/link";
import { ArrowRight, BookOpen, Cpu, MessageSquareCode, Eye } from "lucide-react";
import { CircuitThumbnail } from "@/components/ui/CircuitThumbnail";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function OverviewPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#E6E9EC] text-[#0D1B2A]">
      <header className="sticky top-0 z-30 bg-white border-b border-[#D5DBE1]">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-xl font-bold tracking-tight text-[#0D1B2A]">
              qFREE
            </Link>
            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-5">
              <Link href="/overview" className="text-sm font-semibold text-[#1A73E8]">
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
            <Link href="/auth/login" className="px-3 py-2 text-sm font-semibold text-[#0D1B2A] hover:text-[#1A73E8]">
              Sign in
            </Link>
            <Link
              href="/dashboard/learn"
              className="px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
            >
              Start learning
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <span className="label-caps text-[#1A73E8]">Platform overview</span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0D1B2A]">
            Four integrated tools for quantum computing
          </h1>
          <p className="text-base text-[#475569] max-w-2xl leading-relaxed">
            Every section below maps to an active experience you can open immediately as a guest or signed-in learner.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. Curriculum Example */}
          <article className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#1A73E8]">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#0D1B2A]">Structured curriculum</h2>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              16 progressive modules (91 lessons) pairing theory with runnable Python snippets and checkpoint quizzes.
            </p>
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] p-4 text-sm flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#0D1B2A]">Module 03 · 3.3 Entanglement</span>
                <StatusBadge tone="success" label="Interactive quiz" />
              </div>
              <p className="text-xs text-[#475569] font-mono">
                |Φ+⟩ = (|00⟩ + |11⟩) / √2 · 70 min
              </p>
            </div>
            <Link
              href="/dashboard/learn/m03/m3-l3-entanglement"
              className="mt-auto text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>Read example lesson</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>

          {/* 2. Circuit Lab Example */}
          <article className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#126345]">
              <Cpu className="w-5 h-5" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#0D1B2A]">Circuit Lab & multi-SDK execution</h2>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              Design circuits on a navy wireboard or OpenQASM 3.0 editor, inspect static NISQ audits, and run on Qiskit Aer, Cirq, or PennyLane.
            </p>
            <div className="rounded-lg bg-[#0D1B2A] text-white p-4 flex items-center gap-4">
              <CircuitThumbnail
                qubits={2}
                name="Bell state example"
                gates={[
                  { id: "h", type: "H", qubit: 0, step: 0 },
                  { id: "cx", type: "CNOT", qubit: 0, target: 1, step: 1 },
                ]}
              />
              <pre className="text-xs font-mono text-slate-200 overflow-x-auto">
{`h q[0];
cx q[0], q[1];`}
              </pre>
            </div>
            <Link
              href="/lab"
              className="mt-auto text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Circuit Lab</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>

          {/* 3. Visualizations Example */}
          <article className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#1A73E8]">
              <Eye className="w-5 h-5" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#0D1B2A]">Quantum state visualizations</h2>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              Inspect exact complex statevectors, measurement probability distributions, ASCII circuit diagrams, and single-qubit 3D Bloch sphere orientations.
            </p>
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] p-4 flex flex-col gap-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span>|00⟩</span>
                <span>50.0%</span>
              </div>
              <div className="w-full h-2 bg-[#E6E9EC] rounded-full overflow-hidden">
                <div className="h-full w-1/2 bg-[#2BC48A] rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span>|11⟩</span>
                <span>50.0%</span>
              </div>
              <div className="w-full h-2 bg-[#E6E9EC] rounded-full overflow-hidden">
                <div className="h-full w-1/2 bg-[#2BC48A] rounded-full" />
              </div>
            </div>
            <Link
              href="/dashboard/challenges"
              className="mt-auto text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>Try Daily Dirac challenge</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>

          {/* 4. AI Tutor Example */}
          <article className="bg-white rounded-xl border border-[#D5DBE1] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#1A73E8]">
              <MessageSquareCode className="w-5 h-5" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#0D1B2A]">AI Tutor assistance</h2>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              Ask questions about gates, algorithms, or OpenQASM syntax using LLM providers or the built-in offline quantum knowledge base.
            </p>
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] p-4 text-xs flex flex-col gap-2">
              <p className="font-semibold text-[#0D1B2A]">Q: What does the Hadamard gate do?</p>
              <p className="text-[#475569]">
                A: It creates equal superposition: H|0⟩ = (|0⟩ + |1⟩)/√2 and H|1⟩ = (|0⟩ - |1⟩)/√2.
              </p>
            </div>
            <Link
              href="/dashboard/tutor"
              className="mt-auto text-sm font-semibold text-[#1A73E8] hover:underline inline-flex items-center gap-1"
            >
              <span>Ask AI Tutor</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>
        </div>
      </main>
    </div>
  );
}
