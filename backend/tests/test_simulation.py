import pytest
from app.schemas.circuit import Circuit, Gate, Measurement
from app.quantum.adapters import QiskitAdapter, CirqAdapter, PennyLaneAdapter, QBraidAdapter


def test_bell_state_qiskit():
    circuit = Circuit(
        qubits=2,
        classical_bits=2,
        gates=[
            Gate(name="H", targets=[0]),
            Gate(name="CNOT", targets=[1], controls=[0]),
        ],
        measurements=[
            Measurement(qubit=0, cbit=0),
            Measurement(qubit=1, cbit=1),
        ],
    )

    adapter = QiskitAdapter()
    result = adapter.run(circuit, shots=100)

    assert result.counts is not None
    assert "00" in result.counts or "11" in result.counts
    assert "backend" in result.metadata


def test_ghz_state_pennylane():
    circuit = Circuit(
        qubits=3,
        gates=[
            Gate(name="H", targets=[0]),
            Gate(name="CNOT", targets=[1], controls=[0]),
            Gate(name="CNOT", targets=[2], controls=[1]),
        ],
    )

    adapter = PennyLaneAdapter()
    result = adapter.run(circuit, shots=100)

    assert result.statevector is not None
    assert len(result.statevector) == 8
    assert abs(complex(result.statevector[0][0], result.statevector[0][1])) > 0.1
    assert abs(complex(result.statevector[-1][0], result.statevector[-1][1])) > 0.1


def test_cirq_adapter():
    circuit = Circuit(
        qubits=1,
        classical_bits=1,
        gates=[Gate(name="X", targets=[0])],
        measurements=[Measurement(qubit=0, cbit=0)],
    )
    adapter = CirqAdapter()
    result = adapter.run(circuit, shots=10)

    assert result.counts is not None
    assert "backend" in result.metadata


@pytest.mark.parametrize("adapter_cls", [QiskitAdapter, CirqAdapter, PennyLaneAdapter, QBraidAdapter])
def test_cross_backend_asymmetric_statevector_consistency(adapter_cls):
    # X on q[0] in a 2-qubit circuit must produce |10> consistently across all backends
    circuit = Circuit(
        qubits=2,
        gates=[Gate(name="X", targets=[0])],
    )
    result = adapter_cls().run(circuit, shots=100)
    assert not result.metadata.get("error")
    assert result.statevector is not None
    assert len(result.statevector) == 4
    assert result.probabilities["10"] > 0.99


@pytest.mark.parametrize("adapter_cls", [QiskitAdapter, CirqAdapter, PennyLaneAdapter])
def test_cross_backend_asymmetric_measurement_consistency(adapter_cls):
    circuit = Circuit(
        qubits=2,
        classical_bits=2,
        gates=[Gate(name="X", targets=[0])],
        measurements=[
            Measurement(qubit=0, cbit=0),
            Measurement(qubit=1, cbit=1),
        ],
    )
    result = adapter_cls().run(circuit, shots=50)
    assert not result.metadata.get("error")
    assert result.counts == {"10": 50}


def test_swap_pennylane_and_qiskit():
    circuit = Circuit(
        qubits=2,
        gates=[
            Gate(name="X", targets=[0]),
            Gate(name="SWAP", targets=[0, 1]),
        ],
    )
    q_res = QiskitAdapter().run(circuit, shots=100)
    p_res = PennyLaneAdapter().run(circuit, shots=100)
    assert q_res.probabilities["01"] > 0.99
    assert p_res.probabilities["01"] > 0.99


def test_invalid_gate_qubit_index():
    circuit = Circuit(
        qubits=2,
        gates=[Gate(name="H", targets=[5])],
    )
    res = QiskitAdapter().run(circuit, shots=100)
    assert "error" in res.metadata
