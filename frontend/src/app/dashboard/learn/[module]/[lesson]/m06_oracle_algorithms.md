# M6. Oracle-based algorithms

**Level 2 (Intermediate) · ~8 h · needs: M3, M4 · 6 lessons**

> Format and install notes: see the M0 file.

---

## 6.1 Oracles and phase kickback

`id: m6-l1-oracles-phase-kickback` · 80 min · widgets: `OracleBuilder` · tags: `oracle`, `phase-kickback`, `query-complexity`

**Objectives**
- Build a reversible (bit) oracle for a Boolean function and convert it to a phase oracle.
- Explain phase kickback and the query model.

### Content
**Query model.** The algorithm may only access a function f through an *oracle*. Its cost is the number of oracle calls (**query complexity**). This isolates what quantum interference can do from how f is implemented.

**Bit oracle.** For f: {0,1}ⁿ → {0,1}, define U_f|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩. It is reversible and unitary even when f itself is not invertible.

**Phase kickback.** Put the target in |−⟩ = (|0⟩ − |1⟩)/√2. Because |−⟩ is an eigenstate of X with eigenvalue −1, flipping the target when f(x) = 1 multiplies the branch by −1:

U_f|x⟩|−⟩ = (−1)^{f(x)} |x⟩|−⟩.

The target is unchanged and the phase is "kicked back" onto the input register, giving a **phase oracle**. More generally, a controlled-U whose target is an eigenstate |u⟩ with U|u⟩ = e^{iφ}|u⟩ puts the phase e^{iφ} on the control's |1⟩ branch. This is the mechanism behind phase estimation (M8).

**Why superposition helps.** With the input in uniform superposition, one query produces Σₓ (−1)^{f(x)}|x⟩: information about *all* f(x) is encoded in signs. You cannot read signs directly, but an interference step (Hadamards) converts a global property of those signs into measurable probabilities.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

qc = QuantumCircuit(3)
qc.h([0, 1])                          # query register in uniform superposition
qc.x(2); qc.h(2)                      # target in |->
qc.ccx(0, 1, 2)                       # bit oracle for f(x) = x0 AND x1
amps = Statevector(qc).data.reshape(2, 4)[0] * 2 * np.sqrt(2)     # slice with target q2 = 0, rescaled
print(np.round(amps.real, 3))         # x = 00, 01, 10, 11 -> [ 1.  1.  1. -1.]  (sign flip where f(x) = 1)
```

**Common mistake:** Forgetting to put the target in |−⟩. With the target in |0⟩ the oracle writes f(x) into the target and nothing is kicked back.

### Checkpoint quiz
1. With the target in |−⟩, a bit oracle acts as (a) a bit flip on the input (b) the phase (−1)^{f(x)} on |x⟩ (c) the identity → **b**
2. Phase kickback means (a) the eigenvalue phase of the target appears on the control (b) controls vanish (c) measurement is deferred → **a**
3. Query complexity counts (a) gates (b) oracle calls (c) qubits → **b**

**Ask the tutor:** "Why is |−⟩ an eigenstate of X?" · "Build the oracle for f(x) = x0 XOR x1."

---

## 6.2 Deutsch's algorithm

`id: m6-l2-deutsch` · 80 min · widgets: `FunctionTableToCircuit` · tags: `deutsch`, `interference`, `one-query`

**Objectives**
- Solve Deutsch's problem with a single oracle query.
- Derive why measuring the input qubit reveals f(0) ⊕ f(1).

### Content
**Problem.** f: {0,1} → {0,1} is either *constant* (f(0) = f(1)) or *balanced* (f(0) ≠ f(1)). Classically you must query twice. A quantum computer needs **one** query.

**Circuit.** Start with |0⟩|1⟩, apply H to both qubits, call the oracle, apply H to the first qubit, and measure it.

**Derivation.** After the first Hadamards the state is |+⟩|−⟩. The phase oracle gives (1/√2)[(−1)^{f(0)}|0⟩ + (−1)^{f(1)}|1⟩]|−⟩. Factoring out (−1)^{f(0)} leaves (|0⟩ + (−1)^{f(0)⊕f(1)}|1⟩)/√2. A final H maps this to |f(0) ⊕ f(1)⟩: 0 means constant, 1 means balanced, with certainty.

**Oracles.** f = 0: nothing. f = 1: X on the target. f = x: CNOT. f = ¬x: CNOT then X on the target.

The speedup (2 → 1 queries) is modest. The value of Deutsch's algorithm is the *pattern*: prepare superposition, query once, interfere, measure.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

oracles = {
    "f(x)=0":   lambda qc: None,
    "f(x)=1":   lambda qc: qc.x(1),
    "f(x)=x":   lambda qc: qc.cx(0, 1),
    "f(x)=1-x": lambda qc: (qc.cx(0, 1), qc.x(1)),
}
for name, oracle in oracles.items():
    qc = QuantumCircuit(2)
    qc.x(1); qc.h([0, 1])             # |0>|1> -> |+>|->
    oracle(qc)
    qc.h(0)
    p1 = Statevector(qc).probabilities([0])[1]          # probability that the input qubit reads 1
    print(f"{name:9} -> P(input = 1) = {p1:.1f} ->", "balanced" if p1 > 0.5 else "constant")
```

