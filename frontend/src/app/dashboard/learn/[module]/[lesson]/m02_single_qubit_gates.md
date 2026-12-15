# M2. Single-qubit gates

**Level 1 (Beginner) · ~6 h · needs: M1 · 5 lessons**

> Format and install notes: see the M0 file.

---

## 2.1 Gates as unitaries

`id: m2-l1-gates-unitaries` · 70 min · widgets: `GateMatrixViewer` · tags: `unitary`, `pauli`, `matrix`

**Objectives**
- Describe a single-qubit gate as a 2×2 unitary acting on amplitudes.
- State the action and key relations of the Pauli gates X, Y, Z.

### Content
A gate maps a state to a new state by matrix multiplication: |ψ′⟩ = U|ψ⟩. Because U†U = I, every gate is reversible (U† undoes U) and preserves normalization.

The **Pauli gates**:

- **X** = [[0, 1], [1, 0]]: the quantum NOT. X|0⟩ = |1⟩, X|1⟩ = |0⟩. On the Bloch sphere, a π rotation about x.
- **Z** = [[1, 0], [0, −1]]: leaves |0⟩ alone and flips the sign of |1⟩ (a phase flip). Z|+⟩ = |−⟩. A π rotation about z.
- **Y** = [[0, −i], [i, 0]]: a π rotation about y. Y = iXZ.

Relations worth memorizing: X² = Y² = Z² = I; XY = iZ, YZ = iX, ZX = iY; and the Paulis **anticommute**: XZ = −ZX. Circuits are read left to right in time, so the first gate drawn acts first.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Operator

X = np.array([[0, 1], [1, 0]]); Y = np.array([[0, -1j], [1j, 0]]); Z = np.diag([1, -1])
print(np.allclose(X @ Y, 1j * Z), np.allclose(X @ Z, -Z @ X))     # True True

qc = QuantumCircuit(1); qc.x(0)
print(Statevector(qc).data)                  # |1> = [0, 1]
print(np.allclose(Operator(qc).data, X))     # the circuit's matrix is X
```

**Common mistake:** Thinking Z "does nothing" because it leaves |0⟩ alone. On |+⟩ it turns the state into |−⟩.

### Checkpoint quiz
1. Z|+⟩ = ? (a) |+⟩ (b) |−⟩ (c) |1⟩ → **b**
2. X² = ? (a) X (b) Z (c) I → **c**
3. XZ compared with ZX is (a) equal (b) opposite in sign (c) unrelated → **b**

**Ask the tutor:** "Why do X, Y, Z correspond to π rotations?" · "Show XY = iZ by hand."

---

## 2.2 Hadamard and interference

`id: m2-l2-hadamard-interference` · 70 min · widgets: `CircuitBloch` · tags: `hadamard`, `interference`, `basis-change`

**Objectives**
- Apply the Hadamard gate and use it to change basis.
- Explain constructive and destructive interference with an amplitude calculation.

### Content
**H** = (1/√2)[[1, 1], [1, −1]]. H|0⟩ = |+⟩, H|1⟩ = |−⟩, and H² = I. H swaps the Z and X bases: HZH = X and HXH = Z.

**Interference.** Apply H to |0⟩ twice. After the first H: (|0⟩ + |1⟩)/√2. Applying H again, the |0⟩ amplitude is ½ + ½ = 1 (constructive) and the |1⟩ amplitude is ½ − ½ = 0 (destructive). The state returns to |0⟩ with certainty. The two "paths" through the superposition cancel on |1⟩.

If a Z gate sits between the two H gates, the sign changes and the cancellation moves: H Z H = X, so |0⟩ becomes |1⟩. This is an optical Mach–Zehnder interferometer in circuit form, and the pattern "H, phase, H" recurs in nearly every algorithm.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def interferometer(with_phase):
    qc = QuantumCircuit(1)
    qc.h(0)
    if with_phase:
        qc.z(0)                  # a path difference of pi
    qc.h(0)
    return {str(k): round(float(v), 3) for k, v in Statevector(qc).probabilities_dict().items()}

print("no phase :", interferometer(False))     # {'0': 1.0}
print("with Z   :", interferometer(True))      # {'1': 1.0}
```

