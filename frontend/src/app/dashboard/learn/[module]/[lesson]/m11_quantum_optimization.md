# M11. Quantum optimization


**Duration:** \~8 h · **Needs:** M10 · **Outcome:** Map problems to Hamiltonians and solve them with QAOA. **Module challenge:** QAOA for MaxCut on 4–6-node graphs, graded by approximation ratio against brute force. **Running example:** a 5-node graph with edges (0,1), (1,2), (2,3), (3,4), (4,0), (0,2) appears throughout so that results can be compared across lessons.

---

### Lesson 11.1: Problems as Hamiltonians

```yaml
id: m11-l1-problems-as-hamiltonians
module: M11
level: advanced
duration_min: 50
prerequisites: [m10-l2-observables]
concept_tags: [maxcut, qubo, ising, cost-hamiltonian]
widgets: [GraphToHamiltonianConverter]
backends: [pennylane, aer]
```

**Objectives** - Write the MaxCut objective as an Ising Hamiltonian over Pauli-Z operators. - Convert a QUBO (binary variables) to an Ising model using x = (1 − z)/2. - Verify by brute force that the Hamiltonian's ground state is the optimal solution.

**Theory**

Combinatorial optimization asks for a bitstring x ∈ {0,1}ⁿ that minimizes (or maximizes) a cost. The quantum recipe: build a **diagonal** Hamiltonian H_C whose eigenvalue on basis state |x⟩ equals the cost of x. Then the lowest-energy eigenstate encodes the optimum.

**MaxCut.** Given a graph, split vertices into two sets to maximize the number of edges crossing between them. With spin variables zᵢ = ±1 (zᵢ = 1 − 2xᵢ):

cut(z) = Σ\_{(i,j)∈E} (1 − zᵢzⱼ)/2

An edge contributes 1 when its endpoints differ. Replace zᵢ by the Pauli operator Zᵢ:

H_C = Σ\_{(i,j)∈E} ZᵢZⱼ, with cut = (|E| − ⟨H_C⟩)/2.

Maximizing the cut means *minimizing* ⟨H_C⟩. The constant |E|/2 does not change the optimizer.

**QUBO → Ising.** A QUBO has cost xᵀQx = Σᵢⱼ Qᵢⱼ xᵢxⱼ with xᵢ ∈ {0,1}. Substitute xᵢ = (1 − zᵢ)/2: - xᵢ = (1 − zᵢ)/2 - xᵢxⱼ = (1 − zᵢ − zⱼ + zᵢzⱼ)/4

This produces linear (Z) terms, quadratic (ZZ) terms, and a constant. The result is an **Ising model**: H = Σ hᵢZᵢ + Σ Jᵢⱼ ZᵢZⱼ + const.

> **Key idea:** Hamiltonian encoding is a *translation*, not a solution. The hard part (finding the ground state) remains. What the encoding buys you is a form quantum algorithms can act on.
> 
> **Common mistake:** Mixing up maximization and minimization. If your cost is "number of cut edges," the Hamiltonian that *minimizes* correctly has the opposite sign, as above.

**Interactive demo: Graph-to-Hamiltonian converter.** Learner draws a graph by clicking nodes and edges. The tool prints H_C as a Pauli sum, the full table of 2ⁿ cut values, and highlights the optimal bitstrings.

**Guided lab: MaxCut Hamiltonian and brute force**

```python
import itertools
import numpy as np

n = 5
edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0), (0, 2)]

def cut_value(bits):
    return sum(bits[i] != bits[j] for i, j in edges)

def ising_energy(bits):
    z = [1 - 2 * b for b in bits]
    return sum(z[i] * z[j] for i, j in edges)       # eigenvalue of H_C on |bits>

table = {b: (cut_value(b), ising_energy(b)) for b in itertools.product([0, 1], repeat=n)}
best_cut = max(c for c, _ in table.values())
print("max cut =", best_cut)
print("optimal strings:", [''.join(map(str, b)) for b, (c, _) in table.items() if c == best_cut])

# Check the identity cut = (|E| - energy) / 2 for every bitstring
assert all(c == (len(edges) - e) / 2 for c, e in table.values())

# QUBO -> Ising for a tiny QUBO: minimize x0 + x1 - 2*x0*x1  (a "XNOR" cost)
def qubo_cost(x):
    return x[0] + x[1] - 2 * x[0] * x[1]

def ising_cost(z):
    # substituting x = (1 - z)/2
    x = [(1 - zi) / 2 for zi in z]
    return qubo_cost(x)

for z in itertools.product([1, -1], repeat=2):
    print("z =", z, " cost =", ising_cost(z))
```