**Common mistake:** Measuring the target qubit. The answer is in the *input* qubit.

### Checkpoint quiz
1. Deutsch's algorithm uses how many oracle queries? (a) 1 (b) 2 (c) 4 → **a**
2. Measuring 1 on the input qubit means f is (a) constant (b) balanced (c) undefined → **b**
3. Before the oracle, the target qubit is in (a) |0⟩ (b) |+⟩ (c) |−⟩ → **c**

**Ask the tutor:** "Show the amplitudes after each gate." · "Why is the target left unchanged?"

---

## 6.3 Deutsch–Jozsa

`id: m6-l3-deutsch-jozsa` · 80 min · widgets: `OraclePicker` · tags: `deutsch-jozsa`, `query-separation`

**Objectives**
- Run Deutsch–Jozsa for n input bits and read its output.
- State precisely which classical model the quantum speedup is measured against.

### Content
**Problem.** f: {0,1}ⁿ → {0,1} is promised to be either constant or *balanced* (exactly half the inputs give 1). Decide which.

**Classical cost.** A deterministic algorithm needs 2ⁿ⁻¹ + 1 queries in the worst case. **Quantum cost:** exactly **one** query.

**Circuit.** Start with |0…0⟩|1⟩. Apply H to all n + 1 qubits, query the oracle, apply H to the n input qubits, and measure them.

**Why it works.** The amplitude of |0…0⟩ at the end is (1/2ⁿ) Σₓ (−1)^{f(x)}. For constant f this is ±1; for balanced f the signs cancel exactly and it is 0. So: all-zeros means constant, anything else means balanced.

**Honest caveat.** The exponential gap is against *deterministic* classical algorithms. A *randomized* classical algorithm solves the problem with high probability using only a constant number of queries. Deutsch–Jozsa shows exact quantum advantage in the query model, not an exponential speedup over randomized algorithms. Simon's algorithm (lesson 6.5) is the first example against randomized ones.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def deutsch_jozsa(n, oracle):
    qc = QuantumCircuit(n + 1)
    qc.x(n); qc.h(range(n + 1))
    oracle(qc, n)
    qc.h(range(n))
    return Statevector(qc).probabilities(list(range(n)))[0]       # P(input register = 00...0)

constant = lambda qc, n: qc.x(n)                         # f(x) = 1 for all x
balanced = lambda qc, n: (qc.cx(0, n), qc.cx(2, n))      # f(x) = x0 XOR x2

for name, oracle in [("constant", constant), ("balanced", balanced)]:
    p = deutsch_jozsa(3, oracle)
    print(f"{name:9} P(000) = {p:.2f} ->", "constant" if p > 0.5 else "balanced")
