import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  createRemoteCircuit,
  deleteRemoteCircuit,
  fetchRemoteCircuits,
  getAuthToken,
  touchRemoteCircuit,
} from "@/lib/api";

export type GateType =
  | "H"
  | "X"
  | "Y"
  | "Z"
  | "S"
  | "T"
  | "CNOT"
  | "SWAP"
  | "Toffoli"
  | "Rx"
  | "Ry"
  | "Rz"
  | "M";

export interface GateInstance {
  id: string;
  type: GateType;
  qubit: number;
  step: number;
  target?: number;
  controls?: number[];
  params?: Record<string, number>;
}

export const GATE_INFO: Record<
  GateType,
  { name: string; symbol: string; description: string; color: string }
> = {
  H: { name: "Hadamard", symbol: "H", description: "Creates superposition", color: "bg-[#1A73E8]/20 text-[#7CB7FF] border-[#1A73E8]/60" },
  X: { name: "Pauli-X", symbol: "X", description: "Bit flip (NOT gate)", color: "bg-[#2BC48A]/20 text-[#6FE7B7] border-[#2BC48A]/60" },
  Y: { name: "Pauli-Y", symbol: "Y", description: "Bit + phase flip", color: "bg-[#2BC48A]/20 text-[#6FE7B7] border-[#2BC48A]/60" },
  Z: { name: "Pauli-Z", symbol: "Z", description: "Phase flip", color: "bg-[#2BC48A]/20 text-[#6FE7B7] border-[#2BC48A]/60" },
  S: { name: "S Phase", symbol: "S", description: "π/2 phase gate", color: "bg-[#1A73E8]/20 text-[#7CB7FF] border-[#1A73E8]/60" },
  T: { name: "T Gate", symbol: "T", description: "π/4 phase gate", color: "bg-[#1A73E8]/20 text-[#7CB7FF] border-[#1A73E8]/60" },
  CNOT: { name: "CNOT", symbol: "CX", description: "Controlled NOT", color: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/60" },
  SWAP: { name: "SWAP", symbol: "SW", description: "Swap two qubits", color: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/60" },
  Toffoli: { name: "Toffoli", symbol: "CCX", description: "Double-controlled NOT", color: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/60" },
  Rx: { name: "Rx Rotation", symbol: "Rx", description: "X-axis rotation", color: "bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/60" },
  Ry: { name: "Ry Rotation", symbol: "Ry", description: "Y-axis rotation", color: "bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/60" },
  Rz: { name: "Rz Rotation", symbol: "Rz", description: "Z-axis rotation", color: "bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/60" },
  M: { name: "Measure", symbol: "M", description: "Measure qubit", color: "bg-[#94A3B8]/20 text-[#E2E8F0] border-[#94A3B8]/60" },
};

export interface SavedCircuit {
  id: string;
  name: string;
  qubits: number;
  gates: GateInstance[];
  createdAt: number;
  accessedAt?: number;
}

interface CircuitState {
  qubits: number;
  steps: number;
  gates: GateInstance[];
  savedCircuits: SavedCircuit[];
  history: GateInstance[][];
  historyIndex: number;
  activeChallenge: { id: string; title: string; objective: string; xp: number } | null;
  setActiveChallenge: (
    challenge: { id: string; title: string; objective: string; xp: number } | null
  ) => void;
  setQubits: (n: number) => void;
  addGate: (gate: GateInstance) => void;
  removeGate: (id: string) => void;
  updateGate: (id: string, updates: Partial<GateInstance>) => void;
  clearCircuit: () => void;
  loadGates: (gates: GateInstance[]) => void;
  loadCircuit: (circuit: SavedCircuit) => void;
  saveCircuit: (name: string) => Promise<void>;
  deleteSavedCircuit: (id: string) => Promise<void>;
  hydrateCircuitsFromBackend: () => Promise<void>;
  undo: () => void;
  redo: () => void;
}

const pushHistory = (state: CircuitState, newGates: GateInstance[]) => {
  const newHistory = state.history.slice(0, state.historyIndex + 1);
  newHistory.push(newGates);
  return {
    gates: newGates,
    history: newHistory,
    historyIndex: newHistory.length - 1,
  };
};

export const useCircuitStore = create<CircuitState>()(
  persist(
    (set, get) => ({
      qubits: 2,
      steps: 12,
      gates: [],
      savedCircuits: [],
      activeChallenge: null,
      history: [[]],
      historyIndex: 0,

      setActiveChallenge: (challenge) => set({ activeChallenge: challenge }),

      setQubits: (n) =>
        set((state) => {
          const newCount = Math.max(1, Math.min(10, n));
          const newGates = state.gates.filter(
            (g) =>
              g.qubit < newCount &&
              (g.target === undefined || g.target < newCount) &&
              (!g.controls || g.controls.every((c) => c < newCount))
          );
          return { qubits: newCount, ...pushHistory(state, newGates) };
        }),

      addGate: (gate) =>
        set((state) => {
          const newSteps = Math.max(state.steps, gate.step + 2);
          return { ...pushHistory(state, [...state.gates, gate]), steps: newSteps };
        }),

      removeGate: (id) =>
        set((state) => pushHistory(state, state.gates.filter((g) => g.id !== id))),

      updateGate: (id, updates) =>
        set((state) => {
          const newGates = state.gates.map((g) => (g.id === id ? { ...g, ...updates } : g));
          const maxStep = newGates.length > 0 ? Math.max(...newGates.map((g) => g.step)) : 0;
          const newSteps = Math.max(state.steps, maxStep + 2);
          return { ...pushHistory(state, newGates), steps: newSteps };
        }),

      clearCircuit: () => set((state) => pushHistory(state, [])),

      loadGates: (gates) =>
        set((state) => {
          const maxStep = gates.length > 0 ? Math.max(...gates.map((g) => g.step)) : 0;
          const newSteps = Math.max(12, maxStep + 2);
          return { ...pushHistory(state, gates), steps: newSteps };
        }),

      loadCircuit: (circuit) => {
        set((state) => {
          const maxStep =
            circuit.gates.length > 0 ? Math.max(...circuit.gates.map((g) => g.step)) : 0;
          const newSteps = Math.max(12, maxStep + 2);

          const updatedSavedCircuits = state.savedCircuits.map((c) =>
            c.id === circuit.id ? { ...c, accessedAt: Date.now() } : c
          );

          return {
            qubits: circuit.qubits,
            steps: newSteps,
            savedCircuits: updatedSavedCircuits,
            ...pushHistory(state, circuit.gates),
          };
        });
        if (getAuthToken() && /^\d+$/.test(circuit.id)) {
          void touchRemoteCircuit(circuit.id).catch(() => {});
        }
      },

      hydrateCircuitsFromBackend: async () => {
        if (!getAuthToken()) return;
        try {
          const remote = await fetchRemoteCircuits();
          set({
            savedCircuits: remote.map((c) => ({
              id: c.id,
              name: c.name,
              qubits: c.qubits,
              gates: c.gates as GateInstance[],
              createdAt: c.createdAt,
              accessedAt: c.accessedAt,
            })),
          });
        } catch {
          // Keep existing local circuits if request fails
        }
      },

      saveCircuit: async (name) => {
        const { qubits, gates } = get();
        const gatesCopy = gates.map((g) => ({ ...g }));
        const now = Date.now();

        if (getAuthToken()) {
          try {
            const saved = await createRemoteCircuit({
              name,
              qubits,
              gates: gatesCopy,
              createdAt: now,
            });
            set((state) => ({
              savedCircuits: [
                {
                  id: saved.id,
                  name: saved.name,
                  qubits: saved.qubits,
                  gates: saved.gates as GateInstance[],
                  createdAt: saved.createdAt,
                  accessedAt: saved.accessedAt,
                },
                ...state.savedCircuits,
              ],
            }));
            return;
          } catch {
            // Fall through to local save if API unreachable
          }
        }

        set((state) => ({
          savedCircuits: [
            {
              id: now.toString() + Math.random().toString(36).substring(7),
              name,
              qubits,
              gates: gatesCopy,
              createdAt: now,
            },
            ...state.savedCircuits,
          ],
        }));
      },

      deleteSavedCircuit: async (id) => {
        set((state) => ({
          savedCircuits: state.savedCircuits.filter((c) => c.id !== id),
        }));
        if (getAuthToken() && /^\d+$/.test(id)) {
          try {
            await deleteRemoteCircuit(id);
          } catch {
            // Non-fatal
          }
        }
      },

      undo: () =>
        set((state) => {
          if (state.historyIndex > 0) {
            const newIndex = state.historyIndex - 1;
            return { gates: state.history[newIndex], historyIndex: newIndex };
          }
          return {};
        }),

      redo: () =>
        set((state) => {
          if (state.historyIndex < state.history.length - 1) {
            const newIndex = state.historyIndex + 1;
            return { gates: state.history[newIndex], historyIndex: newIndex };
          }
          return {};
        }),
    }),
    {
      name: "qfree-circuit-storage",
      partialize: (state) => ({ savedCircuits: state.savedCircuits }),
    }
  )
);
