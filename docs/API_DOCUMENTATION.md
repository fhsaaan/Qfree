# freeQ (SIH26140) — API & Architecture Documentation

**Problem Statement:** AI-Based Interactive Quantum Algorithm Learning Platform  
**System Version:** v2.4.1  
**FastAPI Interactive Swagger UI:** `http://localhost:8000/docs`  
**FastAPI ReDoc:** `http://localhost:8000/redoc`

---

## 1. System Architecture Overview

freeQ is an end-to-end interactive quantum computing educational and simulation platform composed of:
1. **Frontend:** Next.js 14+ (App Router), TypeScript, TailwindCSS, `@dnd-kit` visual drag-and-drop circuit canvas, Three.js 3D Bloch sphere, and Katex mathematical typography.
2. **Backend API:** FastAPI (Python 3.11+ / 3.13) high-performance async REST service.
3. **Multi-Framework Quantum Simulation Engine:**
   - **Qiskit Aer:** IBM Quantum full statevector and shot-based quantum circuit simulation.
   - **Cirq:** Google Quantum AI simulator.
   - **PennyLane:** Xanadu differentiable and hybrid quantum machine learning device.
   - **qBraid Cloud Adapter:** Emulated multi-device cloud quantum runtime with device profiling.
4. **Automated Assessment & Grading Engine:** Automated quantum circuit verification against test cases using statevector fidelity calculations ($|\langle \psi_{target} | \psi_{sub} \rangle|^2$) and ground state energy minimization.
5. **AI Tutor & Intelligence Layer:** Context-aware tutoring engine with local quantum knowledge base fallback, real-time circuit static optimization, and NISQ readiness scoring.

---

## 2. API Endpoints Reference

### 2.1 Simulation Engine (D3)

#### `POST /api/simulate-sync`
Synchronously simulates a quantum circuit using the specified quantum SDK backend.

- **Request Body (`SimulationRequest`):**
```json
{
  "circuit": {
    "qubits": 2,
    "classical_bits": 2,
    "gates": [
      { "name": "h", "targets": [0] },
      { "name": "cx", "targets": [1], "controls": [0] }
    ],
    "measurements": [
      { "qubit": 0, "cbit": 0 },
      { "qubit": 1, "cbit": 1 }
    ]
  },
  "options": {
    "shots": 1024,
    "backend_name": "qiskit"
  }
}
```

- **Supported Backends:** `"qiskit"`, `"cirq"`, `"pennylane"`, `"qbraid"`.
- **Response (`SimulationResult`):**
```json
{
  "counts": { "00": 519, "11": 505 },
  "probabilities": { "00": 0.5068, "11": 0.4932 },
  "statevector": null,
  "metadata": {
    "backend": "qiskit-aer",
    "shots": 1024
  }
}
```

#### `GET /api/backends`
Lists available quantum backends with provider details, maximum qubits, and hardware capability.

---

### 2.2 Visualization & Circuit Diagram (D4)

#### `POST /api/circuit-diagram`
Renders formatted ASCII circuit diagrams for both visually constructed and code-defined OpenQASM circuits.

- **Request Body:**
```json
{
  "circuit": {
    "qubits": 2,
    "gates": [
      { "name": "h", "targets": [0] },
      { "name": "cx", "targets": [1], "controls": [0] }
    ]
  }
}
```
- **Response:**
```json
{
  "diagram": "q_0: ──■──\n     ┌─┴─┐\nq_1: ┤ X ├\n     └───┘",
  "format": "text",
  "qubits": 2,
  "depth": 2,
  "gate_count": 2
}
```

---

### 2.3 Automated Challenge Assessment & Grading (D5)

#### `POST /api/challenges/grade`
Automated test runner that evaluates submitted circuits against algorithmic test criteria.

- **Request Body:**
```json
{
  "challenge_id": "bell-state",
  "circuit": {
    "qubits": 2,
    "gates": [
      { "name": "h", "targets": [0] },
      { "name": "cx", "targets": [1], "controls": [0] }
    ]
  }
}
```
- **Response:**
```json
{
  "challenge_id": "bell-state",
  "passed": true,
  "score": 99,
  "xp_awarded": 100,
  "feedback": "Outstanding! You constructed the Bell state |Phi+> with high fidelity.",
  "test_cases": [
    {
      "name": "Superposition & Entanglement Generation",
      "passed": true,
      "details": "Includes two-qubit entangling gate (CNOT)"
    },
    {
      "name": "State Fidelity Target (|Phi+>)",
      "passed": true,
      "details": "Measured fidelity: 99.8% (threshold >= 95%)"
    }
  ]
}
```

---

### 2.4 Circuit Static Optimization & NISQ Audit (Cross-Cutting AI)

#### `POST /api/circuit/optimize`
Performs static analysis of circuit depth, self-inverse gate cancellations ($H \cdot H = I$, $X \cdot X = I$), rotation merging, and NISQ device readiness scoring.

- **Response:**
```json
{
  "qubits": 2,
  "total_gates": 4,
  "circuit_depth": 2,
  "gate_counts": { "H": 2, "CNOT": 1, "X": 1 },
  "cancellations_found": 0,
  "cancellation_details": [],
  "recommendations": [
    "Circuit contains 1 entangling two-qubit gate(s). In physical NISQ devices, two-qubit gates introduce ~10x higher error rates than single-qubit gates."
  ],
  "nisq_readiness_score": 91
}
```

---

### 2.5 Instructor Cohort Analytics (O6, D5, D6)

#### `GET /api/cohort/analytics`
Returns cohort-level curriculum progression, quiz scores, and challenge success rates for the Instructor Dashboard.

---

### 2.6 AI Tutor Chat & Assistance (Cross-Cutting AI)

#### `POST /api/ai-tutor`
Handles conversational AI queries about quantum algorithms, circuit troubleshooting, and mathematical concepts with smart suggestions.

---

## 3. Deployment & Cloud Readiness (D6)

- **Docker Compose (Development):** `docker-compose.yml` (FastAPI + Next.js + Redis + Celery)
- **Docker Compose (Production):** `docker-compose.prod.yml`
- **Frontend Port:** `http://localhost:3000`
- **Backend API Port:** `http://localhost:8000`
