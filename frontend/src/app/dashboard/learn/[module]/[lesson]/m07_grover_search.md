# M7. Grover's search and amplitude amplification

**Level 2 (Intermediate) · ~7 h · needs: M6 · 6 lessons**

> Format and install notes: see the M0 file.

---

## 7.1 Unstructured search

`id: m7-l1-unstructured-search` · 70 min · widgets: `QueryCounter` · tags: `search`, `lower-bound`, `query-complexity`

**Objectives**
- Frame unstructured search as an oracle problem and state classical and quantum query complexity.
- Explain why Grover's speedup is optimal.

### Content
**Problem.** Given an oracle f: {0,1}ⁿ → {0,1} with N = 2ⁿ inputs, find an x with f(x) = 1 (a *marked* item). "Unstructured" means f has no exploitable pattern (not sorted, not indexed).

- **Classical:** N/2 queries on average, N in the worst case; randomization does not beat Ω(N).
- **Quantum (Grover, 1996):** about (π/4)√N queries, i.e. **O(√N)**.
- **Optimality:** the BBBV theorem (1997) shows any quantum algorithm needs Ω(√N) queries. Grover is optimal.

**Reality check.** The speedup counts *oracle calls*. Each Grover iteration must implement the oracle as a circuit, which may be expensive. Fault-tolerant machines also run slower logical clocks, so the break-even point for useful problems is far from trivial (lesson 7.6).

### Lab
```python
import numpy as np

print(f"{'n':>3} {'N':>16} {'classical (avg)':>18} {'Grover iterations':>18}")
for n in (4, 10, 20, 30, 40):
    N = 2 ** n
    print(f"{n:>3} {N:>16,} {N // 2:>18,} {int(np.floor(np.pi / 4 * np.sqrt(N))):>18,}")
```

**Common mistake:** Calling Grover's speedup "exponential". It is quadratic: N → √N.

### Checkpoint quiz
1. Grover's query complexity is (a) O(N) (b) O(√N) (c) O(log N) → **b**
2. Is Grover's speedup optimal for unstructured search? (a) yes, by the BBBV lower bound (b) no (c) unknown → **a**
3. Expected classical queries to find one marked item among N: (a) N/2 (b) √N (c) log N → **a**

**Ask the tutor:** "What does 'unstructured' rule out?" · "How would a sorted list change the picture?"

---

## 7.2 Oracle and diffuser

`id: m7-l2-oracle-diffuser` · 70 min · widgets: `StepThroughGrover` · tags: `grover`, `oracle`, `diffuser`, `mcz`

**Objectives**
- Build the phase oracle and the diffuser for n qubits.
- Run Grover and observe the success probability by iteration.

### Content
Grover's algorithm repeats two steps on the uniform superposition |s⟩ = H^{⊗n}|0…0⟩:

1. **Oracle** O: flips the sign of marked states, O|x⟩ = (−1)^{f(x)}|x⟩. (A bit oracle plus a |−⟩ target gives this by phase kickback.)
2. **Diffuser** D = 2|s⟩⟨s| − I, "inversion about the mean": every amplitude is reflected about the average amplitude. It is built as H^{⊗n} X^{⊗n} (multi-controlled Z) X^{⊗n} H^{⊗n} (up to a global phase).

The oracle makes the marked amplitude *negative*, which lowers the mean slightly. Reflecting about that mean then boosts the marked amplitude well above its neighbors. After about (π/4)√N rounds the marked state dominates.

A multi-controlled Z is a Z gate that applies −1 only when all its control qubits are |1⟩. It is built from H, a multi-controlled X, and H. To mark a bitstring with zeros, wrap the multi-controlled Z in X gates on those qubits.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def mcz(qc, qubits):
    """Multi-controlled Z: phase -1 on the all-ones state of `qubits`."""
    qc.h(qubits[-1]); qc.mcx(qubits[:-1], qubits[-1]); qc.h(qubits[-1])

def oracle(qc, n, marked):
    for m in marked:                                     # flip the phase of each marked bitstring
        zeros = [i for i, b in enumerate(reversed(m)) if b == "0"]
        if zeros: qc.x(zeros)
        mcz(qc, list(range(n)))
        if zeros: qc.x(zeros)

def diffuser(qc, n):
    qc.h(range(n)); qc.x(range(n)); mcz(qc, list(range(n))); qc.x(range(n)); qc.h(range(n))

def grover(n, marked, k):
    qc = QuantumCircuit(n); qc.h(range(n))
    for _ in range(k):
        oracle(qc, n, marked); diffuser(qc, n)
    return qc