**Common mistake:** Thinking H "randomizes" the qubit. A second H can undo it, so the state was never random, just in superposition.

### Checkpoint quiz
1. H|1⟩ = ? (a) |+⟩ (b) |−⟩ (c) |0⟩ → **b**
2. HZH equals (a) X (b) Z (c) I → **a**
3. After H then H, a qubit that started in |0⟩ is (a) |0⟩ with probability 1 (b) 50/50 (c) |1⟩ → **a**

**Ask the tutor:** "Explain destructive interference with amplitudes." · "Why does Z between two Hs flip the result?"

---

## 2.3 Phase gates

`id: m2-l3-phase-gates` · 70 min · widgets: `PhaseWheel` · tags: `phase`, `s-gate`, `t-gate`

**Objectives**
- Apply the S, T, and P(φ) gates and relate them to Z.
- Show that phase is invisible in the Z basis but visible through interference.

### Content
The **phase gate** P(φ) = diag(1, e^{iφ}) leaves |0⟩ unchanged and multiplies |1⟩ by e^{iφ}.

- Z = P(π)
- S = P(π/2), so S² = Z
- T = P(π/4), so T² = S

On the Bloch sphere P(φ) rotates about the z axis by φ (up to a global phase). The probabilities in the Z basis do not change, so a phase is invisible if you measure straight away. It becomes visible when interference converts it into a probability:

H · P(φ) · H applied to |0⟩ gives P(0) = cos²(φ/2).

The T gate is the standard "non-Clifford" gate. Clifford gates (H, S, CNOT) alone can be simulated efficiently by a classical computer, so T is what makes circuits hard to simulate, and it is expensive in fault-tolerant machines (M14, M15).

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

for phi in np.linspace(0, np.pi, 5):
    qc = QuantumCircuit(1); qc.h(0); qc.p(phi, 0); qc.h(0)
    p0 = Statevector(qc).probabilities()[0]
    print(f"phi={phi:.2f}  P(0)={p0:.3f}  cos^2(phi/2)={np.cos(phi / 2) ** 2:.3f}")
```
In `PhaseWheel`, sweep φ and watch P(0) trace a cosine.

**Common mistake:** Expecting a phase gate to change Z-basis counts. It only does after another basis change or interference.

### Checkpoint quiz
1. The S gate equals (a) P(π/4) (b) P(π/2) (c) P(π) → **b**
2. T · T equals (a) S (b) Z (c) H → **a**
3. P(φ) acting on |0⟩ (a) has no observable effect (b) flips it to |1⟩ (c) shrinks its amplitude → **a**

**Ask the tutor:** "Why is the T gate so costly in fault-tolerant computing?" · "Derive cos²(φ/2)."

---

## 2.4 Rotations and universality

`id: m2-l4-rotations-universality` · 70 min · widgets: `AngleSliders` · tags: `rotation`, `euler`, `universality`

**Objectives**
- Use Rx, Ry, Rz to reach any Bloch point.
- Explain what it means for a gate set to be universal.

### Content
Rotation gates turn the Bloch vector by an angle θ about an axis:

- Rx(θ) = e^{−iθX/2} = [[cos(θ/2), −i sin(θ/2)], [−i sin(θ/2), cos(θ/2)]]
- Ry(θ) = e^{−iθY/2} = [[cos(θ/2), −sin(θ/2)], [sin(θ/2), cos(θ/2)]]
- Rz(θ) = e^{−iθZ/2} = diag(e^{−iθ/2}, e^{iθ/2})

**Euler decomposition.** Any single-qubit unitary equals a global phase times Rz(β)·Ry(γ)·Rz(δ). Qiskit's general gate `u(θ, φ, λ)` packages this.

**Preparing a target state.** To reach Bloch angles (θ, φ) from |0⟩, apply Ry(θ) then Rz(φ). The result matches the target up to global phase.

**Universality.** A gate set is universal for one qubit if its products can approximate any single-qubit unitary to any precision. Continuous rotations do this exactly. The discrete set {H, T} does it approximately: by the Solovay–Kitaev theorem, accuracy ε costs only polylog(1/ε) gates. Sets such as {X, Z} or {H, S} generate only finitely many gates and are not universal.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

theta, phi = 1.2, 0.8
qc = QuantumCircuit(1); qc.ry(theta, 0); qc.rz(phi, 0)
target = Statevector([np.cos(theta / 2), np.exp(1j * phi) * np.sin(theta / 2)])
print(Statevector(qc).equiv(target))          # True: equal up to global phase
```

