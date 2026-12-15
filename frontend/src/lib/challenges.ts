import type { GateInstance } from "@/store/circuit";

export interface QuantumChallenge {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  xp: number;
  description: string;
  hint: string;
  objective: string;
  relatedModuleId: string;
  starterQubits: number;
  starterGates: GateInstance[];
}

export const CHALLENGES: QuantumChallenge[] = [
  {
    id: "bell-state",
    title: "Daily Dirac",
    difficulty: "Beginner",
    xp: 100,
    description:
      "Construct the maximally entangled Bell state |Φ+⟩ using a Hadamard gate and a CNOT gate. Optimize for minimum circuit depth.",
    hint: "Apply H on qubit 0 to create superposition, then apply CNOT(0→1) to entangle.",
    objective: "Create |Φ+⟩ = (|00⟩ + |11⟩)/√2",
    relatedModuleId: "m03",
    starterQubits: 2,
    starterGates: [{ id: "H-0-0", type: "H", qubit: 0, step: 0 }],
  },
  {
    id: "vqe-h2",
    title: "Daily VQE",
    difficulty: "Intermediate",
    xp: 150,
    description:
      "Build and tune a variational ansatz for the H₂ Hamiltonian ground state. Adjust the Ry angles to minimize energy.",
    hint: "Select the Ry gate on q[0] in the inspector and tune θ (e.g., -0.45 rad) before CNOT(0→1).",
    objective: "Achieve chemical accuracy (< 0.15 Ha error vs -1.137 Ha)",
    relatedModuleId: "m10",
    starterQubits: 2,
    starterGates: [
      { id: "Ry-0-0", type: "Ry", qubit: 0, step: 0, params: { theta: 0.2 } },
      { id: "Ry-1-0", type: "Ry", qubit: 1, step: 0, params: { theta: 0.0 } },
      { id: "CNOT-0-1", type: "CNOT", qubit: 0, step: 1, target: 1 },
    ],
  },
  {
    id: "error-code",
    title: "Error Code",
    difficulty: "Advanced",
    xp: 200,
    description:
      "Implement a 3-qubit bit-flip repetition encoder that maps |0⟩ → |000⟩ and |1⟩ → |111⟩ across three qubits.",
    hint: "Allocate 3 qubits and entangle ancilla qubits q[1] and q[2] from data qubit q[0] using CNOT gates.",
    objective: "Encode logical qubit state into 3-qubit repetition code",
    relatedModuleId: "m14",
    starterQubits: 3,
    starterGates: [{ id: "CNOT-0-0", type: "CNOT", qubit: 0, step: 0, target: 1 }],
  },
  {
    id: "grover-101",
    title: "Weekly Grover",
    difficulty: "Advanced",
    xp: 500,
    description:
      "Implement a 3-qubit Grover's search circuit using Hadamards, an oracle marking |101⟩, and a diffusion operator.",
    hint: "Put all 3 qubits in superposition with H, build the |101⟩ phase oracle (X on q[1], CCZ, X on q[1]), and apply the diffuser.",
    objective: "Amplify |101⟩ probability >= 70%",
    relatedModuleId: "m07",
    starterQubits: 3,
    starterGates: [
      { id: "H-0-0", type: "H", qubit: 0, step: 0 },
      { id: "H-1-0", type: "H", qubit: 1, step: 0 },
      { id: "H-2-0", type: "H", qubit: 2, step: 0 },
    ],
  },
];

export const CHALLENGE_BY_MODULE: Record<string, QuantumChallenge> = {
  m03: CHALLENGES[0],
  m07: CHALLENGES[3],
  m10: CHALLENGES[1],
  m14: CHALLENGES[2],
};
