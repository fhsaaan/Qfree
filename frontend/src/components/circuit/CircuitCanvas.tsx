"use client";

import { useDroppable } from "@dnd-kit/core";
import { useCircuitStore } from "@/store/circuit";
import { cn } from "@/lib/utils";

function Cell({ qubit, step }: { qubit: number; step: number }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `cell-${qubit}-${step}`,
    data: { qubit, step },
  });
  
  const gates = useCircuitStore((state) => state.gates);
  const gateInCell = gates.find((g) => g.qubit === qubit && g.step === step);

  // Styling based on QC101 colors
  let gateColor = "bg-surface-elevated border-slate-600 text-slate-300";
  if (gateInCell) {
    if (gateInCell.type === 'H') gateColor = "bg-quantum-cyan/20 border-quantum-cyan text-quantum-cyan shadow-glow-cyan";
    if (['X', 'Y'].includes(gateInCell.type)) gateColor = "bg-primary/20 border-primary text-primary shadow-glow-primary";
    if (gateInCell.type === 'Z') gateColor = "bg-quantum-mint/20 border-quantum-mint text-quantum-mint";
    if (gateInCell.type === 'CNOT') gateColor = "bg-quantum-amber/20 border-quantum-amber text-quantum-amber";
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex h-16 w-16 items-center justify-center border-r border-slate-800 transition-colors",
        isOver && "bg-slate-800/50"
      )}
    >
      {/* Wire background */}
      <div className="absolute top-1/2 h-[2px] w-full -translate-y-1/2 bg-slate-700/50 z-0" />
      
      {gateInCell && (
        <div className={cn("gate-symbol z-10 flex h-10 w-10 items-center justify-center rounded-md border", gateColor)}>
          {gateInCell.type}
        </div>
      )}
    </div>
  );
}

export function CircuitCanvas() {
  const qubits = useCircuitStore((state) => state.qubits);
  const steps = useCircuitStore((state) => state.steps);

  return (
    <div className="flex-1 overflow-x-auto rounded-xl border border-surface-elevated bg-surface-inset p-6">
      <div className="flex flex-col gap-2">
        {Array.from({ length: qubits }).map((_, q) => (
          <div key={q} className="flex items-center">
            {/* Qubit Label */}
            <div className="gate-symbol mr-4 flex w-12 items-center justify-end text-sm text-slate-400">
              |q{q}⟩
            </div>
            
            {/* Qubit Wire Steps */}
            <div className="flex border-l border-slate-800 bg-[#0B0F1A]/50 rounded-r-md">
              {Array.from({ length: steps }).map((_, s) => (
                <Cell key={`${q}-${s}`} qubit={q} step={s} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
