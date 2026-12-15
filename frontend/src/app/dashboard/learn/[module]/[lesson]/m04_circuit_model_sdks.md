# M4. Circuit model and SDK literacy

**Level 1 (Beginner) · ~5 h · needs: M3 · 6 lessons**

> Format and install notes: see the M0 file.

---

## 4.1 The circuit model

`id: m4-l1-circuit-model` · 50 min · widgets: `CircuitMetricsPanel` · tags: `depth`, `width`, `classical-control`

**Objectives**
- Define width, size, and depth, and compute them for a circuit.
- Use mid-circuit measurement with classical control.

### Content
A quantum circuit is an ordered list of gates on qubit wires, optionally with classical bits for measurement results.

- **Width:** number of qubits (plus classical bits).
- **Size:** total number of gates.
- **Depth:** the number of layers when independent gates run in parallel, i.e. the longest dependency chain. Depth is what the coherence time limits.

Two circuits with the same size can have different depth. A GHZ state built with a chain of CNOTs has depth growing linearly with qubits; a tree of CNOTs reaches the same state in logarithmic depth.

**Classical control.** A measurement can feed a later gate ("if the bit is 1, apply X"). Teleportation (M5) uses this. Without it, measurements can be deferred to the end.

### Lab
```python
from qiskit import QuantumCircuit

chain = QuantumCircuit(4); chain.h(0)
for i in range(3):
    chain.cx(i, i + 1)
tree = QuantumCircuit(4); tree.h(0); tree.cx(0, 1); tree.cx(0, 2); tree.cx(1, 3)
for name, c in [("chain", chain), ("tree", tree)]:
    print(name, "| qubits:", c.num_qubits, "| size:", c.size(), "| depth:", c.depth(), "|", dict(c.count_ops()))

qc = QuantumCircuit(2, 1)
qc.h(0); qc.measure(0, 0)
with qc.if_test((qc.clbits[0], 1)):                  # apply X to qubit 1 only if the outcome was 1
    qc.x(1)
print(qc.draw())
```
Expected: the chain has depth 4, the tree depth 3.

**Common mistake:** Counting gates instead of layers when asked about depth.

### Checkpoint quiz
1. Circuit depth is (a) the number of gates (b) the number of layers, the longest dependency chain (c) the number of qubits → **b**
2. Which reduces depth? (a) running independent gates in parallel (b) adding barriers (c) adding more measured qubits → **a**
3. Mid-circuit measurement lets you (a) use classical feedback (b) enlarge the statevector (c) skip transpilation → **a**

**Ask the tutor:** "Why does depth matter more than size on noisy hardware?" · "Rewrite this CNOT chain with lower depth."

---

## 4.2 Qiskit

`id: m4-l2-qiskit` · 50 min · widgets: `CodeEditor` · tags: `qiskit`, `aer`, `primitives`

**Objectives**
- Build, simulate, and measure circuits with `QuantumCircuit`, `AerSimulator`, and the primitives.
- Choose between the Sampler and the Estimator.

### Content
Qiskit's core pieces:
- `QuantumCircuit`: build circuits (`h`, `cx`, `measure_all`, …).
- `AerSimulator` + `transpile`: fast shot-based simulation.
- `Statevector` / `Operator`: exact amplitudes and matrices for small circuits.
- **Primitives:** the **Sampler** returns bitstring distributions (the circuit must measure); the **Estimator** returns expectation values of observables such as `SparsePauliOp("ZZ")` (the circuit must *not* measure).

Rule of thumb: use the Sampler when the answer is a bitstring (Grover, Shor), and the Estimator when the answer is a number (VQE, QAOA energy). Remember the little-endian ordering from lesson 3.1.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler, StatevectorEstimator
from qiskit.quantum_info import SparsePauliOp

bell = QuantumCircuit(2); bell.h(0); bell.cx(0, 1)

