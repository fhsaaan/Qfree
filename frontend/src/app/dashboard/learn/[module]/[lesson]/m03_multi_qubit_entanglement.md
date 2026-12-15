# M3. Multi-qubit systems and entanglement

**Level 1 (Beginner) · ~7 h · needs: M2 · 6 lessons**

> Format and install notes: see the M0 file.

---

## 3.1 Composite systems

`id: m3-l1-composite-systems` · 70 min · widgets: `TwoQubitStateTable` · tags: `tensor-product`, `basis`, `endianness`

**Objectives**
- Build multi-qubit states with the tensor product and index their amplitudes.
- Read Qiskit's qubit ordering without mistakes.

### Content
Two qubits live in ℂ² ⊗ ℂ² = ℂ⁴ with basis |00⟩, |01⟩, |10⟩, |11⟩. A **product state** |a⟩ ⊗ |b⟩ has amplitudes (a₀b₀, a₀b₁, a₁b₀, a₁b₁). n qubits need 2ⁿ amplitudes.

Not every 4-vector is a product state. States that cannot be factored are **entangled** (lesson 3.3).

**Ordering conventions matter.**
- Textbooks write |q₀ q₁⟩, with qubit 0 leftmost, and `np.kron(a, b)` makes `a` the more significant factor.
- **Qiskit is little-endian:** qubit 0 is the *rightmost* bit. A state printed as `'01'` means q₁ = 0, q₀ = 1. An X gate on qubit 0 therefore produces `'01'`.

Always check which convention a tool uses before comparing bitstrings between frameworks (M4).

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

a, b = np.array([1, 0]), np.array([0, 1])
print(np.kron(a, b))                                 # |0> (x) |1> = |01> -> [0 1 0 0]
qc = QuantumCircuit(2); qc.x(0)                      # flip qubit 0
print({str(k): float(v) for k, v in Statevector(qc).probabilities_dict().items()})   # {'01': 1.0}: qubit 0 is the RIGHTMOST bit
plus = np.array([1, 1]) / np.sqrt(2)
print(np.round(np.kron(plus, plus), 3))              # product state: four amplitudes of 0.5
```

**Common mistake:** Reading Qiskit bitstrings left to right as q₀, q₁, q₂. The leftmost character is the highest-numbered qubit.

### Checkpoint quiz
1. How many amplitudes describe a 5-qubit state? (a) 10 (b) 25 (c) 32 → **c**
2. In Qiskit, X on qubit 0 of a 2-qubit register gives (a) '10' (b) '01' (c) '11' → **b**
3. `np.kron([1, 0], [0, 1])` = (a) [0, 1, 0, 0] (b) [0, 0, 1, 0] (c) [1, 0, 0, 1] → **a**

**Ask the tutor:** "Why does Qiskit use little-endian ordering?" · "How do I convert a Qiskit bitstring to textbook order?"

---

## 3.2 Controlled gates

`id: m3-l2-controlled-gates` · 70 min · widgets: `DragDropCircuit` · tags: `cnot`, `cz`, `swap`, `controlled-u`

**Objectives**
- Apply CNOT, CZ, SWAP, and controlled-U gates and predict their action on basis states.
- Verify gate identities with operator equivalence.

### Content
A **controlled-U** applies U to the target only when the control is |1⟩.

- **CNOT** (CX): |c, t⟩ → |c, t ⊕ c⟩. It flips the target if the control is 1.
- **CZ**: multiplies |11⟩ by −1. It is symmetric: either qubit can be called the control.
- **SWAP**: exchanges two qubits and equals three alternating CNOTs.
- Conjugating CZ with Hadamards on the target gives CNOT: CNOT = (I ⊗ H) · CZ · (I ⊗ H).

With the control in superposition, a controlled gate acts on both branches at once. This is how entanglement is created (lesson 3.3) and how phases move between qubits ("phase kickback", M6).

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Operator

cnot = QuantumCircuit(2); cnot.cx(0, 1)
via_cz = QuantumCircuit(2); via_cz.h(1); via_cz.cz(0, 1); via_cz.h(1)
print("CNOT = H.CZ.H on target:", Operator(cnot).equiv(Operator(via_cz)))     # True

swap = QuantumCircuit(2); swap.swap(0, 1)
three = QuantumCircuit(2); three.cx(0, 1); three.cx(1, 0); three.cx(0, 1)
print("SWAP = 3 CNOTs:", Operator(swap).equiv(Operator(three)))               # True
```
In `DragDropCircuit`, place a CNOT and watch the 2-qubit state table update.

