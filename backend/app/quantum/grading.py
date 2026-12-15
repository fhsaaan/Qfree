from typing import Any, Dict, List
import numpy as np

from app.quantum.adapters import QiskitAdapter
from app.schemas.circuit import Circuit, Gate


def statevector_fidelity(sv1: np.ndarray, sv2: np.ndarray) -> float:
    """Computes quantum state fidelity |<psi|phi>|^2."""
    inner = np.vdot(sv1, sv2)
    return float(np.abs(inner) ** 2)


def _run_statevector(adapter: QiskitAdapter, circuit: Circuit) -> tuple[np.ndarray | None, Dict[str, float], str | None]:
    clean_circuit = circuit.model_copy(update={"measurements": []})
    sim_result = adapter.run(clean_circuit, shots=1024)
    if sim_result.metadata.get("error"):
        return None, {}, sim_result.metadata["error"]

    if sim_result.statevector:
        sv = np.array([complex(c[0], c[1]) for c in sim_result.statevector], dtype=complex)
        probs = {format(i, f"0{circuit.qubits}b"): float(np.abs(sv[i]) ** 2) for i in range(len(sv))}
        return sv, probs, None

    count_sim = adapter.run(circuit, shots=1024)
    counts = count_sim.counts or {}
    shots = sum(counts.values()) or 1
    probs = {k: v / shots for k, v in counts.items()}
    return None, probs, count_sim.metadata.get("error")