Steps for the learner: 1. Confirm the assertion passes and list the optimal strings. Explain why they come in complementary pairs (global bit-flip symmetry). 2. Expand the tiny QUBO by hand into h, J, and constant, then verify against the table. 3. Add a sixth node and a new edge and re-run.

**Checkpoint quiz** 1. Which Pauli appears in a MaxCut cost Hamiltonian? → *Z (ZᵢZⱼ per edge).* 2. If ⟨H_C⟩ = Σ ZᵢZⱼ, how do you get the expected cut size? → *(|E| − ⟨H_C⟩)/2.* 3. Why do MaxCut solutions come in pairs? → *Flipping every bit leaves every edge's cut status unchanged.* 4. Convert xᵢxⱼ to spin variables. → *(1 − zᵢ − zⱼ + zᵢzⱼ)/4.*

**AI tutor hooks** - "Why use Z operators and not X?" - "How do I encode an integer variable that takes 3 values?" (leads to one-hot or binary encodings with penalties) - Hint tiers: (1) *What does zᵢzⱼ equal for an uncut edge?* (2) *Write the table for one edge.* (3) *Full derivation.*

**Recap:** Cost → diagonal Hamiltonian; MaxCut: H_C = ΣZZ; QUBO → Ising via x = (1 − z)/2. Reading: Lucas, *Ising formulations of many NP problems* (2014).

---

### Lesson 11.2: QAOA

```yaml
id: m11-l2-qaoa
module: M11
level: advanced
duration_min: 60
prerequisites: [m11-l1-problems-as-hamiltonians, m10-l4-optimizers]
concept_tags: [qaoa, cost-unitary, mixer, depth-p]
widgets: [QAOACircuitGenerator]
backends: [pennylane, aer]
```

**Objectives** - Construct the QAOA circuit from the cost and mixer unitaries for a given graph and depth p. - Optimize (γ, β) with a classical optimizer and compute the approximation ratio. - Explain how QAOA relates to adiabatic evolution.

**Theory**

The **Quantum Approximate Optimization Algorithm** (Farhi, Goldstone, Gutmann, 2014) is a variational algorithm with a *problem-specific* ansatz:

|γ, β⟩ = U_B(β_p) U_C(γ_p) ⋯ U_B(β₁) U_C(γ₁) |+⟩^⊗n

where - **Cost unitary** U_C(γ) = e^{−iγH_C}: phases each basis state by its cost. - **Mixer unitary** U_B(β) = e^{−iβB} with B = Σᵢ Xᵢ: moves amplitude between bitstrings. - Initial state |+⟩^⊗n is an equal superposition of all candidate solutions and the ground state of −B.

For H_C = Σ ZᵢZⱼ, each edge contributes e^{−iγZᵢZⱼ}, which is a two-qubit ZZ rotation (in PennyLane `IsingZZ(2γ)`, because IsingZZ(φ) = e^{−iφ ZZ/2}). The mixer is a layer of RX(2β) gates.

**Depth p** is the number of (U_C, U_B) pairs. Larger p can only improve the best achievable expectation (nested ansätze) and in the limit p → ∞ QAOA can reproduce adiabatic evolution. The circuit has 2p parameters regardless of graph size. One QAOA layer costs one RZZ per edge and one RX per qubit.

The cost to minimize is the measured ⟨H_C⟩. The **approximation ratio** is r = ⟨cut⟩ / C_max. For 3-regular graphs, p = 1 QAOA is guaranteed r ≥ 0.6924 (Farhi et al., 2014).

> **Key idea:** QAOA is *Trotterized annealing with free step sizes*: alternating "phase by cost" and "mix", with the angles learned instead of scheduled.
> 
> **Common mistake:** Reporting ⟨H_C⟩ as the answer. A practical solver samples bitstrings and returns the *best sampled cut*, which can be better than the average.

**Interactive demo: QAOA circuit generator.** Learner picks a graph and p. The tool draws the circuit, counts gates and depth, and exports to Qiskit or Cirq code.

**Guided lab: QAOA MaxCut (PennyLane)**