```

**Common mistake:** Claiming "exponential speedup" without saying against what. Specify deterministic vs randomized.

### Checkpoint quiz
1. Deterministic classical worst-case queries for Deutsch–Jozsa: (a) n (b) 2ⁿ⁻¹ + 1 (c) 1 → **b**
2. An all-zeros outcome means f is (a) constant (b) balanced (c) invalid → **a**
3. The exponential advantage in Deutsch–Jozsa is relative to (a) deterministic classical algorithms (b) all randomized algorithms (c) heuristics → **a**

**Ask the tutor:** "Why does a randomized algorithm beat the classical bound?" · "Verify the amplitude formula for n = 2."

---

## 6.4 Bernstein–Vazirani

`id: m6-l4-bernstein-vazirani` · 80 min · widgets: `HiddenStringChallenge` · tags: `bernstein-vazirani`, `hidden-string`

**Objectives**
- Recover a hidden bit string with one query.
- Explain why the Deutsch–Jozsa circuit outputs s.

### Content
**Problem.** The oracle computes f(x) = s·x mod 2 = s₁x₁ ⊕ … ⊕ sₙxₙ for a hidden string s. Find s.

**Classical cost:** n queries (ask for each unit vector eᵢ, which returns sᵢ). **Quantum cost:** one query, using the *same* circuit as Deutsch–Jozsa.

**Why it works.** The phase oracle prepares (1/√2ⁿ) Σₓ (−1)^{s·x}|x⟩. The Hadamard transform maps this state exactly to |s⟩. Measuring the input register returns s with certainty.

**Oracle construction.** Apply a CNOT from input qubit i to the target for every i with sᵢ = 1.

The speedup (n → 1) is linear, and the problem is mostly pedagogical. A *recursive* version (recursive Fourier sampling) was the first to give a super-polynomial oracle separation from classical randomized algorithms.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def bernstein_vazirani(s: str):
    n = len(s)
    qc = QuantumCircuit(n + 1)
    qc.x(n); qc.h(range(n + 1))
    for i, bit in enumerate(reversed(s)):            # s is written like a Qiskit bitstring: q_{n-1} ... q_0
        if bit == "1":
            qc.cx(i, n)                              # oracle for f(x) = s.x mod 2
    qc.h(range(n))
    probs = Statevector(qc).probabilities_dict(qargs=list(range(n)))
    return str(max(probs, key=probs.get))

for s in ["1011", "0110", "1111"]:
    print(s, "->", bernstein_vazirani(s))
```

**Common mistake:** Reading the output in the wrong bit order. Qiskit prints qubit n−1 first.

### Checkpoint quiz
1. Classical queries needed to find s: (a) 1 (b) n (c) 2ⁿ → **b**
2. Quantum queries needed: (a) 1 (b) n (c) log n → **a**
3. After the final Hadamards, the input register holds (a) f(x) (b) s (c) a random string → **b**

**Ask the tutor:** "Prove that H^{⊗n} maps the phase state to |s⟩." · "Why is this a linear, not exponential, speedup?"

---

## 6.5 Simon's algorithm

`id: m6-l5-simon` · 80 min · widgets: `LinearSystemSolver` · tags: `simon`, `exponential-separation`, `gf2`

**Objectives**
- State Simon's problem and its exponential separation.
- Run the circuit, collect samples, and solve for the hidden string over GF(2).

### Content
**Problem.** f: {0,1}ⁿ → {0,1}ⁿ is promised to satisfy f(x) = f(y) if and only if y = x or y = x ⊕ s, for a hidden string s ≠ 0. Find s.

**Classical cost:** Ω(2^{n/2}) queries, even randomized (a birthday-paradox collision search). **Quantum cost:** O(n) queries. This is an *exponential separation between bounded-error classical and quantum query complexity*.

**Circuit.** Apply H to the n input qubits, query the oracle (the output register starts at |0…0⟩), apply H again to the input qubits, and measure them. Each run returns a string y with **y · s = 0 (mod 2)**, drawn uniformly from the 2ⁿ⁻¹ strings orthogonal to s.

**Post-processing.** About n − 1 linearly independent y's determine s as the unique non-zero solution of the linear system {yᵢ · s = 0} over GF(2). Solve by Gaussian elimination (classical, polynomial time).

**Why it matters.** Simon's algorithm directly inspired Shor's: both find a hidden *period/subgroup structure* using a Fourier transform over a group (here (ℤ₂)ⁿ).

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

n, s = 3, 0b110                                    # hidden string s = 110
qc = QuantumCircuit(2 * n)
qc.h(range(n))
for i in range(n):                                 # copy x into the output register
    qc.cx(i, n + i)
j = (s & -s).bit_length() - 1                      # index of the lowest set bit of s
for i in range(n):                                 # then XOR s into the output when x_j = 1  (a 2-to-1 function)
    if (s >> i) & 1:
        qc.cx(j, n + i)
qc.h(range(n))

