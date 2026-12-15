"use client";

import { useDraggable } from "@dnd-kit/core";
import { GateType } from "@/store/circuit";
import { cn } from "@/lib/utils";

const AVAILABLE_GATES: { type: GateType; color: string }[] = [
  { type: "H", color: "bg-quantum-cyan/20 text-quantum-cyan border-quantum-cyan/50" },
  { type: "X", color: "bg-primary/20 text-primary border-primary/50" },
  { type: "Y", color: "bg-primary/20 text-primary border-primary/50" },
  { type: "Z", color: "bg-quantum-mint/20 text-quantum-mint border-quantum-mint/50" },
  { type: "CNOT", color: "bg-quantum-amber/20 text-quantum-amber border-quantum-amber/50" },
  { type: "M", color: "bg-slate-700/50 text-slate-300 border-slate-600" },
];

function DraggableGate({ type, color }: { type: GateType; color: string }) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `palette-${type}`,
    data: { type },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "flex h-12 w-12 cursor-grab items-center justify-center rounded-md border",
        "gate-symbol text-lg font-bold shadow-sm transition-transform active:cursor-grabbing hover:scale-105 z-50",
        color
      )}
    >
      {type}
    </div>
  );
}

export function GatePalette() {
  return (
    <div className="flex w-full flex-col gap-4 rounded-xl border border-surface-elevated bg-surface p-4">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Gates</h3>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {AVAILABLE_GATES.map((g) => (
          <DraggableGate key={g.type} type={g.type} color={g.color} />
        ))}
      </div>
    </div>
  );
}