for k in range(4):
    probs = Statevector(grover(3, ["101"], k)).probabilities_dict()
    print(f"k={k}: P('101') = {probs.get('101', 0):.3f}")      # 0.125, 0.781, 0.945, then it falls again
```
In `StepThroughGrover`, pause after the oracle and again after the diffuser to see the amplitude bars.

**Common mistake:** Reading the bitstring in the wrong order when writing the oracle. Qubit 0 is the *rightmost* character of the marked string.

### Checkpoint quiz
1. The Grover oracle (a) flips the sign of marked states (b) measures the register (c) adds amplitude to the marked state directly → **a**
2. The diffuser is (a) a reflection about the uniform superposition (b) a measurement (c) a QFT → **a**
3. After applying only the oracle, the probability of the marked state (a) is unchanged (b) doubles (c) becomes 1 → **a**

**Ask the tutor:** "Show 'inversion about the mean' numerically for N = 4." · "How do I mark two bitstrings?"

---

## 7.3 The geometry of Grover

`id: m7-l3-grover-geometry` · 70 min · widgets: `AmplitudePlot`, `IterationSlider` · tags: `grover`, `rotation`, `optimal-iterations`

**Objectives**
- Explain a Grover iteration as a rotation in a 2D plane.
- Compute the optimal number of iterations and recognize overshooting.

### Content
Let |w⟩ be the normalized superposition of the M marked states and |r⟩ the normalized superposition of the other N − M. Then

|s⟩ = sin θ |w⟩ + cos θ |r⟩, with **sin θ = √(M/N)**.

The oracle reflects about |r⟩ (it flips the |w⟩ component). The diffuser reflects about |s⟩. Two reflections compose into a **rotation by 2θ** toward |w⟩. After k iterations the state is sin((2k + 1)θ)|w⟩ + cos((2k + 1)θ)|r⟩, so

**P(success) = sin²((2k + 1)θ).**

This peaks near (2k + 1)θ = π/2, giving **k ≈ π/(4θ) − 1/2 ≈ (π/4)√(N/M)**.

**Overshooting.** The rotation does not stop at the target. Past the optimum the success probability *drops* and then oscillates. Running Grover longer is not better. For N = 64 and M = 1, k = 6 gives 99.7%, and k = 12 gives nearly 0.

### Lab
```python
import numpy as np

N, M = 64, 1
theta = np.arcsin(np.sqrt(M / N))
k_opt = int(round(np.pi / (4 * theta) - 0.5))
print("theta =", round(theta, 4), "| optimal k =", k_opt)
for k in range(13):
    p = np.sin((2 * k + 1) * theta) ** 2
    print(f"k={k:>2}  P={p:.3f}  {'#' * int(40 * p)}")