probs = Statevector(qc).probabilities_dict(qargs=list(range(n)))
ys = sorted(int(k, 2) for k, p in probs.items() if p > 1e-9)
print("measurable y:", [format(y, "03b") for y in ys])
print("all satisfy y.s = 0 (mod 2):", all(bin(y & s).count("1") % 2 == 0 for y in ys))
candidates = [t for t in range(1, 2 ** n) if all(bin(y & t).count("1") % 2 == 0 for y in ys)]
print("recovered s:", [format(t, "03b") for t in candidates])       # ['110']
```

**Common mistake:** Expecting a single run to give s. Each run gives one *linear equation* on s.

### Checkpoint quiz
1. Classical query complexity of Simon's problem is (a) O(n) (b) Ω(2^{n/2}) (c) O(1) → **b**
2. Each quantum run returns a y such that (a) y·s = 0 mod 2 (b) y = s (c) y = f(x) → **a**
3. The classical post-processing solves (a) a linear system over GF(2) (b) a differential equation (c) a quadratic program → **a**

**Ask the tutor:** "Why are the sampled y's uniform over s-orthogonal strings?" · "How is Simon related to Shor?"

---

## 6.6 Complexity primer

`id: m6-l6-complexity-primer` · 80 min · widgets: `ComplexityClassMap` · tags: `bqp`, `bpp`, `oracle-separation`, `error-reduction`

**Objectives**
- Define P, BPP, and BQP and state the known containments.
- Distinguish query separations from real-world speedups.

### Content
| Class | Meaning |
|---|---|
| **P** | Solvable deterministically in polynomial time |
| **BPP** | Solvable in polynomial time by a randomized algorithm with error ≤ 1/3 |
| **BQP** | Solvable in polynomial time by a quantum algorithm with error ≤ 1/3 |

Known: P ⊆ BPP ⊆ BQP ⊆ PSPACE. Whether BQP is strictly larger than BPP is open. NP-complete problems are *not* believed to be in BQP. Integer factoring and discrete log are in BQP (Shor) but not known to be in BPP.

**Error reduction.** The "1/3" is arbitrary. Repeating a bounded-error algorithm k times and taking a majority vote reduces the error exponentially in k, so O(log(1/ε)) repetitions reach error ε.

**Query vs time complexity.** Oracle results (DJ, BV, Simon, Grover) count queries; the oracle's own implementation cost is ignored. Simon's problem proves an oracle separation between BPP and BQP, but a separation relative to an oracle does not prove a separation of the real classes.

**Optimality.** Grover's quadratic speedup is *provably optimal* for unstructured search (BBBV 1997), so quantum computers are not expected to solve NP-complete problems by brute-force search faster than a quadratic improvement.

### Lab
```python
from math import comb

def majority_error(p_correct, k):
    """Probability that a majority vote of k independent runs (k odd) is wrong."""
    return sum(comb(k, i) * (1 - p_correct) ** i * p_correct ** (k - i) for i in range((k + 1) // 2, k + 1))

for k in (1, 5, 11, 21, 41):
    print(f"k = {k:>2} repetitions: error = {majority_error(2 / 3, k):.4f}")
```

**Common mistake:** Reading "BQP ⊇ BPP" as "quantum computers solve NP problems". They are not believed to.

### Checkpoint quiz
1. BQP stands for (a) bounded-error quantum polynomial time (b) binary quantum polynomial (c) basic quantum P → **a**
2. Simon's problem shows (a) an oracle separation between BPP and BQP (b) P = NP (c) factoring is easy classically → **a**
3. Majority-vote repetition reduces error to ε in (a) O(log 1/ε) runs (b) O(1/ε) runs (c) O(2ⁿ) runs → **a**

**Ask the tutor:** "What would it mean if BQP = BPP?" · "Why can't Grover solve NP-complete problems efficiently?"

---

## Module challenge and grader spec

**Build oracles from function tables.** For six hidden functions on n ≤ 4 bits (constant, balanced, and linear `s·x`), the learner submits a bit-oracle circuit, then solves Deutsch–Jozsa and Bernstein–Vazirani with it.
- **Grader:** verifies U_f|x, y⟩ = |x, y ⊕ f(x)⟩ for every basis input via the circuit's unitary; checks the DJ verdict and the recovered BV string; counts oracle calls (must be exactly 1 per run).
- **Module test:** the 18 pooled lesson questions. Pass at ≥ 75% plus the challenge.