```python
import itertools
import numpy as onp
import pennylane as qml
from pennylane import numpy as np

n = 5
edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0), (0, 2)]
best_cut = max(sum(b[i] != b[j] for i, j in edges)
               for b in itertools.product([0, 1], repeat=n))

def run_qaoa(n, edges, p, steps=150, lr=0.1, init=None, seed=0):
    dev = qml.device("default.qubit", wires=n)
    H_C = qml.dot([1.0] * len(edges),
                  [qml.PauliZ(i) @ qml.PauliZ(j) for i, j in edges])

    @qml.qnode(dev)
    def expect_H(params):
        for w in range(n):
            qml.Hadamard(wires=w)
        for l in range(p):
            for i, j in edges:
                qml.IsingZZ(2 * params[0][l], wires=[i, j])   # e^{-i gamma ZZ}
            for w in range(n):
                qml.RX(2 * params[1][l], wires=w)             # e^{-i beta X}
        return qml.expval(H_C)

    onp.random.seed(seed)
    start = init if init is not None else onp.random.uniform(0, 0.5, (2, p))
    params = np.array(start, requires_grad=True)
    opt = qml.AdamOptimizer(lr)
    for _ in range(steps):
        params = opt.step(expect_H, params)
    exp_cut = (len(edges) - float(expect_H(params))) / 2
    return params, exp_cut, expect_H

for p in [1, 2, 3]:
    params, exp_cut, _ = run_qaoa(n, edges, p)
    print(f"p={p}: expected cut = {exp_cut:.3f}, approximation ratio = {exp_cut / best_cut:.3f}")
```

Steps for the learner: 1. Run for p = 1, 2, 3 and record the approximation ratio. Does it increase with p? 2. Re-run p = 2 with five different seeds. Is the result seed-dependent? Why? 3. Add a probability readout (a QNode returning `qml.probs`) and extract the most likely bitstring. Verify its cut value equals `best_cut`. 4. Count RZZ and RX gates for p = 3.

