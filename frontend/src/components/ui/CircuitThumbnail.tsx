import React from "react";
import { GATE_INFO, type GateInstance } from "@/store/circuit";

interface CircuitThumbnailProps {
  qubits: number;
  gates: GateInstance[];
  name: string;
}

export function CircuitThumbnail({ qubits, gates, name }: CircuitThumbnailProps) {
  const visibleWires = Math.max(1, Math.min(3, qubits));
  const sorted = [...gates].sort((a, b) => a.step - b.step || a.qubit - b.qubit);
  const steps = Array.from(new Set(sorted.map((g) => g.step))).slice(0, 4);

  const width = 96;
  const height = 44;
  const wireSpacing = visibleWires === 1 ? 0 : visibleWires === 2 ? 16 : 11;
  const startY = visibleWires === 1 ? 22 : visibleWires === 2 ? 14 : 11;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="rounded-lg bg-[#0D1B2A] border border-[#233B54] shrink-0"
      role="img"
      aria-label={`Circuit schematic for ${name}: ${qubits} qubit${qubits > 1 ? "s" : ""}, ${gates.length} gate${gates.length === 1 ? "" : "s"}`}
    >
      {Array.from({ length: visibleWires }).map((_, q) => {
        const y = startY + q * wireSpacing;
        return (
          <line
            key={q}
            x1={8}
            y1={y}
            x2={width - 8}
            y2={y}
            stroke="#475569"
            strokeWidth={1.25}
          />
        );
      })}

      {steps.map((step, sIdx) => {
        const x = 18 + sIdx * 20;
        const gatesAtStep = sorted.filter((g) => g.step === step);

        return gatesAtStep.map((g) => {
          if (g.qubit >= visibleWires) return null;
          const y1 = startY + g.qubit * wireSpacing;
          const sym = GATE_INFO[g.type]?.symbol || g.type;

          if ((g.type === "CNOT" || g.type === "SWAP") && g.target !== undefined && g.target < visibleWires) {
            const y2 = startY + g.target * wireSpacing;
            return (
              <g key={g.id}>
                <line x1={x} y1={y1} x2={x} y2={y2} stroke="#F59E0B" strokeWidth={1.5} />
                <circle cx={x} cy={y1} r={3} fill="#F59E0B" />
                <circle cx={x} cy={y2} r={4.5} fill="#0D1B2A" stroke="#F59E0B" strokeWidth={1.5} />
              </g>
            );
          }

          return (
            <g key={g.id}>
              <rect
                x={x - 7}
                y={y1 - 7}
                width={14}
                height={14}
                rx={3}
                fill="#13263A"
                stroke="#1A73E8"
                strokeWidth={1.2}
              />
              <text
                x={x}
                y={y1 + 3}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7"
                fontFamily="var(--font-jetbrains-mono), monospace"
                fontWeight="700"
              >
                {sym.slice(0, 2)}
              </text>
            </g>
          );
        });
      })}
    </svg>
  );
}