**Common mistake:** Treating CNOT's two qubits symmetrically. Control and target play different roles (CZ is the symmetric one).

### Checkpoint quiz
1. CNOT on |10⟩ (control first) gives (a) |10⟩ (b) |11⟩ (c) |01⟩ → **b**
2. CZ is (a) symmetric in its two qubits (b) only works one way (c) equal to SWAP → **a**
3. SWAP can be built from (a) 1 CNOT (b) 3 CNOTs (c) 2 CNOTs → **b**

**Ask the tutor:** "Why is CZ symmetric even though CNOT is not?" · "Build SWAP from CNOTs step by step."

---

## 3.3 Entanglement

`id: m3-l3-entanglement` · 70 min · widgets: `BellStateBuilder` · tags: `bell`, `ghz`, `w-state`, `entropy`

**Objectives**
- Create Bell and GHZ states and name the four Bell states.
- Test whether a two-qubit pure state is entangled, and quantify it.

### Content
**Bell states:** |Φ±⟩ = (|00⟩ ± |11⟩)/√2 and |Ψ±⟩ = (|01⟩ ± |10⟩)/√2. To make |Φ⁺⟩ from |00⟩: **H on qubit 0, then CNOT(0 → 1).**

**GHZ** (n qubits): (|0…0⟩ + |1…1⟩)/√2, made by H followed by a CNOT chain. **W state** (3 qubits): (|001⟩ + |010⟩ + |100⟩)/√3, a different entanglement class.

**Test for two qubits.** A pure state with amplitudes a₀₀, a₀₁, a₁₀, a₁₁ is a product state if and only if a₀₀·a₁₁ = a₀₁·a₁₀. For Bell |Φ⁺⟩ the left side is ½ and the right side 0, so it is entangled.

**Quantify it.** Trace out one qubit to get its reduced state ρ and compute the von Neumann entropy. A product state gives 0. A Bell pair gives 1 bit (maximal for two qubits). Each qubit *alone* looks completely random while the pair is perfectly correlated.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, partial_trace, entropy

bell = QuantumCircuit(2); bell.h(0); bell.cx(0, 1)
sv = Statevector(bell)
print({str(k): round(float(v), 3) for k, v in sv.probabilities_dict().items()})   # {'00': 0.5, '11': 0.5}
print("entropy:", round(entropy(partial_trace(sv, [1]), base=2), 3))      # 1.0

prod = QuantumCircuit(2); prod.h(0); prod.h(1)
print("product entropy:", round(entropy(partial_trace(Statevector(prod), [1]), base=2), 3))   # 0.0
a = sv.data
print("a00*a11 - a01*a10 =", round((a[0] * a[3] - a[1] * a[2]).real, 3))    # 0.5 -> entangled
```

**Common mistake:** Saying entangled qubits "send signals". Correlations appear only when results are compared, and no information travels faster than light.

### Checkpoint quiz
1. Which state is entangled? (a) |+⟩|+⟩ (b) (|00⟩ + |11⟩)/√2 (c) |01⟩ → **b**
2. The entropy of one half of a Bell pair is (a) 0 (b) 1 bit (c) 2 bits → **b**
3. The circuit that makes |Φ⁺⟩ from |00⟩ is (a) CNOT then H (b) H on qubit 0, then CNOT (c) H on both qubits → **b**

**Ask the tutor:** "Why can't I write a Bell state as a product?" · "What is the difference between GHZ and W entanglement?"

---

## 3.4 Multi-qubit measurement

`id: m3-l4-multiqubit-measurement` · 70 min · widgets: `MarginalHistogram` · tags: `partial-measurement`, `marginals`, `correlations`

**Objectives**
- Compute marginal distributions and conditional states from multi-qubit counts.
- Explain how measuring one qubit of an entangled state updates the others.

### Content
Measuring all qubits samples a bitstring from |amplitude|². Measuring only some qubits gives their **marginal** distribution and leaves the rest in a renormalized state conditioned on the outcome.

For a Bell pair: qubit 0 alone is 50/50, but once it reads 0 the other qubit is |0⟩ with certainty. For GHZ: all outcomes agree.

**Reading counts.** Qiskit keys are `q_{n-1} … q_0`, so to index qubit k from a key `bits`, use `bits[::-1][k]`. To get a marginal, add up counts that share the chosen bit. Compare joint and marginal histograms to see correlations: independent qubits give a joint distribution equal to the product of marginals, and entangled ones do not.

### Lab
```python
from collections import Counter
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

