"use client";

import { useState, useCallback, useMemo } from "react";
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import {
  useCircuitStore,
  GateType,
  GATE_INFO,
  GateInstance,
} from "@/store/circuit";
import { useUserStore } from "@/store/user";
import { BlochSphere } from "@/components/visualization/BlochSphere";
import { API_BASE_URL } from "@/lib/api";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";
import { InlineAlert } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  FileText,
  Sparkles,
  Award,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Play,
  Undo2,
  Redo2,
  Save,
  Trash2,
  Plus,
  X,
  Loader2,
} from "lucide-react";

type BackendOption = "qiskit" | "cirq" | "pennylane" | "qbraid";

interface SimulationResultData {
  counts?: Record<string, number> | null;
  probabilities?: Record<string, number> | null;
  statevector?: Array<[number, number] | number> | null;
  metadata?: {
    backend?: string;
    error?: string;
    shots?: number;
    simulation_method?: string;
  };
}

interface DiagramResponseData {
  diagram: string;
  depth: number;
  gate_count: number;
  qubits?: number;
}

interface OptimizeResponseData {
  qubits: number;
  total_gates: number;
  circuit_depth: number;
  gate_counts: Record<string, number>;
  cancellations_found: number;
  cancellation_details: string[];
  merge_opportunities: string[];
  recommendations: string[];
  nisq_readiness_score: number;
}

interface GradeTestCase {
  name: string;
  passed: boolean;
  details: string;
}

interface GradeResultData {
  challenge_id: string;
  passed: boolean;
  score: number;
  xp_awarded: number;
  feedback: string;
  test_cases: GradeTestCase[];
}

const GATE_CATEGORIES: { label: string; gates: GateType[] }[] = [
  { label: "Single qubit", gates: ["H", "X", "Y", "Z", "S", "T"] },
  { label: "Rotation", gates: ["Rx", "Ry", "Rz"] },
  { label: "Multi-qubit", gates: ["CNOT", "SWAP", "Toffoli"] },
  { label: "Measurement", gates: ["M"] },
];

const ALL_GATE_TYPES: GateType[] = GATE_CATEGORIES.flatMap((c) => c.gates);

const ROTATION_PRESETS = [
  { label: "-π/2", value: -Math.PI / 2 },
  { label: "-π/4", value: -Math.PI / 4 },
  { label: "π/4", value: Math.PI / 4 },
  { label: "π/2", value: Math.PI / 2 },
  { label: "π", value: Math.PI },
];

/** Resolves distinct control & target qubits for multi-qubit gates cleanly. */
function resolveGateWires(
  gate: GateInstance,
  totalQubits: number
): { controls: number[]; targets: number[] } {
  if (gate.type === "CNOT") {
    const ctrl = gate.qubit;
    const tgt = gate.target !== undefined && gate.target !== ctrl ? gate.target : ctrl === 0 ? 1 : 0;
    return { controls: [ctrl], targets: [tgt] };
  }
  if (gate.type === "SWAP") {
    const q1 = gate.qubit;
    const q2 = gate.target !== undefined && gate.target !== q1 ? gate.target : q1 === 0 ? 1 : 0;
    return { controls: [], targets: [q1, q2] };
  }
  if (gate.type === "Toffoli") {
    const avail = Array.from({ length: totalQubits }, (_, i) => i);
    if (gate.controls && gate.controls.length === 2 && gate.target !== undefined) {
      return { controls: gate.controls, targets: [gate.target] };
    }
    const c1 = gate.qubit;
    const c2 =
      gate.target !== undefined && gate.target !== c1
        ? gate.target
        : avail.find((q) => q !== c1) ?? 1;
    const tgt = avail.find((q) => q !== c1 && q !== c2) ?? (c1 === 0 ? 2 : 0);
    return { controls: [c1, c2], targets: [tgt] };
  }
  return { controls: [], targets: [gate.qubit] };
}

function DraggablePaletteGate({
  type,
  onQuickSelect,
  isChosen,
}: {
  type: GateType;
  onQuickSelect: (t: GateType) => void;
  isChosen: boolean;
}) {
  const info = GATE_INFO[type];
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `palette-${type}`,
    data: { type },
  });

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        onClick={() => onQuickSelect(type)}
        title={`${info.name} — ${info.description}. Drag onto canvas or click to select for Add gate.`}
        aria-pressed={isChosen}
        className={`flex h-11 w-11 items-center justify-center rounded-lg border text-xs font-mono font-bold transition-transform hover:scale-105 cursor-grab active:cursor-grabbing ${
          info.color
        } ${isChosen ? "ring-2 ring-[#1A73E8] ring-offset-2 ring-offset-[#0D1B2A]" : ""}`}
      >
        {info.symbol}
      </button>
      <span className="text-[11px] text-slate-300 text-center leading-tight">{info.name}</span>
    </div>
  );
}