meas = bell.copy(); meas.measure_all()                     # Sampler needs measurements
res = StatevectorSampler(seed=1).run([meas], shots=1000).result()[0]
print(res.data.meas.get_counts())                          # about half '00', half '11'

obs = [SparsePauliOp(p) for p in ("ZZ", "XX", "YY")]       # Estimator needs a circuit without measurements
evs = StatevectorEstimator().run([(bell, obs)]).result()[0].data.evs
print(evs)                                                 # [ 1.  1. -1.]
```

**Common mistake:** Passing a measured circuit to the Estimator, or an unmeasured one to the Sampler.

### Checkpoint quiz
1. Use the Estimator when you need (a) bitstring counts (b) expectation values (c) circuit drawings → **b**
2. `AerSimulator` is (a) quantum hardware (b) a high-performance simulator (c) a transpiler → **b**
3. `measure_all()` (a) adds one gate (b) adds a classical register named `meas` and measures every qubit (c) draws a barrier only → **b**

**Ask the tutor:** "When should I prefer the Sampler over `AerSimulator.run`?" · "What does `evs` contain?"

---

## 4.3 Cirq

`id: m4-l3-cirq` · 50 min · widgets: `CodeEditor` · tags: `cirq`, `moments`, `simulation`

**Objectives**
- Build and simulate a circuit in Cirq.
- Explain Cirq's moments and qubit-ordering conventions.

### Content
Cirq represents a circuit as a list of **Moments**, each a layer of operations that act at the same time. Operations are built by applying a gate to qubits: `cirq.H(q)`, `cirq.CNOT(q0, q1)`.

- Qubits are objects: `cirq.LineQubit.range(n)` or `cirq.GridQubit(r, c)` (useful for real device layouts).
- `cirq.measure(..., key="m")` records a result under a key.
- `Simulator().run(circuit, repetitions=N)` samples; `Simulator().simulate(circuit)` returns the final state.
- Cirq is **big-endian**: the first qubit is the most significant bit in integer histograms, the opposite of Qiskit.

### Lab
```python
import cirq

q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0, q1), cirq.measure(q0, q1, key="m"))
print(circuit)
print("moments:", len(circuit))                               # 3 layers
result = cirq.Simulator(seed=1).run(circuit, repetitions=1000)
print(result.histogram(key="m"))                              # keys 0 ('00') and 3 ('11'), about 500 each
state = cirq.Simulator().simulate(circuit[:-1]).final_state_vector
print(state.round(3))                                         # [0.707, 0, 0, 0.707]
```

**Common mistake:** Comparing Cirq and Qiskit bitstrings without reversing the qubit order.

### Checkpoint quiz
1. A Cirq `Moment` is (a) a layer of operations at one time step (b) a qubit (c) a measurement result → **a**
2. Results of `cirq.measure(..., key="m")` are read with (a) `result.histogram(key="m")` (b) `circuit.depth` (c) `simulate` → **a**
3. Cirq histogram integers are (a) little-endian (b) big-endian (c) unordered → **b**

**Ask the tutor:** "How does Cirq pack moments automatically?" · "Convert this Qiskit circuit to Cirq."

---

## 4.4 PennyLane

`id: m4-l4-pennylane` · 50 min · widgets: `CodeEditor` · tags: `pennylane`, `qnode`, `differentiable`

**Objectives**
- Write a QNode, choose a measurement type, and draw a circuit.
- Explain why PennyLane is built for differentiable (variational) circuits.

### Content
PennyLane wraps a circuit function with a **device** to make a **QNode**. The function applies gates (`qml.Hadamard`, `qml.CNOT`) and returns a measurement:

- `qml.probs(wires=[...])`: probabilities
- `qml.expval(observable)`: expectation value, e.g. `qml.PauliZ(0) @ qml.PauliZ(1)`
- `qml.counts()` / `qml.sample()`: shot-based outcomes
- `qml.state()`: the statevector

The device decides exact vs sampled results: `shots=None` is analytic; `shots=1000` samples. QNodes are differentiable with respect to gate parameters, which makes PennyLane the natural tool for variational algorithms and quantum machine learning (M10–M12).

### Lab
```python
import pennylane as qml

