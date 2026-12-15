from app.schemas.circuit import Circuit

class QASMConverter:
    @staticmethod
    def to_qasm(circuit: Circuit) -> str:
        """Converts Circuit JSON schema to OpenQASM 3."""
        qasm = ["OPENQASM 3.0;", 'include "stdgates.inc";']
        qasm.append(f"qubit[{circuit.qubits}] q;")
        if circuit.classical_bits > 0:
            qasm.append(f"bit[{circuit.classical_bits}] c;")
        
        for gate in circuit.gates:
            name = gate.name.lower()
            if name == "cnot":
                name = "cx"
            
            qubit_args = []
            if gate.controls:
                for c in gate.controls:
                    qubit_args.append(f"q[{c}]")
            for t in gate.targets:
                qubit_args.append(f"q[{t}]")
            
            qubits_str = ", ".join(qubit_args)
            
            if gate.params and "theta" in gate.params:
                qasm.append(f"{name}({gate.params['theta']}) {qubits_str};")
            else:
                qasm.append(f"{name} {qubits_str};")
        
        for meas in circuit.measurements:
            qasm.append(f"c[{meas.cbit}] = measure q[{meas.qubit}];")
            
        return "\n".join(qasm)

    @staticmethod
    def from_qasm(qasm_str: str) -> Circuit:
        # A full QASM parser is complex. We will use a simplified approach or delegate to qiskit in adapters.
        # For this foundation phase, returning a dummy circuit to satisfy the interface if called.
        raise NotImplementedError("Parsing QASM to schema is not fully implemented yet.")