ghz = QuantumCircuit(3); ghz.h(0); ghz.cx(0, 1); ghz.cx(1, 2); ghz.measure_all()
sim = AerSimulator()
counts = sim.run(transpile(ghz, sim), shots=4000, seed_simulator=3).result().get_counts()
print(counts)                                        # only '000' and '111'

def marginal(counts, qubit):
    out = Counter()
    for bits, n in counts.items():
        out[bits[::-1][qubit]] += n                  # key is q2 q1 q0, so reverse to index by qubit
    return dict(out)

print("q0 alone:", marginal(counts, 0))              # about 50/50
cond = {b: n for b, n in counts.items() if b[::-1][0] == "1"}
print("given q0 = 1:", cond)                         # q1 and q2 are 1 as well
```

**Common mistake:** Assuming each qubit's marginal tells you about the pair. Individually random does not mean independent.

### Checkpoint quiz
1. In a GHZ state, qubit 0 reads 1. The other qubits read (a) random values (b) all 1 (c) all 0 → **b**
2. The marginal distribution of one Bell-pair qubit is (a) always 0 (b) 50/50 (c) always 1 → **b**
3. In Qiskit, the string '110' means (a) q0=1, q1=1, q2=0 (b) q2=1, q1=1, q0=0 (c) only q1=1 → **b**

**Ask the tutor:** "What state is left after measuring one qubit of a GHZ state?" · "How do I check independence from counts?"

---

## 3.5 Reversible logic

`id: m3-l5-reversible-logic` · 70 min · widgets: `TruthTableVerifier` · tags: `toffoli`, `fredkin`, `ancilla`, `uncompute`

**Objectives**
- Build AND, NAND, and XOR from Toffoli, X, and CNOT gates.
- Explain ancillas and uncomputation.

### Content
Quantum circuits compute classical functions reversibly (M0.6).

- **XOR:** CNOT (target ⊕= control).
- **AND:** Toffoli (CCX) with the target initialized to |0⟩ gives the target a ∧ b.
- **NAND:** AND with the target initialized to |1⟩, or an X on the target afterward.
- **NOT:** X.
- **Fredkin** (controlled-SWAP) is another universal reversible gate.

Reversible computing uses **ancilla** qubits to hold intermediate results. These "garbage" bits stay entangled with the answer unless they are **uncomputed**: run the compute steps backward after copying out the result, so the ancilla returns to |0⟩ and no longer disturbs interference. This idea reappears in Grover oracles (M7) and modular arithmetic (M9).

**Cost note.** A Toffoli decomposes into 6 CNOTs plus single-qubit H, T, and T† gates (7 T-type gates), so multi-controlled gates are expensive on hardware.

### Lab
```python
from itertools import product
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

print("a b | AND")
for a, b in product([0, 1], repeat=2):
    qc = QuantumCircuit(3)
    if a: qc.x(0)
    if b: qc.x(1)
    qc.ccx(0, 1, 2)                                   # target q2 ^= a AND b
    out = list(Statevector(qc).probabilities_dict())[0]    # bitstring is q2 q1 q0
    print(a, b, "|", out[0])                          # leftmost character is q2