dev = qml.device("default.qubit", wires=2)

@qml.qnode(dev)
def bell_probs():
    qml.Hadamard(wires=0); qml.CNOT(wires=[0, 1])
    return qml.probs(wires=[0, 1])

@qml.qnode(dev)
def bell_zz():
    qml.Hadamard(wires=0); qml.CNOT(wires=[0, 1])
    return qml.expval(qml.PauliZ(0) @ qml.PauliZ(1))

print(bell_probs())                 # [0.5 0.  0.  0.5]
print(bell_zz())                    # 1.0
print(qml.draw(bell_probs)())

shots_dev = qml.device("default.qubit", wires=2, shots=1000)
@qml.qnode(shots_dev)
def bell_counts():
    qml.Hadamard(wires=0); qml.CNOT(wires=[0, 1])
    return qml.counts()
print({str(k): int(v) for k, v in bell_counts().items()})   # about 500 '00' and 500 '11'
```

**Common mistake:** Expecting analytic results from a device created with `shots`. Sampled results fluctuate.

### Checkpoint quiz
1. A QNode is (a) a circuit bound to a device and made differentiable (b) a qubit (c) an optimizer → **a**
2. `qml.probs(wires=[0, 1])` returns (a) 4 probabilities (b) 2 probabilities (c) one expectation value → **a**
3. Setting `shots=1000` makes the device (a) exact (b) sample-based (c) faster only → **b**

**Ask the tutor:** "Why is PennyLane popular for variational circuits?" · "Return both probs and an expectation value."

---

## 4.5 OpenQASM 3 and portability

`id: m4-l5-openqasm-portability` · 50 min · widgets: `SideBySideConverter` · tags: `openqasm`, `qbraid`, `portability`

**Objectives**
- Export a circuit to OpenQASM and import it into another framework.
- List the common pitfalls of cross-framework conversion.

### Content
**OpenQASM** is a text language for circuits and the lingua franca between tools. OpenQASM 2 is the most widely supported; OpenQASM 3 adds classical control flow, timing, and subroutines. Each framework has its own import/export functions, and **qBraid** provides a conversion layer between program types and access to multiple devices.

Typical conversion pitfalls:
- **Bit ordering** (Qiskit little-endian vs Cirq big-endian).
- **Custom or parametric gates** that have no equivalent in the target.
- **Global phase** differences, which are harmless for sampling but matter for controlled versions.
- **Measurement keys** and classical register names.

Strategy: keep one canonical representation (the platform's circuit JSON and OpenQASM 3), convert at the edges, and test equivalence by comparing output distributions.

### Lab
```python
from qiskit import QuantumCircuit, qasm2, qasm3
import cirq
from cirq.contrib.qasm_import import circuit_from_qasm