**Common mistake:** Forgetting that Rz(φ) and P(φ) differ by a global phase. The Bloch point is identical, but a *controlled* version would differ (M6).

### Checkpoint quiz
1. Rx(π) equals, up to global phase, (a) X (b) Z (c) H → **a**
2. Rz changes (a) |0⟩ probability (b) relative phase (c) nothing → **b**
3. Which set approximates any single-qubit gate? (a) {X, Z} (b) {H, T} (c) {S, Z} → **b**

**Ask the tutor:** "Why does the Euler decomposition need only three rotations?" · "What does Solovay–Kitaev guarantee?"

---

## 2.5 Composition and identities

`id: m2-l5-composition-identities` · 70 min · widgets: `IdentityChecker` · tags: `composition`, `identities`, `decomposition`

**Objectives**
- Translate between circuit order and matrix order.
- Use gate identities to shorten circuits and verify equivalence.

### Content
A circuit that applies A and then B has matrix **B·A**: circuits read left to right, matrix products compose right to left.

Useful identities:
- HXH = Z, HZH = X, HYH = −Y
- S² = Z, T² = S, T⁴ = Z
- X² = Y² = Z² = H² = I
- XYZ = iI
- Y = iXZ

Global phases are unobservable, so two circuits are equivalent if their matrices differ only by a phase. `Operator.equiv` tests exactly that.

Identities are the basis of circuit optimization (M15): every pair that cancels or merges removes a gate, which reduces noise on real hardware.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Operator

def same(a, b):
    return Operator(a).equiv(Operator(b))

z = QuantumCircuit(1); z.z(0)
a = QuantumCircuit(1); a.h(0); a.x(0); a.h(0)
c = QuantumCircuit(1); c.s(0); c.s(0)
d = QuantumCircuit(1)
for _ in range(4): d.t(0)
print("HXH == Z:", same(a, z), "| SS == Z:", same(c, z), "| T^4 == Z:", same(d, z))   # True True True
```

**Common mistake:** Multiplying matrices in circuit order. "X then H" is the matrix H·X.

### Checkpoint quiz
1. HXH = ? (a) X (b) Z (c) Y → **b**
2. The circuit "X then H" has matrix (a) XH (b) HX (c) H + X → **b**
3. XYZ is proportional to (a) the identity (b) H (c) X → **a**

**Ask the tutor:** "Why do circuits and matrices read in opposite directions?" · "Find a shorter circuit for HSH·S."

---

## Module challenge and grader spec

**Prepare a target state with the fewest gates.** Hidden targets: |−⟩ (2 gates), |−i⟩ (H, S†), (|0⟩ + e^{iπ/4}|1⟩)/√2 (H, T), and an arbitrary Bloch point (Ry, Rz).
- **Grader:** simulates the submitted circuit and requires state fidelity ≥ 0.99 with each target, from an allowed gate set (`x y z h s sdg t tdg rx ry rz`).
- **Score:** correctness gates the score; fewer gates than the reference earns bonus XP.
- **Module test:** the 15 pooled lesson questions. Pass at ≥ 75% plus the challenge.