```
In `IterationSlider`, push k past the optimum and watch the probability fall.

**Common mistake:** Using too many iterations "to be safe". Overshooting reduces the success probability.

### Checkpoint quiz
1. Each Grover iteration rotates the state by (a) θ (b) 2θ (c) π/2 → **b**
2. Overshooting the optimal iteration count (a) lowers the success probability (b) increases it forever (c) has no effect → **a**
3. The optimal number of iterations scales as (a) √(N/M) (b) N/M (c) log N → **a**

**Ask the tutor:** "Why are two reflections a rotation?" · "Derive sin²((2k+1)θ)."

---

## 7.4 Multiple and unknown solutions

`id: m7-l4-multiple-unknown-solutions` · 70 min · widgets: `SolutionCountTuner` · tags: `grover`, `quantum-counting`, `bbht`

**Objectives**
- Adjust the iteration count for M > 1 marked items.
- Describe two ways to handle an unknown M.

### Content
**Known M.** Use θ = arcsin√(M/N) and k ≈ (π/4)√(N/M). More solutions need *fewer* iterations. A special case: if M = N/4 then θ = π/6 and **one** iteration gives success probability exactly 1.

**Too many solutions.** If M ≥ N/2 (θ ≥ π/4), Grover does not help: just sample a random item, which is already marked with probability ≥ ½.

**Unknown M.**
1. **Quantum counting:** run quantum phase estimation (M8) on the Grover operator. Its eigenphases are ±2θ, so you estimate θ and hence M = N sin²θ.
2. **BBHT exponential search** (Boyer–Brassard–Høyer–Tapp): repeat with a *random* iteration count drawn from [0, m), growing m by a factor of 6/5 after each failure up to √N. Expected cost is O(√(N/M)) without knowing M.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def mcz(qc, q):
    qc.h(q[-1]); qc.mcx(q[:-1], q[-1]); qc.h(q[-1])

def grover(n, marked, k):
    qc = QuantumCircuit(n); qc.h(range(n))
    for _ in range(k):
        for m in marked:
            zeros = [i for i, b in enumerate(reversed(m)) if b == "0"]
            if zeros: qc.x(zeros)
            mcz(qc, list(range(n)))
            if zeros: qc.x(zeros)
        qc.h(range(n)); qc.x(range(n)); mcz(qc, list(range(n))); qc.x(range(n)); qc.h(range(n))
    return qc

marked = ["001", "110"]                                   # N = 8, M = 2  ->  theta = pi/6
for k in range(4):
    probs = Statevector(grover(3, marked, k)).probabilities_dict()
    print(f"k={k}: P(marked) = {sum(probs.get(m, 0) for m in marked):.3f}")     # 0.25, 1.0, 0.25, 0.25

def bbht(N, M, rng, lam=6 / 5):
    theta = np.arcsin(np.sqrt(M / N)); m, queries = 1.0, 0
    while True:
        k = int(rng.integers(0, int(np.ceil(m))))
        queries += k + 1                                   # k Grover iterations plus one verification query
        if rng.random() < np.sin((2 * k + 1) * theta) ** 2:
            return queries
        m = min(lam * m, np.sqrt(N))

rng = np.random.default_rng(0)
for M in (1, 10, 100):
    avg = np.mean([bbht(4096, M, rng) for _ in range(300)])
    print(f"M={M:>3}: mean queries = {avg:6.1f}   sqrt(N/M) = {np.sqrt(4096 / M):5.1f}")
```

**Common mistake:** Using the single-solution iteration count when there are several solutions. You will overshoot.

### Checkpoint quiz
1. With M = N/4 marked items, one Grover iteration gives success probability (a) 1/4 (b) 1/2 (c) 1 → **c**
2. When M is unknown you can (a) use quantum counting or randomized iteration counts (BBHT) (b) never use Grover (c) double N → **a**
3. If half the items are marked, Grover (a) helps a lot (b) is unnecessary because sampling already works (c) gives a quadratic speedup → **b**

**Ask the tutor:** "Why are the Grover operator's eigenphases ±2θ?" · "Why does BBHT grow m geometrically?"

---

## 7.5 Amplitude amplification

`id: m7-l5-amplitude-amplification` · 70 min · widgets: `AmplificationDemo` · tags: `amplitude-amplification`, `amplitude-estimation`

**Objectives**
- State amplitude amplification as a generalization of Grover.
- Compare its cost with classical repetition.

### Content
Suppose a quantum algorithm A prepares A|0⟩ = sin θ |good⟩ + cos θ |bad⟩, so a measurement succeeds with probability p = sin²θ. Classically you repeat about 1/p times. **Amplitude amplification** uses the operator

Q = −A S₀ A† S_good,

where S_good flips the sign of good states and S₀ flips the sign of |0…0⟩. Each application of Q rotates by 2θ, exactly as in Grover (where A = H^{⊗n}). After k ≈ π/(4θ) = O(1/√p) applications the success probability is near 1: a **quadratic speedup over repetition**.

**Amplitude estimation** (M13) runs phase estimation on Q to estimate θ, and so p = sin²θ, with error O(1/M) from M applications, versus O(1/√M) for classical sampling.

Uses: boosting randomized or heuristic algorithms, quantum counting, minimum finding, and Monte Carlo estimation. It needs A to be implementable *and invertible* (A† is part of Q).

### Lab
```python
import numpy as np

p = 0.05                                      # success probability of the base algorithm A
theta = np.arcsin(np.sqrt(p))
k = int(round(np.pi / (4 * theta) - 0.5))
print("amplified success probability after", k, "rounds:", round(np.sin((2 * k + 1) * theta) ** 2, 4))
print("calls to A or A-dagger:", 2 * k + 1)
print("classical repetitions for 95% success:", int(np.ceil(np.log(0.05) / np.log(1 - p))))
```

**Common mistake:** Forgetting that amplitude amplification needs A† (the inverse circuit). Black-box measurement-based subroutines cannot be amplified.

### Checkpoint quiz
1. Amplitude amplification gives (a) a quadratic speedup over repetition (b) an exponential speedup (c) no speedup → **a**
2. It requires (a) a circuit A and a reflection about the good states (b) QRAM (c) a quantum database → **a**
3. Quantum counting uses (a) phase estimation on the Grover operator (b) Simon's algorithm (c) BB84 → **a**