```

**Common mistake:** Leaving ancillas in a garbage state. They stay entangled with the data and ruin later interference.

### Checkpoint quiz
1. Toffoli with target 0 and controls 1, 1 sets the target to (a) 0 (b) 1 (c) a superposition → **b**
2. Quantum circuits must compute reversibly because (a) unitary gates are invertible (b) it is faster (c) it saves memory → **a**
3. A Toffoli gate acts on (a) 1 qubit (b) 2 qubits (c) 3 qubits → **c**

**Ask the tutor:** "Why do we uncompute ancillas?" · "Build OR from Toffoli and X gates."

---

## 3.6 Nonlocality and the CHSH game

`id: m3-l6-nonlocality-chsh` · 70 min · widgets: `CHSHSimulator` · tags: `chsh`, `bell-inequality`, `nonlocality`

**Objectives**
- State the CHSH inequality and the CHSH game.
- Simulate the quantum strategy and compare it with the classical limit.

### Content
**CHSH game.** Alice and Bob each receive a random bit (x and y) and, without communicating, each outputs a bit (a and b). They win if **a ⊕ b = x ∧ y**.

- **Classical limit:** any local strategy wins at most **75%** of the time (equivalently |S| ≤ 2 in the CHSH inequality).
- **Quantum strategy:** share a Bell pair. Each measures their qubit along an angle chosen by their input. Alice uses 0 or π/2; Bob uses π/4 or −π/4 (angles in the X–Z plane). The win probability is cos²(π/8) ≈ **85.4%**, and S = 2√2 (the Tsirelson bound).

To measure along an axis at angle α in the X–Z plane, apply Ry(−α) and then measure in Z.

Experiments confirm the quantum value, including loophole-free tests, and the 2022 Nobel Prize in Physics recognized this line of work. Entanglement does **not** allow signaling: each party's outcomes are individually random.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

sim = AerSimulator()
alice = {0: 0.0, 1: np.pi / 2}
bob = {0: np.pi / 4, 1: -np.pi / 4}

def play(x, y, shots=4000):
    qc = QuantumCircuit(2, 2)
    qc.h(0); qc.cx(0, 1)                         # shared Bell pair
    qc.ry(-alice[x], 0); qc.ry(-bob[y], 1)       # choose measurement axes
    qc.measure([0, 1], [0, 1])
    counts = sim.run(transpile(qc, sim), shots=shots, seed_simulator=2).result().get_counts()
    wins = sum(n for bits, n in counts.items() if (int(bits[0]) ^ int(bits[1])) == (x & y))
    return wins / shots

rates = [play(x, y) for x in (0, 1) for y in (0, 1)]
print(np.round(rates, 3), "average:", round(float(np.mean(rates)), 3), "| cos^2(pi/8) =", round(np.cos(np.pi / 8) ** 2, 3))
```

**Common mistake:** Concluding that entanglement lets Alice message Bob. It only gives correlations that no classical shared-randomness strategy can match.

### Checkpoint quiz
1. The classical bound in the CHSH game is (a) 75% (b) 85% (c) 100% → **a**
2. The quantum optimal win probability is about (a) 75% (b) 85% (c) 100% → **b**
3. Does entanglement allow faster-than-light messaging? (a) yes (b) no (c) only with Bell states → **b**

**Ask the tutor:** "Why is the Tsirelson bound 2√2?" · "What loopholes did Bell tests have to close?"

---

## Module challenge and grader spec

**Build Bell and GHZ states.** The learner submits circuits for |Φ⁺⟩ and an n-qubit GHZ state (n = 3 and n = 5).
- **Grader:** runs 4096 shots on the selected backend and requires total variation distance ≤ 0.03 from the ideal distribution; also checks the statevector fidelity ≥ 0.99 when the backend allows it.
- **Module test:** the 18 pooled lesson questions. Pass at ≥ 75% plus the challenge.