**Checkpoint quiz** 1. What does U_C(γ) do to a computational basis state |x⟩? → *Multiplies it by the phase e^{−iγ·C(x)}.* 2. How many variational parameters does depth-p QAOA have? → *2p.* 3. What is the initial state, and why? → *|+⟩^⊗n, the uniform superposition over all bitstrings (and the ground state of the mixer's negative).* 4. Why can the best sampled bitstring beat ⟨cut⟩? → *Expectation averages over the distribution; sampling returns the best of many draws.*

**AI tutor hooks** - "Why does the mixer use X and not Z?" (Z commutes with H_C and cannot move amplitude between bitstrings) - "Why does my p = 2 result sometimes lose to p = 1?" (optimizer/landscape issue, not an ansatz limit) - Hint tiers: (1) *What gates implement each edge term?* (2) *Check IsingZZ's angle convention.* (3) *Full circuit.*

**Recap:** QAOA = alternating cost/mixer layers, 2p parameters, classical outer loop. Reading: Farhi et al., *A quantum approximate optimization algorithm* (2014); Blekos et al., *A review on QAOA* (2024).

---

### Lesson 11.3: Parameter landscapes

```yaml
id: m11-l3-landscapes
module: M11
level: advanced
duration_min: 50
prerequisites: [m11-l2-qaoa]
concept_tags: [landscape, initialization, layerwise-training, parameter-transfer]
widgets: [GammaBetaHeatmap]
backends: [pennylane]
```

**Objectives** - Plot the p = 1 (γ, β) cost landscape and identify its symmetries. - Initialize deeper circuits from shallower solutions (layerwise training, INTERP). - Explain parameter transfer between similar graphs.

**Theory**

At p = 1 there are only two parameters, so we can scan the entire landscape. For unweighted graphs with integer edge weights the landscape is periodic: γ with period π, β with period π/2 (the latter because e^{−i(π/2)X} = −iX applies a global bit flip, which is a symmetry of H_C). There is also a time-reversal symmetry (γ, β) → (−γ, −β). So scanning γ ∈ \[0, π), β ∈ \[0, π/2) covers everything.

For larger p, the landscape has 2p dimensions with many local minima. Good initialization matters:

- **Layerwise training:** optimize p = 1, then add a layer initialized near zero (or interpolated), re-optimize all parameters, repeat.
- **INTERP (Zhou et al., 2020):** from optimal depth-p parameters x₁…x_p, initialize depth p + 1 by linear interpolation. With x₀ = x\_{p+1} = 0: x′ᵢ = ((i − 1)/p)·xᵢ₋₁ + ((p − i + 1)/p)·xᵢ, for i = 1…p + 1. Parameters at optimum often vary smoothly with layer index, so this lands near a good minimum.
- **Parameter transfer:** optimal parameters for small instances of a graph family (e.g., random 3-regular) often work well on larger instances from the same family (Brandão et al., 2018; Galda et al., 2021). This turns an expensive optimization into a one-time cost.

> **Key idea:** QAOA optimization is mostly an *initialization* problem. Structure (smoothness across layers, similarity across instances) is the lever.
> 
> **Common mistake:** Using random initialization at depth p ≥ 3 and concluding QAOA "doesn't improve with depth." Often the optimizer simply landed in a poor basin.

**Interactive demo: (γ, β) heatmap.** A p = 1 heatmap for the chosen graph with the optimum marked. Learners click a point to run the circuit and see the sampled histogram. A second panel shows layerwise trajectories across p.

**Guided lab: scan, then interpolate** (uses `run_qaoa` from Lesson 11.2)

```python
import numpy as onp
import pennylane as qml
import matplotlib.pyplot as plt

# 1. p = 1 landscape scan
n = 5
edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0), (0, 2)]
dev = qml.device("default.qubit", wires=n)
H_C = qml.dot([1.0] * len(edges), [qml.PauliZ(i) @ qml.PauliZ(j) for i, j in edges])

@qml.qnode(dev)
def p1(g, b):
    for w in range(n):
        qml.Hadamard(wires=w)
    for i, j in edges:
        qml.IsingZZ(2 * g, wires=[i, j])
    for w in range(n):
        qml.RX(2 * b, wires=w)
    return qml.expval(H_C)

gs = onp.linspace(0, onp.pi, 40)
bs = onp.linspace(0, onp.pi / 2, 40)
Z = onp.array([[float(p1(g, b)) for g in gs] for b in bs])
plt.imshow(Z, origin="lower", extent=[0, onp.pi, 0, onp.pi / 2], aspect="auto")
plt.xlabel("gamma"); plt.ylabel("beta"); plt.colorbar(label="<H_C>"); plt.show()

# 2. INTERP initialization for p -> p+1
def interp(x):
    p = len(x)
    xe = onp.concatenate([[0.0], x, [0.0]])           # xe[i] = x_i, with x_0 = x_{p+1} = 0
    return onp.array([(i - 1) / p * xe[i - 1] + (p - i + 1) / p * xe[i]
                      for i in range(1, p + 2)])

params, cut, _ = run_qaoa(n, edges, p=1)
for p in [2, 3, 4]:
    g0, b0 = interp(onp.array(params[0])), interp(onp.array(params[1]))
    params, cut, _ = run_qaoa(n, edges, p=p, init=onp.array([g0, b0]), steps=100)
    print(f"p={p} (INTERP init): expected cut = {cut:.3f}")
```

Steps for the learner: 1. Identify the periodicity and reflection symmetry in the heatmap. 2. Compare p = 3 reached via INTERP against p = 3 from five random seeds (same number of steps). Tabulate. 3. Estimate how many circuit evaluations each strategy used.

**Checkpoint quiz** 1. Why does the p = 1 landscape repeat with period π/2 in β? → *e^{−i(π/2)X} is a global bit flip, a symmetry of H_C, so expectations repeat.* 2. What does INTERP do? → *Initializes depth p+1 by linearly interpolating optimal depth-p parameters.* 3. What is parameter transfer? → *Reusing optimal parameters from small instances of a graph family on larger ones.* 4. Why initialize new layers near zero in layerwise training? → *Zero angles leave the circuit equal to the previous optimum, so cost does not get worse.*

**AI tutor hooks** - "Why do optimal QAOA parameters look smooth across layers?" (connection to annealing schedules, Lesson 11.4) - "Can I trust transferred parameters on a very different graph?" - Hint tiers: (1) *Check what a zero-angle layer does.* (2) *Plot γᵢ vs i.* (3) *Worked INTERP example.*

**Recap:** Scan p = 1; initialize deeper circuits by layerwise/INTERP; transfer parameters across a family. Reading: Zhou et al., *QAOA: performance, mechanism, and implementation on near-term devices* (2020); Brandão et al., *For fixed control parameters the QAOA objective function concentrates* (2018).

---

### Lesson 11.4: Quantum annealing

```yaml
id: m11-l4-annealing
module: M11
level: advanced
duration_min: 50
prerequisites: [m11-l2-qaoa]
concept_tags: [adiabatic-theorem, annealing, spectral-gap, gate-vs-annealer]
widgets: [AnnealScheduleAnimation]
backends: [numpy]
```

**Objectives** - State the adiabatic theorem and the role of the minimum spectral gap. - Simulate adiabatic evolution on a small MaxCut instance and plot success probability vs total time. - Contrast annealing hardware with gate-model QAOA.

**Theory**

**Adiabatic quantum computation.** Define a time-dependent Hamiltonian that interpolates from an easy problem to the target:

H(s) = (1 − s) H_B + s H_C, s = t/T from 0 to 1,

with H_B = −Σ Xᵢ (ground state |+⟩^⊗n, easy to prepare) and H_C the problem Hamiltonian. The **adiabatic theorem** says: if the evolution is slow enough, a system that starts in the ground state stays in the instantaneous ground state, and ends in the ground state of H_C. "Slow enough" is controlled by the minimum gap g_min between the ground and first excited state:

T ≫ max_s ‖dH/ds‖ / g_min²

(up to constants and the matrix-element form of the condition). If the gap closes exponentially with n at a phase transition, the required time is exponential.

**Symmetry caveat.** For MaxCut, H_C has a two-fold degenerate ground space (global bit flip). The relevant gap is to the first excited state in the *same symmetry sector* as the initial state (the +1 eigenspace of Πᵢ Xᵢ), since symmetry forbids transitions between sectors.

**Quantum annealing** hardware (e.g., D-Wave) runs this protocol (with noise, finite temperature, and restricted connectivity) natively on a physical Ising model, usually with a transverse-field schedule rather than a unitary-gate circuit. It is not universal in the gate-model sense and is not covered by the standard error-correction theory. Open questions remain about when it beats good classical heuristics, so claims should be benchmarked (Lesson 11.5).

**QAOA connection.** Discretizing H(s) into p Trotter steps, with step sizes fixed by the schedule, gives a QAOA circuit with particular angles. QAOA is more general since angles are free, and for any fixed p it can sometimes beat the corresponding annealing schedule using short circuits.

> **Key idea:** Annealing trades *circuit depth* for *evolution time*; QAOA trades *evolution time* for *optimized angles*. Both are controlled by the same spectral structure.
> 
> **Common mistake:** Reading the adiabatic condition as a guarantee of efficiency. It gives a time bound; whether that bound is polynomial depends on the gap.

**Interactive demo: Anneal-schedule animation.** Plots the lowest eigenvalues of H(s) as s goes from 0 to 1, with a moving marker, the gap highlighted, and a slider for T showing the instantaneous population in each eigenstate.

**Guided lab: simulate adiabatic evolution (NumPy/SciPy)**

```python
import numpy as np
from scipy.linalg import expm
from functools import reduce

n = 4
edges = [(0, 1), (1, 2), (2, 3), (3, 0)]            # 4-cycle: max cut = 4
X = np.array([[0, 1], [1, 0]]); I = np.eye(2)

def xop(i):
    return reduce(np.kron, [X if k == i else I for k in range(n)])

H_B = -sum(xop(i) for i in range(n))
zval = lambda idx, i: 1 - 2 * ((idx >> (n - 1 - i)) & 1)
diag = np.array([sum(zval(k, i) * zval(k, j) for i, j in edges) for k in range(2**n)], float)
H_C = np.diag(diag)
psi0 = np.ones(2**n, complex) / np.sqrt(2**n)
ground = diag == diag.min()                         # optimal bitstrings

def anneal(T, steps=400):
    psi, dt = psi0.copy(), T / steps
    for k in range(steps):
        s = (k + 0.5) / steps
        psi = expm(-1j * ((1 - s) * H_B + s * H_C) * dt) @ psi
    return psi

for T in [1, 2, 5, 10, 20, 50]:
    p_success = (np.abs(anneal(T))**2)[ground].sum()
    print(f"T = {T:3d}: success probability = {p_success:.3f}")

# Gap within the +1 sector of prod X
Px = reduce(np.kron, [X] * n)
w, v = np.linalg.eigh(Px)
V = v[:, w > 0]
def gap(s):
    e = np.linalg.eigvalsh(V.T @ ((1 - s) * H_B + s * H_C) @ V)
    return e[1] - e[0]
ss = np.linspace(0, 1, 201)
print("minimum gap in the symmetric sector:", min(gap(s) for s in ss))
```

Steps for the learner: 1. Plot success probability vs T and find the smallest T with ≥ 0.9. 2. Plot gap(s) and mark where it is smallest. Does the T you found scale roughly like 1/g_min²? 3. Increase `steps` to 800 and check that results barely change (Trotter convergence). 4. Extension: change the graph to a 6-cycle and see how the required T grows.

**Checkpoint quiz** 1. Which quantity controls the required annealing time? → *The minimum spectral gap (and the size of dH/ds).* 2. Why use the symmetric-sector gap in the 4-cycle example? → *The evolution preserves the global-flip symmetry, so transitions to other sectors are forbidden.* 3. How does QAOA relate to annealing? → *QAOA is a Trotterized, angle-optimized version of the annealing evolution.* 4. Is quantum annealing hardware a universal gate-model computer? → *No; it implements a restricted analog protocol.*

**AI tutor hooks** - "What happens if the gap closes exponentially?" - "Can a gate-model device run annealing?" (yes, via Trotterization; cost grows with T and precision) - Hint tiers: (1) *Where is the instantaneous gap smallest?* (2) *Relate T to 1/g².* (3) *Worked example.*

**Recap:** H(s) interpolation, adiabatic theorem, gap controls runtime, QAOA ≈ discretized annealing with free angles. Reading: Albash & Lidar, *Adiabatic quantum computation* (Rev. Mod. Phys., 2018).

---

### Lesson 11.5: Benchmarking against classical

```yaml
id: m11-l5-benchmarking
module: M11
level: advanced
duration_min: 55
prerequisites: [m11-l2-qaoa]
concept_tags: [approximation-ratio, baselines, goemans-williamson, honest-claims]
widgets: [BenchmarkTableBuilder]
backends: [pennylane]
```

**Objectives** - Compute approximation ratios against brute force, greedy, and randomized baselines. - State what the Goemans–Williamson guarantee is and why it is the standard bar for MaxCut. - Write a benchmark claim that is accurate, reproducible, and honest.

**Theory**

A quantum optimization result is only meaningful relative to a classical baseline of equal effort. For MaxCut the standard ladder is:

| Baseline | Guarantee / behavior | Cost |
| --- | --- | --- |
| Random assignment | Expected cut = | E |
| Greedy / 1-flip local search | Ratio ≥ 0.5 guaranteed; usually much better in practice | Polynomial |
| Goemans–Williamson (SDP + rounding) | Ratio ≥ 0.878 in expectation (and optimal under the Unique Games Conjecture) | Polynomial |
| Exact (brute force / branch and bound) | Ratio = 1 | Exponential worst case |

**Approximation ratio** r = (value found)/(optimal value). Always report which quantity you mean: expectation ⟨cut⟩, best sampled cut, or median sampled cut. They differ.

**Honest-claims checklist** - Same instances for all methods; report instance family and size. - Compare at equal *wall-clock or resource budgets*, not equal iterations. - Report variance across seeds and instances, not only the best run. - Include the cost of the classical optimization loop and total shots. - Do not extrapolate from n ≤ 6 to "advantage." - State the noise model (or none).

> **Key idea:** At the scales a simulator can handle, classical algorithms will usually win. Benchmarks at small n test *correctness and trends* (does ratio improve with p?), not advantage.
> 
> **Common mistake:** Using the best of many QAOA samples against a classical baseline that ran once. Give each method the same sampling or restart budget.

**Interactive demo: Benchmark table builder.** Learner selects instance family (random G(n, 0.5), 3-regular), n, and methods; the tool fills a table with mean ± std of ratios and draws a box plot.

**Guided lab: build a benchmark table** (uses `run_qaoa` from Lesson 11.2)

```python
import itertools
import numpy as onp
import pandas as pd

def random_graph(n, p, rng):
    return [(i, j) for i in range(n) for j in range(i + 1, n) if rng.random() < p]

def cut_val(x, edges):
    return sum(x[i] != x[j] for i, j in edges)

def brute_force(n, edges):
    return max(cut_val(b, edges) for b in itertools.product([0, 1], repeat=n))

def local_search(n, edges, rng):
    adj = [[] for _ in range(n)]
    for i, j in edges:
        adj[i].append(j); adj[j].append(i)
    x = list(rng.integers(0, 2, n))
    improved = True
    while improved:
        improved = False
        for v in range(n):
            gain = sum(1 if x[v] == x[u] else -1 for u in adj[v])   # flip v: same→cut, diff→uncut
            if gain > 0:
                x[v] ^= 1
                improved = True
    return cut_val(x, edges)

rng = onp.random.default_rng(0)
rows = []
for trial in range(8):
    n = 6
    edges = random_graph(n, 0.6, rng)
    if not edges:
        continue
    opt = brute_force(n, edges)
    _, q1, _ = run_qaoa(n, edges, p=1, steps=100, seed=trial)
    _, q2, _ = run_qaoa(n, edges, p=2, steps=100, seed=trial)
    rows.append({
        "edges": len(edges),
        "random": len(edges) / 2 / opt,
        "local_search": local_search(n, edges, rng) / opt,
        "QAOA p=1 (expected)": q1 / opt,
        "QAOA p=2 (expected)": q2 / opt,
    })
df = pd.DataFrame(rows)
print(df.describe().loc[["mean", "std", "min"]].round(3))
```

Steps for the learner: 1. Run the table and compare means. Which method wins? Explain why at n = 6. 2. Give local search 20 random restarts and take the best. Does it beat QAOA's expected value? Is that comparison fair, and what would a fair one be? 3. Optional: add Goemans–Williamson with an SDP solver (e.g., `cvxpy`) and report its ratio. 4. Write a three-sentence claim for your results following the checklist.

**Checkpoint quiz** 1. What is the expected approximation ratio guarantee of random assignment on MaxCut? → *At least 0.5 (expected cut = |E|/2).* 2. What is the Goemans–Williamson guarantee? → *≥ 0.878 of the optimum in expectation.* 3. Why is "best of 1000 QAOA samples vs one greedy run" misleading? → *Unequal budgets; give greedy the same number of restarts.* 4. Should a small-n simulation be presented as quantum advantage? → *No; it only demonstrates trends and correctness.*

**AI tutor hooks** - "Is my QAOA ratio good?" - "What would a fair quantum-vs-classical comparison look like for 100 nodes?" - Hint tiers: (1) *What is the classical budget?* (2) *Match restarts to shots.* (3) *Model benchmark write-up.*

**Recap:** Baselines ladder (random, greedy, GW, exact); report expectation vs best-sampled clearly; honest claims checklist. Reading: Goemans & Williamson (1995); Crooks, *Performance of QAOA on MaxCut* (2018); Guerreschi & Matsuura, *QAOA for MaxCut requires hundreds of qubits for quantum speed-up* (2019).

---

### Lesson 11.6: Extensions

```yaml
id: m11-l6-extensions
module: M11
level: advanced
duration_min: 55
prerequisites: [m11-l5-benchmarking, m7-l3-grover-geometry]
concept_tags: [constraints, penalty, warm-start, durr-hoyer, minimum-finding]
widgets: [VariantComparison]
backends: [pennylane, numpy]
```

**Objectives** - Encode a constrained problem with a penalty term and verify the penalty is large enough. - Describe warm-start QAOA and constraint-preserving mixers. - Run a query-count simulation of the Dürr–Høyer minimum-finding algorithm.

**Theory**

**Constraints via penalties.** Most real problems have constraints. The simplest approach adds a penalty λ·(violation)² to the cost. Example, **graph bisection** (maximize cut subject to equal-sized halves, i.e., Σ zᵢ = 0):

H = Σ\_{(i,j)∈E} ZᵢZⱼ + λ (Σᵢ Zᵢ)²

and (ΣZ)² = n + 2Σ\_{i\<j} ZᵢZⱼ, so the penalty is an all-to-all ZZ coupling. λ must be large enough that no unbalanced assignment beats the best balanced one, but if λ is too large it dominates the spectrum and flattens the landscape for the actual objective.

**Constraint-preserving mixers.** Instead of penalizing, restrict the search to the feasible subspace. For a Hamming-weight constraint use an **XY mixer** (partial-SWAP interactions), which conserves Σ Zᵢ. The initial state must be feasible (e.g., a Dicke state). This is the "Quantum Alternating Operator Ansatz" (Hadfield et al., 2019).

**Warm starts** (Egger et al., 2021). Solve a classical relaxation (e.g., the GW SDP or a continuous relaxation) to get values cᵢ ∈ \[0, 1\]. Start from the product state with RY(θᵢ) where θᵢ = 2·arcsin(√cᵢ) (clipped away from 0 and 1), and replace the standard mixer with one whose ground state is that initial state: RY(−θᵢ)·RZ(−2β)·RY(θᵢ) on each qubit. At small depth this starts from the classical relaxation's quality and improves on it, though the guarantee depends on the rounding. Check sign conventions against the paper when implementing.

**Dürr–Høyer minimum finding.** Given N values f(x), find argmin f using Grover search repeatedly: 1. Pick a random threshold index y. 2. Use Grover/exponential search (BBHT, which handles unknown numbers of solutions) to find any x with f(x) \< f(y). 3. If found, set y = x and repeat; stop after a query budget.

The expected number of oracle queries to find the minimum with high probability is O(√N), with a constant of about 22.5 in the original analysis. This is the quadratic Grover speedup applied to optimization. It is also not a speedup for *structured* problems where classical algorithms exploit structure.

> **Key idea:** Penalty terms are cheap but can wreck the landscape; constraint-preserving mixers and warm starts put structure into the *circuit* instead of the cost.
> 
> **Common mistake:** Picking λ by guessing. Verify with brute force on small instances that the ground state is feasible.

**Interactive demo: Variant comparison.** Side-by-side runs on one bisection instance: standard QAOA with penalty, XY-mixer QAOA from a Dicke state, warm-start QAOA. Metrics: feasible fraction, approximation ratio, circuit depth.

**Guided lab (1): penalty check for graph bisection**

```python
import itertools
import numpy as np

n = 6
edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 0), (0, 3)]

def energy(bits, lam):
    z = np.array([1 - 2 * b for b in bits])
    return sum(z[i] * z[j] for i, j in edges) + lam * z.sum() ** 2

def ground_state(lam):
    best = min(itertools.product([0, 1], repeat=n), key=lambda b: energy(b, lam))
    return best, sum(best)

for lam in [0.0, 0.2, 0.5, 1.0, 2.0]:
    b, ones = ground_state(lam)
    balanced = (ones == n // 2)
    print(f"lambda = {lam:3.1f}: ground state {b}, ones = {ones}, balanced = {balanced}")
```

Find the smallest λ in your grid for which the ground state is balanced, then explain why it need not be the global MaxCut optimum.

**Guided lab (2): Dürr–Høyer query counts (simulated)**

```python
import numpy as np

def bbht_queries(N, M, rng, lam=1.2):
    """Queries used to find ONE of M marked items among N (unknown M)."""
    theta = np.arcsin(np.sqrt(M / N)); k = 1.0; q = 0
    while True:
        m = int(rng.integers(0, int(np.ceil(k))))       # random number of Grover iterations
        q += m + 1                                      # m iterations + 1 verification
        if rng.random() < np.sin((2 * m + 1) * theta) ** 2:
            return q
        k = min(lam * k, np.sqrt(N))

def durr_hoyer(N, rng):
    rank = int(rng.integers(0, N))                      # rank of current threshold (0 = minimum)
    total = 0
    while rank > 0:
        total += bbht_queries(N, rank, rng)             # `rank` items are strictly better
        rank = int(rng.integers(0, rank))               # jump to a random better item
    return total

rng = np.random.default_rng(0)
for exp in [8, 10, 12, 14, 16]:
    N = 2 ** exp
    avg = np.mean([durr_hoyer(N, rng) for _ in range(200)])
    print(f"N = 2^{exp}: mean queries = {avg:7.1f}, queries/sqrt(N) = {avg / np.sqrt(N):.2f}")
```

Confirm that queries/√N stays roughly constant, and compare with the classical Θ(N) scan. (The simulation counts queries until the threshold reaches the true minimum; the real algorithm cannot tell and runs a fixed budget.)

**Checkpoint quiz** 1. What does the penalty (ΣZᵢ)² enforce? → *Equal numbers of +1 and −1 spins (balanced partition).* 2. What is the downside of a very large λ? → *It dominates the spectrum and flattens the landscape of the true objective.* 3. What does an XY mixer conserve? → *Hamming weight (ΣZᵢ).* 4. What query complexity does Dürr–Høyer achieve for N items? → *O(√N).*

**AI tutor hooks** - "How do I encode 'exactly k of n' constraints?" - "Does warm-starting guarantee beating the classical relaxation?" (no; depends on rounding and depth) - Hint tiers: (1) *Expand (ΣZ)².* (2) *Compare feasible vs infeasible energies.* (3) *Worked example.*

**Recap:** Penalties vs constraint-preserving mixers; warm starts; Dürr–Høyer = Grover for minimization. Reading: Hadfield et al. (2019); Egger, Mareček & Woerner, *Warm-starting quantum optimization* (2021); Dürr & Høyer, *A quantum algorithm for finding the minimum* (1996).

---

### M11 module assessment

**Module test (15–20 questions, ≥ 75%):** MaxCut → Hamiltonian, QUBO → Ising conversion, QAOA gate counts and parameters, landscape symmetries, adiabatic condition, benchmarking ladder, penalty/mixer design.

**Auto-graded challenge (`c-m11-qaoa-maxcut`):** For three hidden graphs of 4–6 nodes, the learner's `solve_maxcut(edges, n)` must return a bitstring and expected cut. Grading: approximation ratio of expected cut ≥ 0.80 for p ≥ 2 on all graphs (brute force as reference), the solution uses at most 2p parameters, and the submission includes a benchmark table against local search following the honest-claims checklist.

---