qc = QuantumCircuit(2, 2)
qc.h(0); qc.cx(0, 1); qc.measure([0, 1], [0, 1])
print(qasm3.dumps(qc))                      # OpenQASM 3 text
text2 = qasm2.dumps(qc)                     # OpenQASM 2 text, accepted by most tools
print(circuit_from_qasm(text2))             # the same circuit in Cirq
```
Cirq's QASM importer needs the `ply` package (`pip install ply`). To import OpenQASM 3 back into Qiskit, install `qiskit_qasm3_import` and use `qiskit.qasm3.loads`.

**Common mistake:** Trusting a converted circuit without testing it. Compare distributions from both frameworks.

### Checkpoint quiz
1. OpenQASM is (a) a simulator (b) a circuit description language (c) a gate set → **b**
2. A common conversion pitfall is (a) qubit/bit ordering (b) font size (c) colors → **a**
3. qBraid helps with (a) converting programs between frameworks and reaching devices (b) drawing circuits (c) optimization only → **a**

**Ask the tutor:** "What does OpenQASM 3 add over OpenQASM 2?" · "Why do my Qiskit and Cirq histograms differ?"

---

## 4.6 Simulation and statistics

`id: m4-l6-simulation-statistics` · 50 min · widgets: `ShotsVsErrorPlot` · tags: `shots`, `statevector`, `sampling`, `seeds`

**Objectives**
- Choose between statevector and shot-based simulation.
- Compute how many shots a target precision requires.

### Content
- **Statevector simulation** returns exact amplitudes. Memory grows as 2ⁿ, so it is limited to about 30 qubits on a laptop (M15).
- **Shot-based simulation** samples bitstrings like hardware does. The estimate of a probability p from N shots has standard error √(p(1−p)/N), so ±ε needs N ≈ p(1−p)/ε² (worst case p = ½: N ≈ 1/(4ε²), which is 2500 shots for ±0.01).
- **Seeds** make runs reproducible. Note that a simulator's "randomness" is pseudo-random; true random numbers need real quantum hardware.
- Other methods (density matrix, stabilizer, matrix-product-state) trade generality for scale or add noise (M14, M15).

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

qc = QuantumCircuit(1, 1); qc.ry(1.0, 0); qc.measure(0, 0)
p_exact = np.sin(0.5) ** 2                                  # P(1) after Ry(1.0)|0>
sim = AerSimulator()
for shots in (100, 1_000, 10_000, 100_000):
    c = sim.run(transpile(qc, sim), shots=shots, seed_simulator=11).result().get_counts()
    p_hat = c.get("1", 0) / shots
    print(f"{shots:>7} shots  p_hat={p_hat:.4f}  |err|={abs(p_hat - p_exact):.4f}  sigma~{np.sqrt(p_exact * (1 - p_exact) / shots):.4f}")
print("shots for +-0.01 at p=0.5:", int(0.25 / 0.01 ** 2))   # 2500
```

**Common mistake:** Using a few hundred shots and over-interpreting small differences between probabilities.

### Checkpoint quiz
1. To halve the statistical error you need (a) 2× the shots (b) 4× the shots (c) 8× the shots → **b**
2. Statevector memory grows as (a) n (b) n² (c) 2ⁿ → **c**
3. Fixing a simulator seed makes results (a) reproducible (b) exact (c) faster → **a**

**Ask the tutor:** "How many shots do I need to resolve p = 0.50 from p = 0.52?" · "When is the Estimator better than sampling?"

---

## Module challenge and level project

**Module challenge: the same Bell circuit in three frameworks.** The learner implements the Bell circuit in Qiskit, Cirq, and PennyLane.
- **Grader:** runs each submission and requires total variation distance ≤ 0.04 from {00: ½, 11: ½} after normalizing bit order; flags ordering mistakes explicitly.
- **Module test:** the 18 pooled lesson questions. Pass at ≥ 75% plus the challenge.

**Level 1 project: quantum random-number generator.** Build an 8-qubit QRNG, then test its output.
1. Measure H⊗⁸ to produce bytes.
2. Run a chi-square test for uniformity and report the p-value.
3. Add a CHSH test report from lesson 3.6.
4. Write one paragraph on why a *simulator's* randomness is only pseudo-random.

Starter code for step 2:
```python
import numpy as np
from scipy.stats import chisquare
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

n = 8
qc = QuantumCircuit(n); qc.h(range(n)); qc.measure_all()
sim = AerSimulator()
res = sim.run(transpile(qc, sim), shots=20000, seed_simulator=5).result().get_counts()
observed = np.array([res.get(format(i, f"0{n}b"), 0) for i in range(2 ** n)])
stat, pval = chisquare(observed)           # null hypothesis: uniform over 256 outcomes
print(round(stat, 1), round(pval, 3))
```
**Rubric:** correctness of the pipeline (40%), statistical analysis and interpretation (40%), clarity of the write-up (20%).
