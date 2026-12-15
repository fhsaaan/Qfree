from typing import Any, Dict, List
from app.schemas.circuit import Circuit


def analyze_and_optimize_circuit(circuit: Circuit) -> Dict[str, Any]:
    """Analyzes a quantum circuit for depth, gate statistics, and optimization opportunities."""
    qubits = circuit.qubits
    gates = circuit.gates

    total_gates = len(gates)
    gate_counts: Dict[str, int] = {}
    qubit_gate_counts = [0] * qubits

    for g in gates:
        name = g.name.upper()
        gate_counts[name] = gate_counts.get(name, 0) + 1
        for t in g.targets:
            if 0 <= t < qubits:
                qubit_gate_counts[t] += 1
        if g.controls:
            for c in g.controls:
                if 0 <= c < qubits:
                    qubit_gate_counts[c] += 1

    # Estimate circuit depth
    qubit_wire_depth = [0] * qubits
    for g in gates:
        involved = set(g.targets)
        if g.controls:
            involved.update(g.controls)
        valid_qubits = [q for q in involved if 0 <= q < qubits]
        if not valid_qubits:
            continue
        max_d = max(qubit_wire_depth[q] for q in valid_qubits)
        for q in valid_qubits:
            qubit_wire_depth[q] = max_d + 1

    circuit_depth = max(qubit_wire_depth) if qubit_wire_depth else 0

    # Optimization checks — preserve per-wire gate adjacency (do not skip intervening multi-qubit gates)
    cancellations: List[str] = []
    merges: List[str] = []
    recommendations: List[str] = []

    for q in range(qubits):
        wire_ops = []
        for g in gates:
            involved = set(g.targets) | set(g.controls or [])
            if q in involved:
                wire_ops.append(g)

        for i in range(len(wire_ops) - 1):
            g1, g2 = wire_ops[i], wire_ops[i + 1]
            is_single_1 = len(g1.targets) == 1 and g1.targets[0] == q and not g1.controls
            is_single_2 = len(g2.targets) == 1 and g2.targets[0] == q and not g2.controls
            if not (is_single_1 and is_single_2):
                continue

            n1, n2 = g1.name.upper(), g2.name.upper()
            if n1 == n2 and n1 in ["H", "X", "Y", "Z"]:
                cancellations.append(f"Qubit {q}: Consecutive {n1}-{n2} gates act as identity (I) and can be eliminated.")
            elif n1 in ["RX", "RY", "RZ"] and n2 == n1:
                merges.append(f"Qubit {q}: Consecutive {n1} rotations can be merged into a single rotation gate.")

    # Check dead qubits
    for q in range(qubits):
        if qubit_gate_counts[q] == 0:
            recommendations.append(f"Qubit {q} has no gates applied. Consider removing or repurposing it.")

    # Multi-qubit gate ratio
    cx_count = gate_counts.get("CNOT", 0) + gate_counts.get("CX", 0)
    if cx_count > 0:
        recommendations.append(
            f"Circuit contains {cx_count} entangling two-qubit gate(s). In physical NISQ devices, two-qubit gates introduce ~10x higher error rates than single-qubit gates."
        )

    if not cancellations and not merges:
        recommendations.append("Circuit is well-compacted with no trivial adjacent cancellations detected.")

    return {
        "qubits": qubits,
        "total_gates": total_gates,
        "circuit_depth": circuit_depth,
        "gate_counts": gate_counts,
        "qubit_utilization": qubit_gate_counts,
        "cancellations_found": len(cancellations),
        "cancellation_details": cancellations,
        "merge_opportunities": merges,
        "recommendations": recommendations,
        "nisq_readiness_score": max(20, min(100, 100 - (circuit_depth * 2) - (cx_count * 5))),
    }