function WireCell({
  qubit,
  step,
  gateInCell,
  secondaryMarker,
  selectedGateId,
  onSelectGate,
}: {
  qubit: number;
  step: number;
  gateInCell?: GateInstance;
  secondaryMarker?: "cnot-target" | "swap-partner" | "toffoli-ctrl2" | "toffoli-target";
  selectedGateId: string | null;
  onSelectGate: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell-${qubit}-${step}`,
    data: { qubit, step },
  });

  return (
    <div
      ref={setNodeRef}
      className={`relative h-14 w-14 flex items-center justify-center border-r border-[#233B54]/60 shrink-0 ${
        isOver ? "bg-[#1A73E8]/25" : ""
      }`}
    >
      {/* Horizontal qubit wire */}
      <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#475569] z-0" />

      {gateInCell && (
        <PlacedGateNode
          gate={gateInCell}
          isSelected={selectedGateId === gateInCell.id}
          onSelect={() => onSelectGate(gateInCell.id)}
        />
      )}

      {!gateInCell && secondaryMarker === "cnot-target" && (
        <span
          aria-hidden="true"
          className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#0D1B2A] text-[#FCD34D] text-sm font-mono font-bold"
        >
          ⊕
        </span>
      )}

      {!gateInCell && secondaryMarker === "swap-partner" && (
        <span
          aria-hidden="true"
          className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#0D1B2A] text-[#FCD34D] text-sm font-mono font-bold"
        >
          ×
        </span>
      )}

      {!gateInCell && secondaryMarker === "toffoli-ctrl2" && (
        <span
          aria-hidden="true"
          className="relative z-10 h-3.5 w-3.5 rounded-full bg-[#F59E0B] border-2 border-[#0D1B2A]"
        />
      )}

      {!gateInCell && secondaryMarker === "toffoli-target" && (
        <span
          aria-hidden="true"
          className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#0D1B2A] text-[#FCD34D] text-sm font-mono font-bold"
        >
          ⊕
        </span>
      )}
    </div>
  );
}

function PlacedGateNode({
  gate,
  isSelected,
  onSelect,
}: {
  gate: GateInstance;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const info = GATE_INFO[gate.type];
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `gate-${gate.id}`,
    data: { gateId: gate.id, type: gate.type },
  });

  const isMultiControl = gate.type === "CNOT" || gate.type === "Toffoli";

  return (
    <button
      type="button"
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      aria-label={`${info.name} gate at q[${gate.qubit}] step ${gate.step}`}
      aria-pressed={isSelected}
      className={`relative z-20 flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-xs font-bold select-none transition-transform hover:scale-105 cursor-grab active:cursor-grabbing ${
        info.color
      } ${isDragging ? "opacity-30" : ""} ${
        isSelected ? "ring-2 ring-white ring-offset-2 ring-offset-[#0D1B2A]" : ""
      }`}
    >
      {isMultiControl ? "●" : info.symbol}
    </button>
  );
}

// ─── QASM CONVERSION ────────────────────────────────────────────────────────
function gatesToQasmCode(gates: GateInstance[], qubits: number): string {
  const lines = [
    `// qFREE Circuit — ${qubits} qubit(s)`,
    `OPENQASM 3.0;`,
    `include "stdgates.inc";`,
    ``,
    `qubit[${qubits}] q;`,
    `bit[${qubits}] c;`,
    ``,
  ];

  const sorted = [...gates].sort((a, b) => a.step - b.step || a.qubit - b.qubit);

  for (const g of sorted) {
    const theta = (g.params?.theta ?? Math.PI / 4).toFixed(4);
    switch (g.type) {
      case "H":
        lines.push(`h q[${g.qubit}];`);
        break;
      case "X":
        lines.push(`x q[${g.qubit}];`);
        break;
      case "Y":
        lines.push(`y q[${g.qubit}];`);
        break;
      case "Z":
        lines.push(`z q[${g.qubit}];`);
        break;
      case "S":
        lines.push(`s q[${g.qubit}];`);
        break;
      case "T":
        lines.push(`t q[${g.qubit}];`);
        break;
      case "Rx":
        lines.push(`rx(${theta}) q[${g.qubit}];`);
        break;
      case "Ry":
        lines.push(`ry(${theta}) q[${g.qubit}];`);
        break;
      case "Rz":
        lines.push(`rz(${theta}) q[${g.qubit}];`);
        break;
      case "CNOT": {
        const { controls, targets } = resolveGateWires(g, qubits);
        lines.push(`cx q[${controls[0]}], q[${targets[0]}];`);
        break;
      }
      case "SWAP": {
        const { targets } = resolveGateWires(g, qubits);
        lines.push(`swap q[${targets[0]}], q[${targets[1]}];`);
        break;
      }
      case "Toffoli": {
        const { controls, targets } = resolveGateWires(g, qubits);
        lines.push(`ccx q[${controls[0]}], q[${controls[1]}], q[${targets[0]}];`);
        break;
      }
      case "M":
        lines.push(`c[${g.qubit}] = measure q[${g.qubit}];`);
        break;
    }
  }

  return lines.join("\n");
}

function parseQasmAngle(expr: string): number {
  const cleaned = expr.trim().toLowerCase();
  if (cleaned === "pi") return Math.PI;
  if (cleaned === "-pi") return -Math.PI;
  const piFrac = cleaned.match(/^(-?\d*(?:\.\d+)?)?\*?pi\/(\d+(?:\.\d+)?)$/);
  if (piFrac) {
    const mult = piFrac[1] === "-" ? -1 : piFrac[1] ? parseFloat(piFrac[1]) : 1;
    const denom = parseFloat(piFrac[2]);
    if (denom !== 0) return (mult * Math.PI) / denom;
  }
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? Math.PI / 4 : num;
}

function parseQasmToGates(
  code: string,
  currentQubits: number
): { gates: GateInstance[]; parsedQubits: number } {
  const gates: GateInstance[] = [];
  const lines = code.split("\n");

  let parsedQubits = currentQubits;
  for (const line of lines) {
    const trimmed = line.trim();
    const matchQubits = trimmed.match(/^qubit\[(\d+)\]\s+q;$/);
    if (matchQubits) {
      parsedQubits = Math.max(1, Math.min(10, parseInt(matchQubits[1], 10)));
      break;
    }
  }

  const nextStep = Array(parsedQubits).fill(0);
  const allocateStep = (qs: number[]) => {
    let s = 0;
    for (const q of qs) {
      if (q < parsedQubits && nextStep[q] > s) s = nextStep[q];
    }
    for (const q of qs) {
      if (q < parsedQubits) nextStep[q] = s + 1;
    }
    return s;
  };

  let idx = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      !trimmed ||
      trimmed.startsWith("//") ||
      trimmed.startsWith("OPENQASM") ||
      trimmed.startsWith("include") ||
      trimmed.startsWith("qubit") ||
      trimmed.startsWith("bit")
    ) {
      continue;
    }

    const singleMatch = trimmed.match(/^(h|x|y|z|s|t)\s+q\[(\d+)\];$/i);
    if (singleMatch) {
      const type = singleMatch[1].toUpperCase() as GateType;
      const qubit = parseInt(singleMatch[2], 10);
      if (qubit < parsedQubits) {
        const step = allocateStep([qubit]);
        gates.push({ id: `${type}-${qubit}-${step}-${idx++}`, type, qubit, step });
      }
      continue;
    }

    const rotMatch = trimmed.match(/^(rx|ry|rz)\(([^)]+)\)\s+q\[(\d+)\];$/i);
    if (rotMatch) {
      const type = (rotMatch[1].charAt(0).toUpperCase() +
        rotMatch[1].charAt(1).toLowerCase()) as GateType;
      const qubit = parseInt(rotMatch[3], 10);
      const theta = parseQasmAngle(rotMatch[2]);
      if (qubit < parsedQubits) {
        const step = allocateStep([qubit]);
        gates.push({
          id: `${type}-${qubit}-${step}-${idx++}`,
          type,
          qubit,
          step,
          params: { theta },
        });
      }
      continue;
    }

    const cxMatch = trimmed.match(/^cx\s+q\[(\d+)\],\s*q\[(\d+)\];$/i);
    if (cxMatch) {
      const ctrl = parseInt(cxMatch[1], 10);
      const target = parseInt(cxMatch[2], 10);
      if (ctrl < parsedQubits && target < parsedQubits && ctrl !== target) {
        const step = allocateStep([ctrl, target]);
        gates.push({
          id: `CNOT-${ctrl}-${step}-${idx++}`,
          type: "CNOT",
          qubit: ctrl,
          target,
          step,
        });
      }
      continue;
    }

    const swapMatch = trimmed.match(/^swap\s+q\[(\d+)\],\s*q\[(\d+)\];$/i);
    if (swapMatch) {
      const q1 = parseInt(swapMatch[1], 10);
      const q2 = parseInt(swapMatch[2], 10);
      if (q1 < parsedQubits && q2 < parsedQubits && q1 !== q2) {
        const step = allocateStep([q1, q2]);
        gates.push({
          id: `SWAP-${q1}-${step}-${idx++}`,
          type: "SWAP",
          qubit: q1,
          target: q2,
          step,
        });
      }
      continue;
    }

    const ccxMatch = trimmed.match(/^ccx\s+q\[(\d+)\],\s*q\[(\d+)\],\s*q\[(\d+)\];$/i);
    if (ccxMatch) {
      const c1 = parseInt(ccxMatch[1], 10);
      const c2 = parseInt(ccxMatch[2], 10);
      const t = parseInt(ccxMatch[3], 10);
      if (
        c1 < parsedQubits &&
        c2 < parsedQubits &&
        t < parsedQubits &&
        new Set([c1, c2, t]).size === 3
      ) {
        const step = allocateStep([c1, c2, t]);
        gates.push({
          id: `Toffoli-${c1}-${step}-${idx++}`,
          type: "Toffoli",
          qubit: c1,
          controls: [c1, c2],
          target: t,
          step,
        });
      }
      continue;
    }

    const measMatch = trimmed.match(/^c\[(\d+)\]\s*=\s*measure\s+q\[(\d+)\];$/i);
    if (measMatch) {
      const qubit = parseInt(measMatch[2], 10);
      if (qubit < parsedQubits) {
        const step = allocateStep([qubit]);
        gates.push({ id: `M-${qubit}-${step}-${idx++}`, type: "M", qubit, step });
      }
    }
  }

  return { gates, parsedQubits };
}