**Ask the tutor:** "Show that Q rotates by 2θ." · "How do I boost a randomized algorithm with amplitude amplification?"

---

## 7.6 Applications and caveats

`id: m7-l6-grover-applications` · 70 min · widgets: `PuzzleToOracle` · tags: `sat`, `graph-coloring`, `oracle-construction`, `caveats`

**Objectives**
- Build a Grover oracle for a constraint-satisfaction problem.
- List the practical caveats of Grover search.

### Content
**Pattern.** For a problem with candidate solutions x and a checkable constraint:
1. Compute each constraint into an ancilla (reversible circuit).
2. Flip the phase if all constraints hold (a multi-controlled Z on the ancillas).
3. **Uncompute** the ancillas so they return to |0⟩ (lesson 3.5), then apply the diffuser on the *variable* qubits.

**Example.** 2-coloring a 4-cycle: 4 vertex qubits, 4 edge ancillas (ancilla = 1 if the endpoints differ). There are N = 16 colorings and M = 2 valid ones (0101 and 1010), so k = 2 iterations give about 94.5%.

**Caveats.**
- The speedup is only **quadratic**.
- The oracle's circuit cost counts: a Grover step is as expensive as the constraint check.
- Fault-tolerant machines have slow logical clocks and large error-correction overheads, so a quadratic speedup breaks even only for very large or very costly instances.
- Strong classical solvers (SAT, constraint propagation) exploit structure that Grover ignores. Grover is best viewed as a subroutine (for example in minimum finding or backtracking), not a drop-in solver.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

edges = [(0, 1), (1, 2), (2, 3), (3, 0)]                 # 4-cycle: exactly 2 valid 2-colorings
nv, ne = 4, len(edges)

def coloring_oracle(qc):
    anc = list(range(nv, nv + ne))
    for a, (u, v) in zip(anc, edges):                    # ancilla a = 1 iff the endpoints differ
        qc.cx(u, a); qc.cx(v, a)
    qc.h(anc[-1]); qc.mcx(anc[:-1], anc[-1]); qc.h(anc[-1])      # phase flip when all edges are satisfied
    for a, (u, v) in zip(anc, edges):                    # uncompute the ancillas
        qc.cx(v, a); qc.cx(u, a)

def diffuser(qc, q):
    qc.h(q); qc.x(q)
    qc.h(q[-1]); qc.mcx(q[:-1], q[-1]); qc.h(q[-1])
    qc.x(q); qc.h(q)

qc = QuantumCircuit(nv + ne)
qc.h(range(nv))
for _ in range(2):                                        # k = round(pi / (4 asin(sqrt(2/16))) - 1/2) = 2
    coloring_oracle(qc); diffuser(qc, list(range(nv)))
probs = Statevector(qc).probabilities_dict(qargs=list(range(nv)))
top = sorted(probs.items(), key=lambda kv: -kv[1])[:3]
print([(str(k), round(float(v), 3)) for k, v in top])     # '0101' and '1010' share about 94.5%
```

**Common mistake:** Leaving the edge ancillas un-uncomputed. They stay entangled with the vertices and ruin the interference.

### Checkpoint quiz
1. In a Grover oracle for a constraint problem, ancillas are (a) uncomputed after marking (b) measured immediately (c) left as garbage → **a**
2. The main practical caveat of Grover search is (a) oracle cost and only a quadratic speedup (b) it needs n = 2 (c) it cannot run on simulators → **a**
3. A 2-coloring of a 4-cycle has how many valid colorings? (a) 1 (b) 2 (c) 4 → **b**

**Ask the tutor:** "Build the oracle for 3-coloring a triangle." · "When would Grover beat a classical SAT solver?"

---

## Module challenge and grader spec

**Grover on 3–4 qubits.** The learner builds a Grover circuit for hidden marked strings (n = 3 with one marked item, n = 4 with two marked items) and chooses the iteration count.
- **Grader:** computes the exact success probability from the statevector; requires ≥ 0.90 for each case; also checks that the iteration count is within ±1 of the optimum.
- **Mini-project (choose one):** solve a 2×2 binary Sudoku (rows and columns each contain 0 and 1; its constraint graph is a 4-cycle) or 3-color a small graph. Deliver the oracle construction, the iteration count derivation, and measured success probability.
- **Module test:** the 18 pooled lesson questions. Pass at ≥ 75% plus the challenge.