def grade_challenge(challenge_id: str, circuit: Circuit) -> Dict[str, Any]:
    adapter = QiskitAdapter()
    sv, probs, sim_error = _run_statevector(adapter, circuit)

    if sim_error:
        return {
            "challenge_id": challenge_id,
            "passed": False,
            "score": 0,
            "xp_awarded": 0,
            "feedback": f"Simulation error: {sim_error}",
            "probabilities": {},
            "test_cases": [{"name": "Circuit Validation", "passed": False, "details": sim_error}],
        }

    test_cases: List[Dict[str, Any]] = []
    passed = False
    xp_awarded = 0
    feedback = ""
    score = 0

    if challenge_id == "bell-state":
        if circuit.qubits < 2 or sv is None:
            return {
                "challenge_id": challenge_id,
                "passed": False,
                "score": 0,
                "xp_awarded": 0,
                "feedback": "Circuit must have at least 2 qubits and simulate cleanly.",
                "probabilities": probs,
                "test_cases": [{"name": "Qubit count", "passed": False, "details": "Expected at least 2 qubits"}],
            }

        # Big-endian target |Phi+> on qubits 0 and 1 (|00...> + |11...>) / sqrt(2)
        target_sv = np.zeros(2 ** circuit.qubits, dtype=complex)
        target_sv[0] = 1.0 / np.sqrt(2)
        idx_11 = 0b11 << (circuit.qubits - 2)
        target_sv[idx_11] = 1.0 / np.sqrt(2)

        fidelity = statevector_fidelity(sv, target_sv)
        has_entanglement = any(g.name.lower() in ["cx", "cnot"] for g in circuit.gates)

        tc1 = {
            "name": "Superposition & Entanglement Generation",
            "passed": has_entanglement,
            "details": "Includes two-qubit entangling gate (CNOT)" if has_entanglement else "Missing CNOT gate for entanglement",
        }
        tc2 = {
            "name": "State Fidelity Target (|Phi+>)",
            "passed": fidelity >= 0.95,
            "details": f"Measured fidelity: {fidelity * 100:.1f}% (threshold >= 95%)",
        }
        test_cases = [tc1, tc2]
        passed = tc1["passed"] and tc2["passed"]
        score = int(round(fidelity * 100))
        xp_awarded = 100 if passed else 25
        feedback = (
            "Outstanding! You constructed the Bell state |Phi+> with high fidelity."
            if passed
            else f"Almost there! State fidelity is {fidelity * 100:.1f}%. Prepare superposition and entangle with CNOT."
        )

    elif challenge_id == "vqe-h2":
        if circuit.qubits < 2 or sv is None or len(sv) < 4:
            return {
                "challenge_id": challenge_id,
                "passed": False,
                "score": 0,
                "xp_awarded": 0,
                "feedback": "VQE H2 ansatz requires at least 2 qubits.",
                "probabilities": probs,
                "test_cases": [{"name": "2-Qubit Register", "passed": False, "details": f"Got {circuit.qubits} qubit(s)"}],
            }

        has_params = any(g.params and "theta" in g.params for g in circuit.gates)
        has_cx = any(g.name.lower() in ["cx", "cnot"] for g in circuit.gates)

        # STO-3G H2 Hamiltonian at R=0.735A: H = g0*I + g1*Z0 + g2*Z1 + g3*Z0Z1 + g4*X0X1
        g0, g1, g2, g3, g4 = -1.05, 0.39, -0.39, -0.01, 0.18
        p00 = probs.get("00", 0.0)
        p01 = probs.get("01", 0.0)
        p10 = probs.get("10", 0.0)
        p11 = probs.get("11", 0.0)

        z0 = p00 + p01 - p10 - p11
        z1 = p00 - p01 + p10 - p11
        z0z1 = p00 - p01 - p10 + p11
        x0x1 = float(2.0 * np.real(sv[0] * np.conj(sv[3]) + sv[1] * np.conj(sv[2])))

        energy = g0 + g1 * z0 + g2 * z1 + g3 * z0z1 + g4 * x0x1
        error = abs(energy - (-1.137))
        chemical_accuracy = error < 0.15

        tc1 = {
            "name": "Parameterized Ansatz Architecture",
            "passed": has_params and has_cx,
            "details": (
                "Variational rotation gates and entangler configured"
                if (has_params and has_cx)
                else "Add parameterized rotation gates (Ry/Rx) and CNOT"
            ),
        }
        tc2 = {
            "name": "Energy Optimization (Ground State Convergence)",
            "passed": chemical_accuracy,
            "details": f"Estimated energy: {energy:.4f} Ha (Error: {error:.4f} Ha, Target: -1.137 Ha)",
        }
        test_cases = [tc1, tc2]
        passed = tc1["passed"] and tc2["passed"]
        score = max(0, min(100, int(round((1.0 - error) * 100))))
        xp_awarded = 150 if passed else 35
        feedback = (
            f"Excellent! Ansatz converged to {energy:.4f} Ha, achieving target accuracy."
            if passed
            else f"Current energy is {energy:.4f} Ha. Tune rotation parameters to approach -1.137 Ha."
        )

    elif challenge_id == "error-code":
        has_3q = circuit.qubits >= 3
        cx_count = sum(1 for g in circuit.gates if g.name.lower() in ["cx", "cnot"])

        # Verify logical |1> on data qubit 0 encodes cleanly across the 3-qubit repetition code -> |111...>
        encoded_one_prob = 0.0
        if has_3q:
            probe = circuit.model_copy(
                update={
                    "gates": [Gate(name="X", targets=[0]), *circuit.gates],
                    "measurements": [],
                }
            )
            _, probe_probs, _ = _run_statevector(adapter, probe)
            encoded_one_prob = probe_probs.get("111" + ("0" * (circuit.qubits - 3)), 0.0)

        tc1 = {"name": "3-Qubit Register Allocation", "passed": has_3q, "details": f"{circuit.qubits} qubits"}
        tc2 = {
            "name": "Repetition Syndrome Encoding",
            "passed": cx_count >= 2,
            "details": f"Found {cx_count} CNOT gates for encoding",
        }
        tc3 = {
            "name": "Logical |1⟩ Encoding Fidelity",
            "passed": encoded_one_prob >= 0.95,
            "details": f"Encoded |111⟩ probability for |1⟩ input: {encoded_one_prob * 100:.1f}% (threshold >= 95%)",
        }
        test_cases = [tc1, tc2, tc3]
        passed = tc1["passed"] and tc2["passed"] and tc3["passed"]
        score = int(round(encoded_one_prob * 100)) if (tc1["passed"] and tc2["passed"]) else 40
        xp_awarded = 200 if passed else 50
        feedback = (
            "Bit-flip code successfully prepared and verified across 3-qubit register!"
            if passed
            else "Ensure you allocate 3 qubits and apply CNOT(0→1) and CNOT(0→2) to encode the logical state."
        )

    elif challenge_id == "grover-101":
        prob_101 = probs.get("101", 0.0)
        has_superposition = any(g.name.lower() == "h" for g in circuit.gates)
        has_multi_qubit = any(g.name.lower() in ["cx", "cnot", "cz", "ccx", "toffoli"] for g in circuit.gates)

        tc1 = {"name": "Search Space (3 Qubits)", "passed": circuit.qubits >= 3, "details": f"{circuit.qubits} qubits"}
        tc2 = {
            "name": "Superposition & Entangling Oracle/Diffuser",
            "passed": has_superposition and has_multi_qubit,
            "details": (
                "Uses Hadamard superposition and multi-qubit oracle/diffuser gates"
                if (has_superposition and has_multi_qubit)
                else "Requires Hadamard superposition and multi-qubit oracle/diffuser gates (not hardcoding X gates)"
            ),
        }
        tc3 = {
            "name": "Oracle Marking & Amplitude Amplification",
            "passed": prob_101 >= 0.70,
            "details": f"P(|101>) = {prob_101 * 100:.1f}% (Required >= 70%)",
        }
        test_cases = [tc1, tc2, tc3]
        passed = tc1["passed"] and tc2["passed"] and tc3["passed"]
        score = int(round(prob_101 * 100)) if tc2["passed"] else min(40, int(round(prob_101 * 40)))
        xp_awarded = 500 if passed else 100
        feedback = (
            f"Magnificent! Grover amplification achieved {prob_101 * 100:.1f}% probability on target |101>."
            if passed
            else f"Target state |101> probability is {prob_101 * 100:.1f}%. Build superposition with H, mark |101> with an oracle, and amplify with the diffuser."
        )

    else:
        passed = len(circuit.gates) > 0
        score = 80 if passed else 0
        xp_awarded = 50 if passed else 0
        test_cases = [{"name": "Circuit Execution", "passed": passed, "details": f"{len(circuit.gates)} gates simulated"}]
        feedback = "Circuit evaluated successfully."

    return {
        "challenge_id": challenge_id,
        "passed": passed,
        "score": score,
        "xp_awarded": xp_awarded,
        "feedback": feedback,
        "probabilities": probs,
        "test_cases": test_cases,
    }