// ─── MAIN LAB WORKSPACE ─────────────────────────────────────────────────────
export function LabView() {
  const qubits = useCircuitStore((s) => s.qubits);
  const gates = useCircuitStore((s) => s.gates);
  const steps = useCircuitStore((s) => s.steps);
  const addGate = useCircuitStore((s) => s.addGate);
  const removeGate = useCircuitStore((s) => s.removeGate);
  const updateGate = useCircuitStore((s) => s.updateGate);
  const setQubits = useCircuitStore((s) => s.setQubits);
  const clearCircuit = useCircuitStore((s) => s.clearCircuit);
  const loadGates = useCircuitStore((s) => s.loadGates);
  const saveCircuit = useCircuitStore((s) => s.saveCircuit);
  const undo = useCircuitStore((s) => s.undo);
  const redo = useCircuitStore((s) => s.redo);
  const historyIndex = useCircuitStore((s) => s.historyIndex);
  const historyLength = useCircuitStore((s) => s.history.length);
  const activeChallenge = useCircuitStore((s) => s.activeChallenge);
  const setActiveChallenge = useCircuitStore((s) => s.setActiveChallenge);

  const { completeChallenge } = useUserStore();

  const [activeDragGate, setActiveDragGate] = useState<GateType | null>(null);
  const [selectedGateId, setSelectedGateId] = useState<string | null>(null);
  const [mode, setMode] = useState<"visual" | "code">("visual");
  const [codeValue, setCodeValue] = useState("");
  const [mobilePanel, setMobilePanel] = useState<"circuit" | "results">("circuit");

  // Keyboard Add-Gate form state
  const [quickGateType, setQuickGateType] = useState<GateType>("H");
  const [quickWire, setQuickWire] = useState<number>(0);
  const [quickStep, setQuickStep] = useState<number>(0);

  // Simulation & API states
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResultData | null>(null);
  const [simError, setSimError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [backend, setBackend] = useState<BackendOption>("qiskit");
  const [shots, setShots] = useState<number>(1024);
  const [executionTime, setExecutionTime] = useState<number | null>(null);

  // Dialog states
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [showDiagramModal, setShowDiagramModal] = useState(false);
  const [diagramData, setDiagramData] = useState<DiagramResponseData | null>(null);
  const [isFetchingDiagram, setIsFetchingDiagram] = useState(false);
  const [copiedDiagram, setCopiedDiagram] = useState(false);
  const [showOptimizeModal, setShowOptimizeModal] = useState(false);
  const [optimizeData, setOptimizeData] = useState<OptimizeResponseData | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [showGradingModal, setShowGradingModal] = useState(false);
  const [gradeResult, setGradeResult] = useState<GradeResultData | null>(null);
  const [isGrading, setIsGrading] = useState(false);

  const selectedGate = useMemo(
    () => gates.find((g) => g.id === selectedGateId) || null,
    [gates, selectedGateId]
  );

  const buildNewGate = useCallback(
    (type: GateType, qubit: number, step: number): GateInstance => {
      const id = `${type}-${qubit}-${step}-${Date.now()}`;
      if (type === "CNOT" || type === "SWAP") {
        const target = qubit === 0 ? Math.min(1, qubits - 1) : 0;
        return { id, type, qubit, target, step };
      }
      if (type === "Toffoli") {
        const c1 = qubit;
        const c2 = c1 === 0 ? 1 : 0;
        const t = c1 === 0 ? 2 : c1 === 1 ? 2 : 0;
        return {
          id,
          type,
          qubit: c1,
          controls: [c1, c2],
          target: Math.min(t, Math.max(0, qubits - 1)),
          step,
        };
      }
      if (type === "Rx" || type === "Ry" || type === "Rz") {
        return { id, type, qubit, step, params: { theta: Math.PI / 4 } };
      }
      return { id, type, qubit, step };
    },
    [qubits]
  );

  const handleQuickAddGate = () => {
    setSimError(null);
    if ((quickGateType === "CNOT" || quickGateType === "SWAP") && qubits < 2) {
      setSimError(`${quickGateType} requires at least 2 qubits. Increase Qubits first.`);
      return;
    }
    if (quickGateType === "Toffoli" && qubits < 3) {
      setSimError("Toffoli requires at least 3 qubits. Increase Qubits to 3 or more.");
      return;
    }
    const clampedWire = Math.min(quickWire, qubits - 1);
    const created = buildNewGate(quickGateType, clampedWire, quickStep);
    addGate(created);
    setSelectedGateId(created.id);
    setQuickStep((s) => Math.min(steps + 1, s + 1));
  };

  const switchToCode = () => {
    setCodeValue(gatesToQasmCode(gates, qubits));
    setMode("code");
  };

  const switchToVisual = () => {
    const { gates: parsed, parsedQubits } = parseQasmToGates(codeValue, qubits);
    if (parsedQubits !== qubits) {
      setQubits(parsedQubits);
    }
    loadGates(parsed);
    setSelectedGateId(null);
    setMode("visual");
  };

  const handleDragStart = (event: DragStartEvent) => {
    const type = event.active.data.current?.type as GateType;
    if (type) setActiveDragGate(type);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragGate(null);
    const { active, over } = event;
    if (!over) return;

    if (String(active.id).startsWith("palette-") && String(over.id).startsWith("cell-")) {
      const type = active.data.current?.type as GateType;
      const qubit = over.data.current?.qubit as number;
      const step = over.data.current?.step as number;
      if (type && qubit !== undefined && step !== undefined) {
        if ((type === "CNOT" || type === "SWAP") && qubits < 2) {
          setSimError(`${type} requires at least 2 qubits.`);
          return;
        }
        if (type === "Toffoli" && qubits < 3) {
          setSimError("Toffoli requires at least 3 qubits.");
          return;
        }
        const created = buildNewGate(type, qubit, step);
        addGate(created);
        setSelectedGateId(created.id);
      }
    }

    if (String(active.id).startsWith("gate-") && String(over.id).startsWith("cell-")) {
      const gateId = active.data.current?.gateId as string;
      const qubit = over.data.current?.qubit as number;
      const step = over.data.current?.step as number;
      if (gateId && qubit !== undefined && step !== undefined) {
        const existing = gates.find((g) => g.id === gateId);
        if (existing?.type === "Toffoli" && existing.controls?.length === 2) {
          const otherCtrl = existing.controls[1] === qubit ? existing.controls[0] : existing.controls[1];
          const tgt = existing.target === qubit ? existing.controls[0] : existing.target;
          updateGate(gateId, { qubit, step, controls: [qubit, otherCtrl], target: tgt });
        } else {
          updateGate(gateId, { qubit, step });
        }
        setSelectedGateId(gateId);
      }
    }
  };

  const getCircuitPayload = useCallback(() => {
    const parsedFromCode = mode === "code" ? parseQasmToGates(codeValue, qubits) : null;
    const currentGates = parsedFromCode ? parsedFromCode.gates : gates;
    const currentQubits = parsedFromCode ? parsedFromCode.parsedQubits : qubits;

    const backendGates = currentGates
      .filter((g) => g.type !== "M")
      .map((g) => {
        let name = g.type.toLowerCase();
        let targets = [g.qubit];
        let controls: number[] | undefined = undefined;

        if (g.type === "CNOT") {
          name = "cx";
          const w = resolveGateWires(g, currentQubits);
          controls = w.controls;
          targets = w.targets;
        } else if (g.type === "SWAP") {
          name = "swap";
          targets = resolveGateWires(g, currentQubits).targets;
        } else if (g.type === "Toffoli") {
          name = "ccx";
          const w = resolveGateWires(g, currentQubits);
          controls = w.controls;
          targets = w.targets;
        }

        return { name, targets, controls, params: g.params };
      });

    const measurements = currentGates
      .filter((g) => g.type === "M")
      .map((g) => ({ qubit: g.qubit, cbit: g.qubit }));

    return {
      circuit: {
        qubits: currentQubits,
        classical_bits: measurements.length > 0 ? currentQubits : 0,
        gates: backendGates,
        measurements,
      },
      options: { shots, backend_name: backend },
    };
  }, [mode, codeValue, qubits, gates, shots, backend]);

  const runSimulation = useCallback(async () => {
    if (isSimulating) return;

    if (mode === "code") {
      const { gates: parsed, parsedQubits } = parseQasmToGates(codeValue, qubits);
      if (parsedQubits !== qubits) setQubits(parsedQubits);
      loadGates(parsed);
    }

    setIsSimulating(true);
    setSimError(null);
    setStatusNotice(null);

    const startTime = performance.now();
    const payload = getCircuitPayload();

    try {
      const res = await fetch(`${API_BASE_URL}/api/simulate-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSimError(data.detail || "Simulation failed.");
      } else if (data.metadata?.error) {
        setSimError(data.metadata.error);
      } else {
        setSimResult(data as SimulationResultData);
        setExecutionTime(performance.now() - startTime);
        setMobilePanel("results");
      }
    } catch (err: unknown) {
      setSimError(err instanceof Error ? err.message : "Could not reach simulation backend.");
    } finally {
      setIsSimulating(false);
    }
  }, [isSimulating, mode, codeValue, qubits, getCircuitPayload, loadGates, setQubits]);

  const fetchCircuitDiagram = async () => {
    setIsFetchingDiagram(true);
    setSimError(null);
    const payload = getCircuitPayload();
    try {
      const res = await fetch(`${API_BASE_URL}/api/circuit-diagram`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ circuit: payload.circuit }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setSimError(err.detail || "Could not render circuit diagram.");
        return;
      }
      setDiagramData((await res.json()) as DiagramResponseData);
      setShowDiagramModal(true);
    } catch {
      setSimError("Could not reach backend to render circuit diagram.");
    } finally {
      setIsFetchingDiagram(false);
    }
  };

  const optimizeCircuit = async () => {
    setIsOptimizing(true);
    setSimError(null);
    const payload = getCircuitPayload();
    try {
      const res = await fetch(`${API_BASE_URL}/api/circuit/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload.circuit),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setSimError(err.detail || "Could not analyze circuit.");
        return;
      }
      setOptimizeData((await res.json()) as OptimizeResponseData);
      setShowOptimizeModal(true);
    } catch {
      setSimError("Could not complete circuit optimization analysis.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const gradeChallenge = async () => {
    if (!activeChallenge) return;
    setIsGrading(true);
    setSimError(null);
    const payload = getCircuitPayload();
    try {
      const res = await fetch(`${API_BASE_URL}/api/challenges/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge_id: activeChallenge.id,
          circuit: payload.circuit,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setSimError(err.detail || "Failed to grade challenge.");
        return;
      }
      const data = (await res.json()) as GradeResultData;
      setGradeResult(data);
      setShowGradingModal(true);
      if (data.passed) {
        completeChallenge(activeChallenge.id, data.xp_awarded);
      }
    } catch {
      setSimError("Failed to grade challenge. Ensure backend is running.");
    } finally {
      setIsGrading(false);
    }
  };

  const handleCopyDiagram = () => {
    if (diagramData?.diagram) {
      void navigator.clipboard.writeText(diagramData.diagram);
      setCopiedDiagram(true);
      setTimeout(() => setCopiedDiagram(false), 2000);
    }
  };

  // Pre-compute secondary multi-qubit markers & SVG connector lines
  const { markerMap, connectors } = useMemo(() => {
    const map = new Map<
      string,
      "cnot-target" | "swap-partner" | "toffoli-ctrl2" | "toffoli-target"
    >();
    const lines: Array<{ id: string; step: number; y1: number; y2: number }> = [];

    for (const g of gates) {
      if (g.type === "CNOT") {
        const w = resolveGateWires(g, qubits);
        const t = w.targets[0];
        if (t < qubits) {
          map.set(`${t}-${g.step}`, "cnot-target");
          lines.push({ id: g.id, step: g.step, y1: g.qubit, y2: t });
        }
      } else if (g.type === "SWAP") {
        const w = resolveGateWires(g, qubits);
        const t = w.targets[1];
        if (t < qubits) {
          map.set(`${t}-${g.step}`, "swap-partner");
          lines.push({ id: g.id, step: g.step, y1: g.qubit, y2: t });
        }
      } else if (g.type === "Toffoli") {
        const w = resolveGateWires(g, qubits);
        const c2 = w.controls[1];
        const t = w.targets[0];
        if (c2 < qubits) map.set(`${c2}-${g.step}`, "toffoli-ctrl2");
        if (t < qubits) map.set(`${t}-${g.step}`, "toffoli-target");
        const ys = [...w.controls, ...w.targets].filter((q) => q < qubits);
        if (ys.length >= 2) {
          lines.push({ id: g.id, step: g.step, y1: Math.min(...ys), y2: Math.max(...ys) });
        }
      }
    }
    return { markerMap: map, connectors: lines };
  }, [gates, qubits]);

  const statevectorEntries = useMemo(() => {
    if (!simResult?.statevector) return null;
    return simResult.statevector.map((val, idx) => {
      const label = `|${idx.toString(2).padStart(qubits, "0")}⟩`;
      const amplitude = Array.isArray(val) ? { re: val[0], im: val[1] } : { re: val, im: 0 };
      const prob = amplitude.re ** 2 + amplitude.im ** 2;
      return { label, amplitude, prob };
    });
  }, [simResult, qubits]);

  const blochAngles = useMemo(() => {
    if (qubits === 1 && statevectorEntries && statevectorEntries.length === 2) {
      const c0 = statevectorEntries[0].amplitude;
      const c1 = statevectorEntries[1].amplitude;
      const r0 = Math.sqrt(c0.re ** 2 + c0.im ** 2);
      const theta = 2 * Math.acos(Math.min(1, Math.max(-1, r0)));
      let phi = Math.atan2(c1.im, c1.re) - Math.atan2(c0.im, c0.re);
      if (phi < 0) phi += 2 * Math.PI;
      return { theta, phi };
    }
    return null;
  }, [qubits, statevectorEntries]);

  const probabilities = simResult?.probabilities ?? null;

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#E6E9EC] text-[#0D1B2A]">
      {/* TOP LAB TOOLBAR */}
      <div className="bg-white border-b border-[#D5DBE1] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <h1 className="text-lg font-bold text-[#0D1B2A] mr-1">Circuit Lab</h1>

          {/* Grouped Settings */}
          <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] border border-[#D5DBE1] rounded-lg px-2.5 py-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#475569]">Qubits</span>
              <button
                type="button"
                aria-label="Decrease qubits"
                onClick={() => setQubits(qubits - 1)}
                disabled={qubits <= 1}
                className="w-6 h-6 rounded border border-[#D5DBE1] bg-white text-xs font-bold hover:bg-[#E6E9EC] disabled:opacity-40"
              >
                −
              </button>
              <span className="w-5 text-center font-mono text-xs font-bold text-[#0D1B2A]">
                {qubits}
              </span>
              <button
                type="button"
                aria-label="Increase qubits"
                onClick={() => setQubits(qubits + 1)}
                disabled={qubits >= 10}
                className="w-6 h-6 rounded border border-[#D5DBE1] bg-white text-xs font-bold hover:bg-[#E6E9EC] disabled:opacity-40"
              >
                +
              </button>
            </div>

            <span className="h-4 w-px bg-[#D5DBE1]" aria-hidden="true" />

            <label className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-[#475569]">Backend</span>
              <select
                value={backend}
                onChange={(e) => setBackend(e.target.value as BackendOption)}
                className="bg-white border border-[#D5DBE1] rounded px-2 py-0.5 text-xs font-semibold text-[#0D1B2A]"
              >
                <option value="qiskit">Qiskit Aer</option>
                <option value="cirq">Cirq</option>
                <option value="pennylane">PennyLane</option>
                <option value="qbraid">qBraid</option>
              </select>
            </label>

            <span className="h-4 w-px bg-[#D5DBE1]" aria-hidden="true" />

            <label className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-[#475569]">Shots</span>
              <select
                value={shots}
                onChange={(e) => setShots(Number(e.target.value))}
                className="bg-white border border-[#D5DBE1] rounded px-2 py-0.5 text-xs font-semibold text-[#0D1B2A]"
              >
                <option value={100}>100</option>
                <option value={1024}>1024</option>
                <option value={4096}>4096</option>
                <option value={8192}>8192</option>
              </select>
            </label>
          </div>

          {/* Visual / QASM Mode Toggle */}
          <div className="flex p-0.5 rounded-lg bg-[#E6E9EC]" role="group" aria-label="Editor mode">
            <button
              type="button"
              onClick={() => (mode === "code" ? switchToVisual() : undefined)}
              aria-pressed={mode === "visual"}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === "visual" ? "bg-white text-[#0D1B2A] shadow-xs" : "text-[#475569]"
              }`}
            >
              Visual
            </button>
            <button
              type="button"
              onClick={() => (mode === "visual" ? switchToCode() : undefined)}
              aria-pressed={mode === "code"}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === "code" ? "bg-white text-[#0D1B2A] shadow-xs" : "text-[#475569]"
              }`}
            >
              QASM
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={historyIndex === 0}
            aria-label="Undo"
            title="Undo"
            className="p-2 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyIndex === historyLength - 1}
            aria-label="Redo"
            title="Redo"
            className="p-2 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <Redo2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={fetchCircuitDiagram}
            disabled={isFetchingDiagram || gates.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D5DBE1] bg-white text-xs font-semibold text-[#0D1B2A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <FileText className="w-3.5 h-3.5 text-[#1A73E8]" aria-hidden="true" />
            <span>Diagram</span>
          </button>

          <button
            type="button"
            onClick={optimizeCircuit}
            disabled={isOptimizing || gates.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D5DBE1] bg-white text-xs font-semibold text-[#0D1B2A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1A73E8]" aria-hidden="true" />
            <span>AI Optimize</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            disabled={gates.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D5DBE1] bg-white text-xs font-semibold text-[#0D1B2A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearCircuit();
              setSelectedGateId(null);
            }}
            aria-label="Clear circuit"
            title="Clear circuit"
            className="p-2 rounded-lg border border-[#D5DBE1] bg-white text-[#475569] hover:text-[#B42318] hover:border-[#F8C9C6]"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={runSimulation}
            disabled={isSimulating || gates.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {isSimulating ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isSimulating ? "Running simulation..." : "Run simulation"}</span>
          </button>
        </div>
      </div>

      {/* ACTIVE CHALLENGE BANNER */}
      {activeChallenge && (
        <div className="bg-[#EBF3FE] border-b border-[#BFD8FA] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#1A73E8] shrink-0" aria-hidden="true" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0D1B2A]">{activeChallenge.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[#BFD8FA] text-[#1A73E8] font-mono text-xs font-semibold">
                  +{activeChallenge.xp} XP
                </span>
              </div>
              <p className="text-xs text-[#475569] font-mono">{activeChallenge.objective}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={gradeChallenge}
              disabled={isGrading || gates.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-xs font-semibold disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isGrading ? "Grading..." : "Verify & grade challenge"}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveChallenge(null)}
              aria-label="Exit active challenge"
              className="p-1.5 rounded-lg text-[#475569] hover:text-[#0D1B2A] hover:bg-white"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* INLINE ERROR / STATUS NEAR RUN CONTROLS */}
      {(simError || statusNotice) && (
        <div className="px-4 sm:px-6 pt-3">
          {simError && (
            <InlineAlert
              tone="error"
              title="Circuit issue"
              message={simError}
              onDismiss={() => setSimError(null)}
            />
          )}
          {statusNotice && !simError && (
            <InlineAlert
              tone="success"
              message={statusNotice}
              onDismiss={() => setStatusNotice(null)}
            />
          )}
        </div>
      )}

      {/* Tablet / Phone Panel Switcher (< xl) */}
      <div className="xl:hidden px-4 pt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setMobilePanel("circuit")}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold border ${
            mobilePanel === "circuit"
              ? "bg-[#0D1B2A] text-white border-[#0D1B2A]"
              : "bg-white text-[#0D1B2A] border-[#D5DBE1]"
          }`}
        >
          Circuit & Gate Editor
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("results")}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold border ${
            mobilePanel === "results"
              ? "bg-[#0D1B2A] text-white border-[#0D1B2A]"
              : "bg-white text-[#0D1B2A] border-[#D5DBE1]"
          }`}
        >
          Results Inspector {simResult ? "●" : ""}
        </button>
      </div>

      {/* 3-PANE WORKSPACE */}
      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex-1 p-4 sm:p-6 flex flex-col xl:grid xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: DARK GATE PALETTE */}
          {mode === "visual" && (
            <aside
              aria-label="Gate palette"
              className={`${
                mobilePanel === "circuit" ? "block" : "hidden xl:block"
              } w-full xl:col-span-2 rounded-xl bg-[#0D1B2A] border border-[#233B54] p-4 text-white`}
            >
              <h2 className="text-sm font-bold text-white mb-3">Gate palette</h2>
              <div className="flex flex-col gap-4">
                {GATE_CATEGORIES.map((cat) => (
                  <div key={cat.label}>
                    <h3 className="label-caps text-slate-400 mb-2">{cat.label}</h3>
                    <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-2 gap-2.5">
                      {cat.gates.map((type) => (
                        <DraggablePaletteGate
                          key={type}
                          type={type}
                          isChosen={quickGateType === type}
                          onQuickSelect={(t) => setQuickGateType(t)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}

          {/* CENTER: NAVY WIRE CANVAS + GATE INSPECTOR (or QASM EDITOR) */}
          <section
            aria-label="Circuit workspace"
            className={`${
              mobilePanel === "circuit" ? "flex" : "hidden xl:flex"
            } w-full ${
              mode === "visual" ? "xl:col-span-6" : "xl:col-span-8"
            } flex-col gap-4 min-w-0`}
          >
            {mode === "visual" ? (
              <>
                {/* Keyboard-Accessible Add Gate Bar */}
                <div className="bg-white rounded-xl border border-[#D5DBE1] p-3.5 flex flex-wrap items-end gap-3">
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#475569]">Gate</span>
                    <select
                      value={quickGateType}
                      onChange={(e) => setQuickGateType(e.target.value as GateType)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-semibold text-[#0D1B2A]"
                    >
                      {ALL_GATE_TYPES.map((g) => (
                        <option key={g} value={g}>
                          {GATE_INFO[g].symbol} — {GATE_INFO[g].name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#475569]">Wire</span>
                    <select
                      value={Math.min(quickWire, qubits - 1)}
                      onChange={(e) => setQuickWire(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold text-[#0D1B2A]"
                    >
                      {Array.from({ length: qubits }).map((_, q) => (
                        <option key={q} value={q}>
                          q[{q}]
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#475569]">Step</span>
                    <select
                      value={Math.min(quickStep, steps - 1)}
                      onChange={(e) => setQuickStep(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold text-[#0D1B2A]"
                    >
                      {Array.from({ length: steps }).map((_, s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handleQuickAddGate}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add gate</span>
                  </button>
                </div>

                {/* Navy Wireboard with SVG Connectors */}
                <div className="rounded-xl bg-[#0D1B2A] border border-[#233B54] p-4 sm:p-5 text-white">
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
                    <span>Click any placed gate to inspect or edit</span>
                    <span className="font-mono text-slate-400">Scroll horizontally →</span>
                  </div>

                  <div className="overflow-x-auto pb-2">
                    <div className="flex items-start min-w-max">
                      {/* Qubit wire labels */}
                      <div className="flex flex-col shrink-0 pr-3">
                        {Array.from({ length: qubits }).map((_, q) => (
                          <div
                            key={q}
                            className="h-14 flex items-center justify-end font-mono text-xs font-semibold text-[#2BC48A]"
                          >
                            q[{q}] |0⟩
                          </div>
                        ))}
                      </div>

                      {/* Grid + SVG Connector Overlay */}
                      <div className="relative bg-[#091420] rounded-lg border border-[#233B54]">
                        {/* Vertical SVG connectors */}
                        <svg
                          aria-hidden="true"
                          width={steps * 56}
                          height={qubits * 56}
                          className="absolute inset-0 pointer-events-none z-10"
                        >
                          {connectors.map((conn) => {
                            const x = conn.step * 56 + 28;
                            const y1 = conn.y1 * 56 + 28;
                            const y2 = conn.y2 * 56 + 28;
                            return (
                              <line
                                key={conn.id}
                                x1={x}
                                y1={y1}
                                x2={x}
                                y2={y2}
                                stroke="#F59E0B"
                                strokeWidth={2.5}
                              />
                            );
                          })}
                        </svg>

                        {/* Cells */}
                        <div className="flex flex-col">
                          {Array.from({ length: qubits }).map((_, q) => (
                            <div key={q} className="flex">
                              {Array.from({ length: steps }).map((_, s) => {
                                const gateInCell = gates.find(
                                  (g) => g.qubit === q && g.step === s
                                );
                                const secondaryMarker = markerMap.get(`${q}-${s}`);
                                return (
                                  <WireCell
                                    key={`${q}-${s}`}
                                    qubit={q}
                                    step={s}
                                    gateInCell={gateInCell}
                                    secondaryMarker={secondaryMarker}
                                    selectedGateId={selectedGateId}
                                    onSelectGate={(id) => setSelectedGateId(id)}
                                  />
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inline Gate Inspector (Replaces native window.prompt) */}
                <div className="bg-white rounded-xl border border-[#D5DBE1] p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h2 className="text-sm font-bold text-[#0D1B2A]">Gate inspector</h2>
                    {selectedGate && (
                      <button
                        type="button"
                        onClick={() => {
                          removeGate(selectedGate.id);
                          setSelectedGateId(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEF2F2] border border-[#F8C9C6] text-[#B42318] text-xs font-semibold hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove gate</span>
                      </button>
                    )}
                  </div>

                  {!selectedGate ? (
                    <p className="text-xs text-[#475569]">
                      Select any placed gate on the canvas (or add a gate above) to edit target wires, Toffoli controls, rotation angles, or remove it.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-[#E6E9EC]">
                      <div>
                        <span className="text-xs text-[#475569] block">Selected gate</span>
                        <span className="text-sm font-bold text-[#0D1B2A] font-mono">
                          {GATE_INFO[selectedGate.type].name} ({GATE_INFO[selectedGate.type].symbol})
                        </span>
                        <span className="text-xs text-[#475569] block font-mono">
                          Step {selectedGate.step} · Wire q[{selectedGate.qubit}]
                        </span>
                      </div>

                      {(selectedGate.type === "CNOT" || selectedGate.type === "SWAP") && (
                        <>
                          <label className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold text-[#475569]">
                              {selectedGate.type === "CNOT" ? "Control qubit" : "Qubit A"}
                            </span>
                            <select
                              value={selectedGate.qubit}
                              onChange={(e) => {
                                const q = Number(e.target.value);
                                const curTarget = resolveGateWires(selectedGate, qubits).targets[0];
                                const nextTarget =
                                  curTarget === q ? (q === 0 ? 1 : 0) : curTarget;
                                updateGate(selectedGate.id, { qubit: q, target: nextTarget });
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold"
                            >
                              {Array.from({ length: qubits }).map((_, q) => (
                                <option key={q} value={q}>
                                  q[{q}]
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold text-[#475569]">
                              {selectedGate.type === "CNOT" ? "Target qubit" : "Qubit B"}
                            </span>
                            <select
                              value={resolveGateWires(selectedGate, qubits).targets[0]}
                              onChange={(e) =>
                                updateGate(selectedGate.id, { target: Number(e.target.value) })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold"
                            >
                              {Array.from({ length: qubits }).map((_, q) => (
                                <option key={q} value={q} disabled={q === selectedGate.qubit}>
                                  q[{q}]
                                </option>
                              ))}
                            </select>
                          </label>
                        </>
                      )}

                      {selectedGate.type === "Toffoli" &&
                        (() => {
                          const w = resolveGateWires(selectedGate, qubits);
                          const c1 = w.controls[0];
                          const c2 = w.controls[1];
                          const t = w.targets[0];
                          return (
                            <>
                              <label className="flex flex-col gap-1 text-xs">
                                <span className="font-semibold text-[#475569]">Control 1</span>
                                <select
                                  value={c1}
                                  onChange={(e) => {
                                    const nextC1 = Number(e.target.value);
                                    updateGate(selectedGate.id, {
                                      qubit: nextC1,
                                      controls: [nextC1, c2],
                                      target: t,
                                    });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold"
                                >
                                  {Array.from({ length: qubits }).map((_, q) => (
                                    <option key={q} value={q} disabled={q === c2 || q === t}>
                                      q[{q}]
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1 text-xs">
                                <span className="font-semibold text-[#475569]">Control 2</span>
                                <select
                                  value={c2}
                                  onChange={(e) => {
                                    const nextC2 = Number(e.target.value);
                                    updateGate(selectedGate.id, {
                                      controls: [c1, nextC2],
                                      target: t,
                                    });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold"
                                >
                                  {Array.from({ length: qubits }).map((_, q) => (
                                    <option key={q} value={q} disabled={q === c1 || q === t}>
                                      q[{q}]
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1 text-xs">
                                <span className="font-semibold text-[#475569]">Target qubit</span>
                                <select
                                  value={t}
                                  onChange={(e) =>
                                    updateGate(selectedGate.id, {
                                      controls: [c1, c2],
                                      target: Number(e.target.value),
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono font-semibold"
                                >
                                  {Array.from({ length: qubits }).map((_, q) => (
                                    <option key={q} value={q} disabled={q === c1 || q === c2}>
                                      q[{q}]
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </>
                          );
                        })()}

                      {(selectedGate.type === "Rx" ||
                        selectedGate.type === "Ry" ||
                        selectedGate.type === "Rz") && (
                        <div className="flex flex-wrap items-end gap-2">
                          <label className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold text-[#475569]">Angle θ (rad)</span>
                            <input
                              type="number"
                              step="0.01"
                              value={selectedGate.params?.theta ?? 0.7854}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (!Number.isNaN(val)) {
                                  updateGate(selectedGate.id, { params: { theta: val } });
                                }
                              }}
                              className="w-28 px-2.5 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs font-mono"
                            />
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {ROTATION_PRESETS.map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() =>
                                  updateGate(selectedGate.id, {
                                    params: { theta: Number(p.value.toFixed(4)) },
                                  })
                                }
                                className="px-2 py-1.5 rounded border border-[#D5DBE1] bg-[#F8FAFC] hover:border-[#1A73E8] text-xs font-mono text-[#0D1B2A]"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* OPENQASM 3.0 CODE EDITOR */
              <div className="rounded-xl border border-[#233B54] bg-[#0D1B2A] text-white overflow-hidden flex flex-col min-h-[420px]">
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#13263A] border-b border-[#233B54]">
                  <span className="text-xs font-mono text-slate-300">
                    circuit.qasm (OpenQASM 3.0)
                  </span>
                  <button
                    type="button"
                    onClick={switchToVisual}
                    className="text-xs font-semibold text-[#2BC48A] hover:underline"
                  >
                    Apply & switch to visual →
                  </button>
                </div>

                <div className="flex-1 flex overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="py-4 pl-3 pr-2 select-none font-mono text-xs text-slate-500 bg-[#091420] border-r border-[#233B54] text-right"
                  >
                    {codeValue.split("\n").map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <label htmlFor="qasm-editor" className="sr-only">
                    OpenQASM 3.0 circuit code
                  </label>
                  <textarea
                    id="qasm-editor"
                    value={codeValue}
                    onChange={(e) => setCodeValue(e.target.value)}
                    className="flex-1 w-full bg-transparent text-[#6FE7B7] font-mono text-sm p-4 resize-none focus:outline-none leading-relaxed min-h-[360px]"
                    spellCheck={false}
                    placeholder="Write OpenQASM 3.0 code..."
                  />
                </div>
              </div>
            )}
          </section>

          {/* RIGHT: RESULTS INSPECTOR */}
          <aside
            aria-label="Simulation results"
            className={`${
              mobilePanel === "results" ? "flex" : "hidden xl:flex"
            } w-full xl:col-span-4 bg-white rounded-xl border border-[#D5DBE1] p-5 flex-col gap-5`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E9EC]">
              <h2 className="text-base font-bold text-[#0D1B2A]">Results inspector</h2>
              {executionTime !== null && (
                <StatusBadge tone="success" label={`${executionTime.toFixed(0)} ms`} />
              )}
            </div>

            {isSimulating && (
              <div
                aria-live="polite"
                className="p-4 rounded-lg bg-[#EBF3FE] border border-[#BFD8FA] text-sm text-[#1A73E8] font-medium flex items-center gap-2"
              >
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Simulating circuit on {backend}...</span>
              </div>
            )}

            {!isSimulating && !simResult && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] text-sm text-[#475569] leading-relaxed">
                Add gates to the circuit canvas (or write OpenQASM) and choose{" "}
                <strong className="text-[#0D1B2A]">Run simulation</strong> to inspect measurement probabilities, statevectors, and single-qubit Bloch orientation.
              </div>
            )}

            {/* Single-Qubit Bloch Sphere (Only for 1-qubit unmeasured statevector) */}
            {blochAngles && statevectorEntries && (
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-[#0D1B2A]">Bloch sphere (1 qubit)</h3>
                <div className="w-48 mx-auto">
                  <BlochSphere theta={blochAngles.theta} phi={blochAngles.phi} />
                </div>
                <p className="text-xs text-[#475569] font-mono text-center">
                  θ = {blochAngles.theta.toFixed(3)} rad · φ = {blochAngles.phi.toFixed(3)} rad
                </p>
              </div>
            )}

            {/* Statevector Probabilities */}
            {statevectorEntries && (
              <div className="flex flex-col gap-2.5">
                <h3 className="text-sm font-bold text-[#0D1B2A]">Statevector probabilities</h3>
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                  {statevectorEntries.map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC]"
                    >
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="font-bold text-[#0D1B2A]">{entry.label}</span>
                        <span className="text-[#475569]">
                          {(entry.prob * 100).toFixed(1)}% · ({entry.amplitude.re.toFixed(2)}
                          {entry.amplitude.im >= 0 ? "+" : ""}
                          {entry.amplitude.im.toFixed(2)}i)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#E6E9EC] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2BC48A] rounded-full"
                          style={{ width: `${(entry.prob * 100).toFixed(1)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Measurement Probabilities & Counts */}
            {probabilities && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0D1B2A]">
                    {simResult?.counts ? "Measurement counts & probabilities" : "Outcome probabilities"}
                  </h3>
                  {simResult?.metadata?.backend && (
                    <span className="text-xs font-mono text-[#475569]">
                      {simResult.metadata.backend}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                  {Object.entries(probabilities)
                    .sort(([, a], [, b]) => b - a)
                    .map(([state, prob]) => {
                      const count = simResult?.counts?.[state];
                      return (
                        <div
                          key={state}
                          className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC]"
                        >
                          <div className="flex items-center justify-between text-xs font-mono mb-1">
                            <span className="font-bold text-[#0D1B2A]">|{state}⟩</span>
                            <span className="text-[#475569]">
                              {count !== undefined ? `${count} shots · ` : ""}
                              {(prob * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2 w-full bg-[#E6E9EC] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1A73E8] rounded-full"
                              style={{ width: `${Math.min(100, prob * 100).toFixed(1)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </aside>
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDragGate ? (
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-lg border font-mono text-xs font-bold shadow-xl ${GATE_INFO[activeDragGate].color}`}
            >
              {GATE_INFO[activeDragGate].symbol}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* DIALOG 1: CIRCUIT DIAGRAM */}
      <AccessibleDialog
        open={showDiagramModal && Boolean(diagramData)}
        onClose={() => setShowDiagramModal(false)}
        title="Quantum circuit diagram"
        description={
          diagramData
            ? `${diagramData.qubits} qubits · Depth ${diagramData.depth} · ${diagramData.gate_count} gates`
            : undefined
        }
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={handleCopyDiagram}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              {copiedDiagram ? (
                <Check className="w-4 h-4 text-[#126345]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedDiagram ? "Copied" : "Copy diagram"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDiagramModal(false)}
              className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2]"
            >
              Close
            </button>
          </>
        }
      >
        <pre className="p-4 rounded-xl bg-[#0D1B2A] text-[#6FE7B7] font-mono text-xs overflow-x-auto leading-relaxed">
          {diagramData?.diagram}
        </pre>
      </AccessibleDialog>

      {/* DIALOG 2: AI OPTIMIZER */}
      <AccessibleDialog
        open={showOptimizeModal && Boolean(optimizeData)}
        onClose={() => setShowOptimizeModal(false)}
        title="Circuit audit & optimization"
        description="Static depth check, adjacent cancellation audit, and NISQ readiness score."
        maxWidthClass="max-w-2xl"
        footer={
          <button
            type="button"
            onClick={() => setShowOptimizeModal(false)}
            className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2]"
          >
            Done
          </button>
        }
      >
        {optimizeData && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC] text-center">
                <p className="text-xs font-semibold text-[#475569] uppercase">NISQ readiness</p>
                <p className="text-2xl font-bold text-[#1A73E8] mt-1">
                  {optimizeData.nisq_readiness_score}/100
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC] text-center">
                <p className="text-xs font-semibold text-[#475569] uppercase">Circuit depth</p>
                <p className="text-2xl font-bold text-[#0D1B2A] mt-1">
                  {optimizeData.circuit_depth}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC] text-center">
                <p className="text-xs font-semibold text-[#475569] uppercase">Cancellations</p>
                <p className="text-2xl font-bold text-[#0D1B2A] mt-1">
                  {optimizeData.cancellations_found}
                </p>
              </div>
            </div>

            {optimizeData.cancellation_details?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#FEF7E6] border border-[#F7DF9C] text-[#925700]">
                <p className="text-xs font-bold mb-1.5">Redundant adjacent gates:</p>
                <ul className="space-y-1 text-xs list-disc pl-4">
                  {optimizeData.cancellation_details.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-[#0D1B2A] uppercase">Recommendations</p>
              {optimizeData.recommendations?.map((r, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] text-xs text-[#1E293B]"
                >
                  {r}
                </div>
              ))}
            </div>
          </div>
        )}
      </AccessibleDialog>

      {/* DIALOG 3: CHALLENGE GRADING */}
      <AccessibleDialog
        open={showGradingModal && Boolean(gradeResult)}
        onClose={() => setShowGradingModal(false)}
        title={gradeResult?.passed ? "Challenge passed" : "Challenge test cases"}
        description={
          gradeResult
            ? `Score: ${gradeResult.score}% · +${gradeResult.xp_awarded} XP`
            : undefined
        }
        footer={
          <button
            type="button"
            onClick={() => setShowGradingModal(false)}
            className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2]"
          >
            {gradeResult?.passed ? "Continue" : "Modify circuit"}
          </button>
        }
      >
        {gradeResult && (
          <div className="flex flex-col gap-4">
            <InlineAlert
              tone={gradeResult.passed ? "success" : "warning"}
              message={gradeResult.feedback}
            />

            <div className="flex flex-col gap-2">
              {gradeResult.test_cases.map((tc, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[#0D1B2A]">{tc.name}</p>
                    <p className="text-xs text-[#475569] mt-0.5">{tc.details}</p>
                  </div>
                  {tc.passed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#126345] shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Passed</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B42318] shrink-0">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Failed</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </AccessibleDialog>

      {/* DIALOG 4: SAVE CIRCUIT */}
      <AccessibleDialog
        open={showSaveModal}
        onClose={() => {
          setShowSaveModal(false);
          setSaveName("");
        }}
        title="Save circuit"
        description="Name your circuit to save it to your library."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setShowSaveModal(false);
                setSaveName("");
              }}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!saveName.trim()}
              onClick={() => {
                if (saveName.trim()) {
                  const savedLabel = saveName.trim();
                  void saveCircuit(savedLabel);
                  setShowSaveModal(false);
                  setSaveName("");
                  setStatusNotice(`Saved circuit "${savedLabel}".`);
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2] disabled:opacity-50"
            >
              Save circuit
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="save-circuit-name" className="text-sm font-medium text-[#0D1B2A]">
            Circuit name
          </label>
          <input
            id="save-circuit-name"
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="e.g. Bell State Generator"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-sm text-[#0D1B2A] focus:border-[#1A73E8] focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && saveName.trim()) {
                const savedLabel = saveName.trim();
                void saveCircuit(savedLabel);
                setShowSaveModal(false);
                setSaveName("");
                setStatusNotice(`Saved circuit "${savedLabel}".`);
              }
            }}
          />
        </div>
      </AccessibleDialog>
    </div>
  );
}
