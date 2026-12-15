[M10](#m10)[M11](#m11)[M12](#m12)[M13](#m13)[M14](#m14)[M15](#m15)

# Quantum Computing and Algorithms: Level 3 Detailed Lessons (M10–M15)

Detailed lesson content for the six Advanced modules of the curriculum: 36 lessons, about 48 hours. Every lesson follows the curriculum's lesson template (objectives, theory with Key idea / Common mistake callouts, interactive demo, guided lab, checkpoint quiz, AI tutor hooks, recap) and carries content-schema front matter.

## Contents

| Module | Title | Hours | Lessons |
| --- | --- | --- | --- |
| M10 | Variational and hybrid algorithms | \~9 | 10.1 hybrid loop · 10.2 observables · 10.3 ansatz design · 10.4 optimizers and gradients · 10.5 VQE · 10.6 training pitfalls |
| M11 | Quantum optimization | \~8 | 11.1 problems as Hamiltonians · 11.2 QAOA · 11.3 parameter landscapes · 11.4 quantum annealing · 11.5 benchmarking against classical · 11.6 extensions |
| M12 | Quantum machine learning | \~8 | 12.1 data encoding · 12.2 quantum kernels · 12.3 variational classifiers · 12.4 hybrid training · 12.5 generalization and trainability · 12.6 reality check |
| M13 | Advanced algorithms | \~8 | 13.1 Hamiltonian simulation · 13.2 quantum walks · 13.3 amplitude estimation · 13.4 HHL · 13.5 block-encoding, QSP, QSVT · 13.6 choosing an algorithm |
| M14 | Noise, mitigation, and error correction | \~9 | 14.1 noise sources · 14.2 density matrices and channels · 14.3 noisy simulation · 14.4 error mitigation · 14.5 error-correcting codes · 14.6 stabilizers and surface code |
| M15 | Compilation, hardware, and scaling | \~6 | 15.1 transpilation · 15.2 circuit optimization · 15.3 hardware access · 15.4 benchmarking · 15.5 classical simulation limits · 15.6 resource estimation |

**Notes for authors and learners** - Code targets recent PennyLane, Qiskit (with Aer), Cirq, scikit-learn, PyTorch, Stim, and PyMatching. SDK APIs change between releases, so pin versions and re-run every lab before publishing. - Numerical values quoted from the literature (thresholds, resource estimates, hardware error rates) are approximate; verify against the cited sources before use. - Each lab ends with a comparison to an exact or classical reference. This is deliberate: it is how the curriculum teaches honest claims.

---

## M10. Variational and hybrid algorithms

**Duration:** \~9 h · **Needs:** M3, M4 · **Outcome:** Build, train, and debug parameterized circuits. **Module challenge:** VQE for the 2-qubit H₂ Hamiltonian within chemical accuracy (1.6 mHa) of exact diagonalization, comparing two ansätze and two optimizers. **Conventions used in this module:** PennyLane is the primary SDK (clean autodiff); Qiskit is used where its primitives are the better teaching tool. Every lab runs on a CPU simulator.

---

### Lesson 10.1: NISQ and the hybrid loop

```yaml
id: m10-l1-hybrid-loop
module: M10
level: advanced
duration_min: 45
prerequisites: [m4-l4-pennylane]
concept_tags: [nisq, hybrid-loop, cost-function, variational-principle]
widgets: [LiveOptimizationLoop]
backends: [pennylane, aer]
```

**Objectives** - Describe the three parts of a hybrid quantum–classical loop: parameterized circuit, cost function, classical optimizer. - Explain why the variational principle makes minimizing ⟨H⟩ a valid strategy for ground-state problems. - Run a one-parameter loop and read its convergence curve.

**Theory**

*NISQ (Noisy Intermediate-Scale Quantum)* devices have tens to a few hundred qubits, no error correction, and circuits limited to modest depth before noise dominates. Variational algorithms are designed for this regime: keep the quantum circuit **shallow**, and push the heavy lifting (optimization) onto a classical computer.

The loop:

1. **Prepare** a state |ψ(θ)⟩ = U(θ)|0…0⟩ with a parameterized circuit U(θ).
2. **Measure** a cost C(θ) = ⟨ψ(θ)|H|ψ(θ)⟩ (or a function of several expectation values).
3. **Update** θ with a classical optimizer using the measured cost (and sometimes gradients).
4. **Repeat** until the cost stops improving.

> **Key idea: the variational principle.** For any normalized state |ψ⟩ and Hamiltonian H with ground energy E₀, ⟨ψ|H|ψ⟩ ≥ E₀. So every cost value you measure is an *upper bound* on E₀, and lowering it can only move you toward the truth. The quality of the answer is limited by the *ansatz* (can it reach the ground state?) and the *optimizer* (can it find it?).

The quantum computer is used only for what is hard classically: evaluating C(θ) on states that may be expensive to represent. The optimizer is a standard classical routine.

> **Common mistake:** Treating a low cost as proof of a good solution. A low cost reached with a poorly expressive ansatz, or a cost estimated with too few shots, can be misleading. Always compare to an exact or classical reference when one is available.

**Interactive demo: Live optimization loop.** A single qubit with one RY(θ) gate and observable Z. Learners drag θ by hand, see C(θ) = cos θ on a plot, then press "Optimize" and watch gradient descent walk down the curve, with a side panel showing each circuit evaluation and shot count.

**Guided lab: your first hybrid loop (PennyLane)**

```python
import pennylane as qml
from pennylane import numpy as np

dev = qml.device("default.qubit", wires=1)

@qml.qnode(dev)
def cost(theta):
    qml.RY(theta[0], wires=0)
    return qml.expval(qml.PauliZ(0))      # = cos(theta)

opt = qml.GradientDescentOptimizer(stepsize=0.4)
theta = np.array([0.1], requires_grad=True)
history = []
for step in range(30):
    theta, c = opt.step_and_cost(cost, theta)
    history.append(c)

print("theta* =", theta[0], " (expected ≈ π =", np.pi, ")")
print("final cost =", history[-1], " (expected ≈ -1)")
```

Steps for the learner: 1. Run the code and plot `history`. Confirm monotone decrease. 2. Change the starting point to θ = 0.0 and explain what happens (hint: the gradient is zero at a maximum). 3. Switch to a shot-based device with `qml.device("default.qubit", wires=1, shots=100)` and observe the noisy trajectory. Use `diff_method="parameter-shift"` in the QNode. 4. Report how many circuit evaluations the run consumed.

**Checkpoint quiz** 1. In a hybrid loop, which component runs on the quantum processor? → *Preparing U(θ)|0⟩ and measuring observables.* 2. Why is ⟨ψ(θ)|H|ψ(θ)⟩ always ≥ E₀? → *Variational principle: E₀ is the minimum eigenvalue, so no state can have lower energy.* 3. A learner starts gradient descent exactly at θ = 0 with cost ⟨Z⟩ = cos θ. What happens? → *The gradient is 0 (a stationary point, here the maximum), so it never moves.* 4. Name one reason variational algorithms suit NISQ hardware. → *Shallow circuits limit accumulated noise; the optimizer runs classically.*

**AI tutor hooks** - "Why can't I just measure H once and read off the ground energy?" - "What does the optimizer actually see: the state, or just numbers?" - Hint tiers: (1) *Think about what a stationary point is.* (2) *Compute dC/dθ at 0.* (3) *Full solution: start from a nonzero angle.*

**Recap:** Hybrid loop = circuit + cost + optimizer. Variational principle guarantees upper bounds. Further reading: Cerezo et al., *Variational quantum algorithms* (2021), §1–2.

---

### Lesson 10.2: Observables and expectation values

```yaml
id: m10-l2-observables
module: M10
level: advanced
duration_min: 50
prerequisites: [m10-l1-hybrid-loop]
concept_tags: [pauli-strings, hamiltonian, measurement-grouping, shot-noise]
widgets: [PauliDecompositionTool]
backends: [aer, pennylane]
```

**Objectives** - Decompose a Hermitian matrix into a weighted sum of Pauli strings. - Group commuting Pauli terms to reduce the number of measurement settings. - Quantify how shot noise scales with the number of shots.

**Theory**

Hardware measures in the computational (Z) basis. To get ⟨H⟩ for a general Hamiltonian, we write H as a **Pauli sum**:

H = Σₖ cₖ Pₖ, where each Pₖ ∈ {I, X, Y, Z}^⊗n.

Any n-qubit Hermitian matrix has such a decomposition with real coefficients, with cₖ = Tr(Pₖ H) / 2ⁿ. Then ⟨H⟩ = Σₖ cₖ⟨Pₖ⟩ and each ⟨Pₖ⟩ is estimated separately.

**Measuring a Pauli string.** To measure X, rotate with H before a Z-measurement. For Y, apply S† then H. For a string like X⊗Z⊗Y, rotate each qubit as needed, measure all in Z, and multiply the ±1 outcomes of the qubits where the string is not I.

**Grouping.** Two Pauli strings can be measured simultaneously if they commute. *Qubit-wise commuting* (QWC) groups are the cheapest: on every qubit the two Paulis are equal or one is I. Fewer groups means fewer distinct circuits and fewer total shots.

**Shot noise.** A ±1-valued observable with true mean μ, estimated from N shots, has standard error √((1 − μ²)/N). Error shrinks as 1/√N. To halve the error you need four times the shots. Total variance for H adds up as Σ cₖ² Var(Pₖ)/Nₖ (for uncorrelated terms), so large coefficients deserve more shots.

> **Key idea:** The cost of a variational algorithm is dominated by *how many shots × how many circuit evaluations*. Grouping and good shot allocation are not optimizations to add later; they decide feasibility.
> 
> **Common mistake:** Forgetting that qubit ordering differs between Qiskit (little-endian: rightmost character = qubit 0) and PennyLane. "XZ" in Qiskit's SparsePauliOp means X on qubit 1 and Z on qubit 0.

**Interactive demo: Pauli decomposition tool.** Learner types a 2×2 or 4×4 Hermitian matrix. The tool shows the coefficient bar chart, the QWC grouping as colored chips, and the measurement circuit for each group.

**Guided lab: decomposition, grouping, and shot noise (Qiskit)**

```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector

# 1. Decompose a Hamiltonian: H = Z + 0.5 X
H_mat = np.array([[1, 0.5], [0.5, -1]])
H = SparsePauliOp.from_operator(H_mat)
print(H)                       # coefficients of I/X/Y/Z

# 2. Exact expectation on a trial state
theta = 1.2
qc = QuantumCircuit(1); qc.ry(theta, 0)
exact = Statevector(qc).expectation_value(H).real
print("exact <H> =", exact)

# 3. Grouping for a 2-qubit example
H2 = SparsePauliOp.from_list([("ZZ", 1.0), ("ZI", 0.5), ("IZ", 0.5), ("XX", 0.3), ("YY", 0.3)])
print([g.paulis.to_labels() for g in H2.group_commuting(qubit_wise=True)])

# 4. Shot noise by hand: <Z> = cos(theta), <X> = sin(theta) on Ry(theta)|0>
rng = np.random.default_rng(0)
def estimate(mean, shots):
    p_plus = (1 + mean) / 2
    return np.mean(rng.choice([1, -1], size=shots, p=[p_plus, 1 - p_plus]))

for shots in [10, 100, 1000, 10000]:
    errs = []
    for _ in range(200):
        est = estimate(np.cos(theta), shots) + 0.5 * estimate(np.sin(theta), shots)
        errs.append(est - exact)
    print(shots, "shots → std error ≈", np.std(errs))
```

Steps for the learner: 1. Verify the coefficients of Z and X are 1 and 0.5. 2. Count the groups for H2 and justify why XX and YY land in different groups. 3. Plot std error vs shots on log–log axes and confirm slope ≈ −½.

**Checkpoint quiz** 1. How is ⟨Y⟩ measured on hardware that only measures Z? → *Apply S† then H before measuring.* 2. To cut standard error by 5× you need how many more shots? → *25×.* 3. Do Z⊗I and I⊗Z qubit-wise commute? Does X⊗I commute qubit-wise with Z⊗I? → *Yes; no (X and Z differ on qubit 0 and neither is I).* 4. Why can large-coefficient terms dominate the variance? → *Variance contribution scales as c².*

**AI tutor hooks** - "Show me the measurement circuit for XYZ." - "Is it better to spend equal shots on every term?" (leads to coefficient-weighted allocation) - Hint tiers: (1) *Which basis change turns X into Z?* (2) *Apply it per qubit.* (3) *Solution with circuit.*

**Recap cheat sheet:** H = Σ cₖPₖ · rotate to Z-basis · group commuting terms · error ∝ 1/√N.

---

### Lesson 10.3: Ansatz design

```yaml
id: m10-l3-ansatz
module: M10
level: advanced
duration_min: 50
prerequisites: [m10-l2-observables]
concept_tags: [ansatz, hardware-efficient, expressibility, trainability]
widgets: [AnsatzGallery]
backends: [pennylane, aer]
```

**Objectives** - Distinguish hardware-efficient, problem-inspired, and UCC-style ansätze. - Count parameters and estimate depth for a given ansatz and qubit count. - Explain the expressibility vs trainability tradeoff.

**Theory**

The **ansatz** is the family of circuits U(θ) you allow. It fixes which states the optimizer can reach.

| Family | Idea | Pros | Cons |
| --- | --- | --- | --- |
| Hardware-efficient | Layers of single-qubit rotations + native entanglers | Shallow, runs on any device | Ignores problem structure; prone to barren plateaus when deep |
| Problem-inspired | Built from the problem Hamiltonian (e.g., QAOA, see M11) | Structure helps training | Can be deeper, problem-specific |
| Chemistry-inspired (UCC) | exp(T − T†) with excitation operators T | Preserves particle number, physically motivated | Deep; many two-qubit gates |

**Parameter and depth counting.** A hardware-efficient layer on n qubits with 3 rotation angles per qubit has 3n parameters and one entangling ring or chain. L layers: 3nL parameters, depth ≈ L(1 + entangler depth).

**Expressibility** measures how uniformly an ansatz covers state space (Sim et al., 2019; made hands-on in Lesson 12.5). **Trainability** is how informative the gradients are. These pull against each other: highly expressive circuits approach random (Haar) circuits, whose gradients vanish exponentially with qubit count (Lesson 10.6).

> **Key idea:** Choose the *smallest* ansatz that can represent the answer. Extra expressibility is not free: it costs depth (noise) and gradient signal.
> 
> **Common mistake:** Assuming more layers always means a better energy. Past a point you gain noise and optimization difficulty, not accuracy.

**Interactive demo: Ansatz gallery.** Cards for RY-linear, RY-RZ-ring, StronglyEntangling, and a UCC-style double excitation. Sliders for qubits and layers update a live parameter count, two-qubit gate count, and depth, with the circuit drawn below.

**Guided lab: build and compare ansätze (PennyLane)**

```python
import pennylane as qml
from pennylane import numpy as np

n, L = 4, 3
dev = qml.device("default.qubit", wires=n)

def hea_ry_linear(params, wires):
    """params shape (L, n): RY on each qubit, then a CNOT chain."""
    for layer in params:
        for w, a in zip(wires, layer):
            qml.RY(a, wires=w)
        for w in range(len(wires) - 1):
            qml.CNOT(wires=[wires[w], wires[w + 1]])

@qml.qnode(dev)
def circ_hea(params):
    hea_ry_linear(params, range(n))
    return qml.expval(qml.PauliZ(0) @ qml.PauliZ(n - 1))

@qml.qnode(dev)
def circ_sel(weights):
    qml.StronglyEntanglingLayers(weights, wires=range(n))
    return qml.expval(qml.PauliZ(0) @ qml.PauliZ(n - 1))

p1 = np.random.uniform(0, 2*np.pi, (L, n))
p2 = np.random.uniform(0, 2*np.pi, qml.StronglyEntanglingLayers.shape(L, n))
print("HEA RY-linear parameters:", p1.size)
print("StronglyEntangling parameters:", p2.size)
print(qml.draw(circ_hea)(p1))
```

Steps for the learner: 1. Compute the number of CNOTs in each ansatz by hand, then check with `qml.draw`. 2. Add a `reps` argument and tabulate parameters and CNOTs for L = 1…5. 3. Write one sentence on which ansatz you would try first on a device with linear connectivity, and why.

**Checkpoint quiz** 1. How many parameters does `StronglyEntanglingLayers` use for n qubits and L layers? → *3·n·L.* 2. Which ansatz family preserves particle number by construction? → *UCC-style / chemistry-inspired (and number-conserving hardware-efficient variants).* 3. Why can a deeper ansatz make optimization harder? → *More expressive circuits approach Haar-random ones and gradients can vanish; noise grows with depth.* 4. What does "expressibility" measure? → *How uniformly the ansatz covers the space of states.*

**AI tutor hooks** - "My ansatz has 200 parameters but my energy isn't improving. What should I check?" - "How do I make an ansatz respect symmetry?" - Hint tiers: (1) *Compare expressibility with the size of the state space you need.* (2) *Try halving the depth.* (3) *Worked comparison.*

**Recap:** Ansatz = reachable states. Match it to the problem and the hardware. Reading: Kandala et al., *Hardware-efficient VQE* (Nature, 2017); Sim et al., *Expressibility and entangling capability* (2019).

---

### Lesson 10.4: Optimizers and gradients

```yaml
id: m10-l4-optimizers
module: M10
level: advanced
duration_min: 55
prerequisites: [m10-l3-ansatz]
concept_tags: [parameter-shift, spsa, cobyla, adam, autodiff]
widgets: [OptimizerRacePlot]
backends: [pennylane]
```

**Objectives** - Compute exact gradients of circuit parameters with the parameter-shift rule and verify them numerically. - Compare gradient-free (COBYLA), stochastic (SPSA), and gradient-based (Adam) optimizers on cost per iteration and convergence. - Choose an optimizer for a given shot budget.

**Theory**

**Parameter-shift rule.** If a gate has the form exp(−iθP/2) with P² = I (all Pauli rotations), then

∂C/∂θ = ½ \[ C(θ + π/2) − C(θ − π/2) \].

This is an *exact* gradient (not a finite-difference approximation), obtained from two extra circuit evaluations per parameter. It works on hardware, where backpropagation through the quantum state is impossible. On simulators, **autodiff** (backprop, adjoint) is faster.

**Cost of gradients:** 2 evaluations per parameter, so 2P per gradient for P parameters.

| Optimizer | Type | Evaluations per step | Notes |
| --- | --- | --- | --- |
| COBYLA | Gradient-free, trust region | \~1 | Good for few parameters; sensitive to shot noise |
| SPSA | Stochastic gradient estimate | 2 (independent of P) | Designed for noisy objectives; many iterations |
| Adam / GD | Gradient-based | 2P (parameter-shift) | Smooth convergence; expensive in P |

> **Key idea:** Optimizer choice is a *budget* decision: evaluations are expensive on hardware, so SPSA's constant 2 evaluations per step is attractive when P is large and shots are noisy.
> 
> **Common mistake:** Judging optimizers by iteration count instead of **total circuit evaluations** (and total shots).

**Interactive demo: Optimizer race.** Pick a landscape (2-parameter bowl, ravine, noisy). COBYLA, SPSA, and Adam race with live lines showing cost vs *circuit evaluations*, not iterations.

**Guided lab: verify the rule, then race**

```python
import numpy as onp
import pennylane as qml
from pennylane import numpy as np
from scipy.optimize import minimize

dev = qml.device("default.qubit", wires=2)

@qml.qnode(dev, diff_method="parameter-shift")
def f(p):
    qml.RY(p[0], wires=0)
    qml.RX(p[1], wires=1)
    qml.CNOT(wires=[0, 1])
    return qml.expval(qml.PauliZ(1))      # analytically cos(p0)*cos(p1)

# 1. Gradient check
p = np.array([0.6, 1.1], requires_grad=True)
ps = qml.grad(f)(p)
analytic = onp.array([-onp.sin(0.6)*onp.cos(1.1), -onp.cos(0.6)*onp.sin(1.1)])
print("parameter-shift:", ps, " analytic:", analytic)

# 2. COBYLA
res = minimize(lambda x: float(f(x)), x0=[0.3, 0.3], method="COBYLA")
print("COBYLA:", res.fun, "evals:", res.nfev)

# 3. SPSA (minimal implementation)
def spsa(fun, x0, iters=150, a=1.0, c=0.1, seed=0):
    rng = onp.random.default_rng(seed)
    x = onp.array(x0, float); hist = []
    for k in range(1, iters + 1):
        ak, ck = a / (k + 10)**0.602, c / k**0.101
        d = rng.choice([-1, 1], size=x.size)
        g = (fun(x + ck*d) - fun(x - ck*d)) / (2*ck) * d
        x = x - ak * g
        hist.append(float(fun(x)))
    return x, hist
x_spsa, h_spsa = spsa(lambda x: float(f(x)), [0.3, 0.3])
print("SPSA final cost:", h_spsa[-1], " evals ≈", 150 * 3)

# 4. Adam
opt = qml.AdamOptimizer(stepsize=0.1)
q = np.array([0.3, 0.3], requires_grad=True)
for _ in range(100):
    q, c = opt.step_and_cost(f, q)
print("Adam final cost:", c, " evals ≈", 100 * 5)
```

Steps for the learner: 1. Confirm the parameter-shift gradient matches the analytic one to \~1e-8. 2. Plot cost vs **evaluations** for the three optimizers. 3. Re-run with `shots=200` on the device. Which optimizer degrades least?

**Checkpoint quiz** 1. State the parameter-shift rule for a Pauli rotation. → *∂C/∂θ = ½\[C(θ+π/2) − C(θ−π/2)\].* 2. How many circuit evaluations does one SPSA step use, regardless of parameter count? → *Two.* 3. Why is a finite-difference gradient poor on shot-based hardware? → *Tiny step sizes amplify shot noise; parameter-shift uses large, noise-robust shifts.* 4. Which is cheaper per step for 100 parameters: Adam with parameter-shift or SPSA? → *SPSA (2 vs 200 evaluations).*

**AI tutor hooks** - "Why π/2 and not a small shift?" - "Does the parameter-shift rule work for any gate?" (only gates whose generator has two distinct eigenvalues; others need generalized shift rules or decomposition) - Hint tiers: (1) *Differentiate cos(a)cos(b) analytically.* (2) *Evaluate at shifted points.* (3) *Solution.*

**Recap:** Exact hardware gradients cost 2P evaluations; SPSA costs 2. Compare optimizers by evaluations. Reading: Cerezo et al. §3; Mari, Bromley & Killoran, *Estimating the gradient and higher-order derivatives on quantum hardware* (2021).

---

### Lesson 10.5: VQE (Variational Quantum Eigensolver)

```yaml
id: m10-l5-vqe
module: M10
level: advanced
duration_min: 60
prerequisites: [m10-l4-optimizers]
concept_tags: [vqe, ground-state, chemical-accuracy, h2]
widgets: [EnergyConvergencePlot]
backends: [pennylane, aer]
```

**Objectives** - Set up VQE for the 2-qubit H₂ Hamiltonian and run it to chemical accuracy. - Compare VQE energy against exact diagonalization and interpret the error. - Explain what "chemical accuracy" means and why it matters.

**Theory**

**VQE** estimates the ground-state energy of H by minimizing E(θ) = ⟨ψ(θ)|H|ψ(θ)⟩ in the hybrid loop. For molecules, H is the electronic Hamiltonian mapped from fermionic operators to qubits (Jordan–Wigner, parity, or Bravyi–Kitaev; the mapping is detailed in elective E1).

For H₂ in the minimal STO-3G basis at bond length 0.735 Å, symmetry reduction (parity mapping with two-qubit reduction) leaves a **2-qubit** Hamiltonian:

H = c₀ I + c₁ Z₀ + c₂ Z₁ + c₃ Z₀Z₁ + c₄ X₀X₁

| Coefficient | Value (Ha) |
| --- | --- |
| c₀ | −1.052373245772859 |
| c₁ | +0.39793742484318045 |
| c₂ | −0.39793742484318045 |
| c₃ | −0.01128010425623538 |
| c₄ | +0.18093119978423156 |

The exact electronic ground energy is ≈ −1.8573 Ha. (Adding the nuclear repulsion constant, ≈ 0.7200 Ha at this geometry, gives the total energy ≈ −1.1373 Ha; the constant is not part of the qubit Hamiltonian.) Learners verify this by diagonalizing the 4×4 matrix rather than trusting a number.

**Chemical accuracy** is 1.6 mHa (≈ 1 kcal/mol), the precision needed for chemical-reaction energetics to be predictive. It is the target for our assessment.

**A tailored ansatz.** The ground state lives in the span of {|01⟩, |10⟩} (one electron pair spread over two orbitals). Start from |10⟩ (wire 0 set to 1) and apply a single *excitation* rotation, which mixes |10⟩ and |01⟩ with one parameter. This is a minimal UCC-style ansatz.

> **Key idea:** A symmetry-aware ansatz with 1 parameter can reach the exact ground state here. A generic ansatz needs more parameters and may not reach chemical accuracy, which is exactly the comparison the assessment asks for.
> 
> **Common mistake:** Comparing the VQE energy to a value that includes nuclear repulsion (or the reverse). Make sure both sides use the same convention.

**Interactive demo: Energy-convergence plot.** Live VQE run with the exact energy as a dashed line and a shaded band of ±1.6 mHa. Learners swap ansatz and optimizer from dropdowns and watch whether the curve enters the band.

**Guided lab: VQE for H₂ (PennyLane)**

```python
import numpy as onp
import pennylane as qml
from pennylane import numpy as np

coeffs = [-1.052373245772859, 0.39793742484318045, -0.39793742484318045,
          -0.01128010425623538, 0.18093119978423156]
obs = [qml.Identity(0), qml.PauliZ(0), qml.PauliZ(1),
       qml.PauliZ(0) @ qml.PauliZ(1), qml.PauliX(0) @ qml.PauliX(1)]
H = qml.dot(coeffs, obs)

# Exact reference
E_exact = onp.linalg.eigvalsh(qml.matrix(H, wire_order=[0, 1]))[0]
print("exact ground energy:", E_exact)

dev = qml.device("default.qubit", wires=2)

# Ansatz A: chemistry-inspired (1 parameter)
@qml.qnode(dev)
def energy_A(theta):
    qml.BasisState(onp.array([1, 0]), wires=[0, 1])
    qml.SingleExcitation(theta, wires=[0, 1])
    return qml.expval(H)

# Ansatz B: generic hardware-efficient (4 parameters)
@qml.qnode(dev)
def energy_B(p):
    qml.RY(p[0], wires=0); qml.RY(p[1], wires=1)
    qml.CNOT(wires=[0, 1])
    qml.RY(p[2], wires=0); qml.RY(p[3], wires=1)
    return qml.expval(H)

def run(energy, n_params, optimizer, steps=200, seed=1):
    onp.random.seed(seed)
    p = np.array(onp.random.uniform(-0.1, 0.1, n_params), requires_grad=True)
    hist = []
    for _ in range(steps):
        p, e = optimizer.step_and_cost(energy, p)
        hist.append(e)
    return hist

for name, energy, n in [("A (chem)", energy_A, 1), ("B (HEA)", energy_B, 4)]:
    for oname, opt in [("GD", qml.GradientDescentOptimizer(0.2)),
                       ("Adam", qml.AdamOptimizer(0.1))]:
        h = run(energy, n, opt)
        err_mha = (h[-1] - E_exact) * 1000
        print(f"{name:9s} {oname:5s} final error = {err_mha:8.4f} mHa",
              "✓ chemical accuracy" if abs(err_mha) < 1.6 else "✗")
```

Steps for the learner: 1. Confirm E_exact ≈ −1.857 Ha. 2. Run all four ansatz × optimizer combinations and record final error in mHa. 3. If Ansatz B stalls, try different seeds and initial ranges. Explain the result: a poorly initialized HEA can land in a local minimum or a different symmetry sector. 4. Plot convergence of the best two runs against the ±1.6 mHa band.

**Checkpoint quiz** 1. What is chemical accuracy in Hartree? → *1.6 mHa (0.0016 Ha).* 2. Why does a one-parameter ansatz suffice for 2-qubit H₂? → *The ground state lies in the {|01⟩,|10⟩} subspace, which one excitation rotation spans.* 3. If VQE returns an energy below the exact ground energy (beyond noise), what should you suspect? → *A bug (wrong Hamiltonian, convention mismatch), since the variational principle forbids it for exact simulation.* 4. Is the nuclear repulsion energy included in the 2-qubit Hamiltonian above? → *No; it's an additive constant.*

**AI tutor hooks** - "How were these five coefficients obtained?" - "My VQE energy is 20 mHa too high. Where do I look first?" - Hint tiers: (1) *Compare against eigvalsh first.* (2) *Check the initial state.* (3) *Walk-through of the subspace argument.*

**Recap:** VQE = ansatz + Pauli-sum cost + classical optimizer. Check against exact diagonalization. Reading: Peruzzo et al., *A variational eigenvalue solver on a photonic quantum processor* (2014); McArdle et al., *Quantum computational chemistry* (2020).

---

### Lesson 10.6: Training pitfalls

```yaml
id: m10-l6-pitfalls
module: M10
level: advanced
duration_min: 50
prerequisites: [m10-l5-vqe]
concept_tags: [barren-plateau, local-minima, initialization, debugging]
widgets: [LandscapeSliceViewer]
backends: [pennylane]
```

**Objectives** - Explain barren plateaus and measure gradient variance vs qubit count. - List mitigation strategies (local costs, shallow circuits, structured initialization). - Apply a systematic debugging checklist to a stalled variational run.

**Theory**

**Barren plateaus** (McClean et al., 2018). For sufficiently random deep circuits, the variance of ∂C/∂θ shrinks exponentially with the number of qubits: Var\[∂C\] ∝ 1/bⁿ for some b > 1. The landscape is almost flat almost everywhere, so you would need exponentially many shots to detect a direction.

Causes and variants: - **Expressibility:** circuits approaching Haar-random. - **Global cost functions:** observables that act on all qubits (e.g., projection onto |0…0⟩) produce plateaus even for shallow circuits; *local* costs (few-qubit observables) give shallow circuits a trainable regime (Cerezo et al., 2021). - **Noise-induced plateaus:** hardware noise can flatten the landscape independently of the ansatz. - **Entanglement-induced:** highly entangled initial states or data.

**Local minima.** Even without plateaus, landscapes are non-convex. Mitigations: multiple random restarts, layerwise training, warm starts from classical solutions, symmetry-aware ansätze.

**Initialization.** Parameters near zero (identity-like circuits), small-angle initialization, or beginning from a classically known state keep the circuit in a trainable region.

**Debugging checklist.** 1. Does the cost at θ = 0 equal the value you can compute by hand? 2. Does the parameter-shift gradient match finite differences (use large shots to remove noise)? 3. Is the observable correct (qubit ordering, constants)? 4. Does a *noiseless*, *exact-expectation* run converge? If yes, the problem is shots or noise. 5. Does the ansatz contain the target state at all? 6. Is the learning rate too large (oscillation) or too small (stall)?

> **Key idea:** Barren plateaus are a statement about *gradient signal vs number of shots*. They are a design problem: choose local costs, shallow ansätze, and good initialization from the start.
> 
> **Common mistake:** Concluding "the optimizer is broken" when the gradient variance is exponentially small. Measure the gradient variance first.

**Interactive demo: Landscape slice viewer.** Learner picks two parameters, and the viewer plots a 2D slice of the cost surface while all other parameters are fixed to random values. A slider raises qubit count and the slice visibly flattens.

**Guided lab: measure gradient variance (PennyLane)**

```python
import pennylane as qml
from pennylane import numpy as np

def grad_variance(n, layers=10, samples=50, global_cost=False):
    dev = qml.device("default.qubit", wires=n)
    obs = qml.Projector([0] * n, wires=range(n)) if global_cost else qml.PauliZ(0)

    @qml.qnode(dev)
    def cost(w):
        qml.StronglyEntanglingLayers(w, wires=range(n))
        return qml.expval(obs)

    shape = qml.StronglyEntanglingLayers.shape(n_layers=layers, n_wires=n)
    grads = []
    for _ in range(samples):
        w = np.random.uniform(0, 2 * np.pi, size=shape, requires_grad=True)
        grads.append(qml.grad(cost)(w)[0, 0, 0])
    return float(np.var(grads))

for n in [2, 4, 6, 8]:
    print(n, "qubits | local cost var:", grad_variance(n),
             "| global cost var:", grad_variance(n, global_cost=True))
```

Steps for the learner: 1. Plot log(variance) vs n for local and global costs. 2. Fit the slope and estimate the base b of the exponential decay. 3. Repeat with `layers=2` for the local cost. Explain why the decay is much weaker for shallow circuits. 4. Write a one-paragraph diagnosis for a hypothetical stalled 12-qubit VQE using the debugging checklist.

**Checkpoint quiz** 1. What quantity decays exponentially in a barren plateau? → *The variance of the cost gradient (with qubit count).* 2. Which cost is more plateau-prone for a shallow circuit: global or local? → *Global.* 3. Name two ways to reduce barren-plateau risk. → *Local cost functions; shallow/structured ansätze; good initialization; layerwise training.* 4. A noiseless exact-expectation run converges but a shot-based run stalls. Likely cause? → *Insufficient shots relative to gradient magnitude (shot noise swamps signal).*

**AI tutor hooks** - "Is my VQE stuck in a local minimum or on a plateau? How can I tell?" - "Why does a global cost hurt a shallow circuit?" - Hint tiers: (1) *Measure gradient variance across random initializations.* (2) *Compare local vs global observables.* (3) *Worked diagnosis.*

**Recap:** Plateaus = flat landscapes from depth, global costs, or noise. Debug systematically: reference value → gradient check → noiseless run. Reading: McClean et al., *Barren plateaus in quantum neural network training landscapes* (2018); Cerezo et al., *Cost function dependent barren plateaus* (2021).

---

### M10 module assessment

**Module test (15–20 questions, ≥ 75%):** covers the hybrid loop, Pauli decomposition and shot scaling, ansatz parameter counting, parameter-shift, VQE conventions, barren-plateau reasoning.

**Auto-graded challenge (`c-m10-vqe-h2`):** Learner submits a function `run_vqe(ansatz, optimizer, seed)` returning final energy. Hidden tests: (a) at least one configuration reaches |E − E_exact| \< 1.6 mHa; (b) the learner submits two distinct ansätze and two optimizers with a results table; (c) the learner's Hamiltonian reproduces the exact ground energy to 1e-8. Hint tiers cost 10 / 25 / 50 XP.

---

## M11. Quantum optimization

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

## M12. Quantum machine learning

**Duration:** \~8 h · **Needs:** M10 · **Outcome:** Build quantum classifiers and kernels, and evaluate them against classical baselines. **Module challenge:** Classify a 2D dataset (moons or circles) with a quantum model and compare against a classical SVM, with cross-validated uncertainty. **Stance of this module:** QML is taught as an experimental, evidence-driven field. Every lab ends by comparing to a classical baseline.

---

### Lesson 12.1: Data encoding

```yaml
id: m12-l1-encoding
module: M12
level: advanced
duration_min: 50
prerequisites: [m10-l3-ansatz]
concept_tags: [angle-encoding, amplitude-encoding, basis-encoding, feature-map]
widgets: [EncodingVisualizer]
backends: [pennylane]
```

**Objectives** - Encode classical data with basis, angle, amplitude, and IQP-style feature maps. - Compare the qubit and gate cost of each encoding. - Explain why the encoding is the model's "feature map" and often decides what is learnable.

**Theory**

Quantum models consume classical data through a map x ↦ |φ(x)⟩ = U(x)|0⟩.

| Encoding | Qubits for d features | Idea | Cost / caveat |
| --- | --- | --- | --- |
| Basis | d bits → d qubits | Bitstring becomes a computational basis state | Trivial circuit, but only for discrete data |
| Angle | d features → d qubits | One rotation per feature, e.g. RY(xᵢ) | Shallow, product state, easy to simulate classically |
| Amplitude | 2ⁿ features → n qubits | Normalized data vector becomes the amplitudes | Exponentially compact, but generic state preparation needs O(2ⁿ) gates |
| IQP-style (e.g. ZZFeatureMap) | d features → d qubits | H, then Z-rotations by xᵢ, then ZZ-rotations by products xᵢxⱼ, repeated | Entangling, conjectured hard to simulate classically at scale; may be hard to *train* |
| Data re-uploading | d features → few qubits | Interleave data encoding and trainable layers | Boosts expressivity of small circuits (Pérez-Salinas et al., 2020) |

> **Key idea:** The encoding *is* the model's inductive bias. Amplitude encoding's qubit count looks like a miracle, but loading the state costs what you saved, unless the data already sits in a quantum memory.
> 
> **Common mistake:** Counting only qubits. A fair cost compares qubits, circuit depth, and the classical preprocessing (normalization, scaling to \[0, π\]).

**Interactive demo: Encoding visualizer.** Learner enters a feature vector and picks an encoding. The tool draws the circuit, shows the resulting Bloch vectors or amplitude bars, and reports qubits, two-qubit gates, and depth.

**Guided lab: compare encodings (PennyLane)**

```python
import numpy as onp
import pennylane as qml

n = 3
dev = qml.device("default.qubit", wires=n)

@qml.qnode(dev)
def angle(x):
    qml.AngleEmbedding(x, wires=range(n), rotation="Y")
    return qml.state()

@qml.qnode(dev)
def amplitude(x):
    qml.AmplitudeEmbedding(x, wires=range(n), normalize=True)
    return qml.state()

@qml.qnode(dev)
def iqp(x):
    qml.IQPEmbedding(x, wires=range(n), n_repeats=2)
    return qml.state()

x3 = onp.array([0.3, 1.1, 2.0])            # 3 features
x8 = onp.arange(1, 9, dtype=float)         # 8 features -> 3 qubits (amplitude only)

print(qml.draw(angle)(x3)); print(qml.draw(iqp)(x3))

# Overlaps between two nearby inputs under each encoding
def overlap(f, a, b):
    return abs(onp.vdot(f(a), f(b))) ** 2

a, b = x3, x3 + 0.1
print("angle  overlap:", overlap(angle, a, b))
print("iqp    overlap:", overlap(iqp, a, b))
print("amp    overlap:", overlap(amplitude, x8, x8 + 0.1))
```

Steps for the learner: 1. Verify the amplitude state's squared amplitudes equal x²/‖x‖². 2. Increase the perturbation from 0.1 to 1.0 and compare how fast each overlap decays. Which encoding is most "sensitive" to input changes? 3. Count two-qubit gates in the IQP circuit from the drawing and extrapolate to 10 qubits with all-to-all ZZ terms.

**Checkpoint quiz** 1. How many qubits does amplitude encoding need for 64 features? → *6.* 2. Why is amplitude encoding not "free"? → *Preparing an arbitrary state generally needs O(2ⁿ) gates.* 3. What is the state produced by angle encoding with RY on each qubit? → *A product state.* 4. What does data re-uploading add? → *Expressivity from repeated encoding layers using few qubits.*

**AI tutor hooks** - "Which encoding should I use for 10 features and 100 samples?" - "Is a product-state encoding still 'quantum'?" - Hint tiers: (1) *Count qubits and gates separately.* (2) *Compare the overlap decay.* (3) *Worked cost table.*

**Recap:** Encoding = feature map; angle is cheap, amplitude is compact but costly to load, IQP is entangling. Reading: Schuld & Petruccione, *Machine Learning with Quantum Computers* (2021), ch. 4; Havlíček et al., *Supervised learning with quantum-enhanced feature spaces* (2019).

---

### Lesson 12.2: Quantum kernels

```yaml
id: m12-l2-kernels
module: M12
level: advanced
duration_min: 60
prerequisites: [m12-l1-encoding]
concept_tags: [quantum-kernel, qsvm, kernel-alignment, gram-matrix]
widgets: [KernelMatrixHeatmap]
backends: [pennylane]
```

**Objectives** - Estimate a fidelity kernel k(x, x′) = |⟨φ(x)|φ(x′)⟩|² with a circuit. - Train an SVM on a precomputed quantum Gram matrix. - Compute kernel-target alignment and explain why kernels can concentrate.

**Theory**

A **kernel method** only needs inner products between feature vectors. A quantum feature map gives a natural kernel:

k(x, x′) = |⟨φ(x)|φ(x′)⟩|² = |⟨0|U(x′)† U(x)|0⟩|²

**Estimation:** run U(x), then U(x′)† (the adjoint), and measure the probability of the all-zeros outcome. Each kernel entry costs shots, so the Gram matrix has O(m²) entries for m training points, and statistical error in each entry matters.

**QSVM:** hand the Gram matrix to a classical SVM (`kernel="precomputed"`). The quantum computer only supplies kernel values; training and prediction are classical.

**Kernel-target alignment:** A(K, y) = ⟨K, yyᵀ⟩\_F / (‖K‖\_F ‖yyᵀ‖\_F) with labels y ∈ {±1}. Higher alignment suggests the kernel suits the labels. It is a cheap diagnostic and can be optimized to tune the feature map.

**Caveats you must know:** - **Exponential concentration:** for expressive feature maps on many qubits, kernel values concentrate near a constant, so resolving differences needs exponentially many shots (Thanasilp et al., 2022). - **Simulability:** a product-state angle encoding gives a kernel that classical computers evaluate trivially. - **Provable advantage** exists only for contrived datasets built from problems like the discrete logarithm (Liu, Arunachalam & Temme, 2021).

> **Key idea:** A quantum kernel is only useful if it is both *hard to compute classically* and *aligned with the data*. These two goals often conflict.
> 
> **Common mistake:** Evaluating a quantum kernel exactly on a simulator and forgetting that hardware gives a shot-noisy matrix that may not be positive semidefinite. Real runs need more shots or PSD correction.

**Interactive demo: Kernel-matrix heatmap.** A Gram matrix sorted by class. Learner switches feature maps and sees the block structure (or lack of it), with the alignment score updating live.

**Guided lab: QSVM on moons (PennyLane + scikit-learn)**

```python
import numpy as onp
import pennylane as qml
from sklearn.datasets import make_moons
from sklearn.svm import SVC
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler

X, y = make_moons(n_samples=100, noise=0.15, random_state=0)
X = MinMaxScaler((0, onp.pi)).fit_transform(X)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)

n = 2
dev = qml.device("default.qubit", wires=n)

@qml.qnode(dev)
def kernel_circuit(x1, x2):
    qml.IQPEmbedding(x1, wires=range(n), n_repeats=2)
    qml.adjoint(qml.IQPEmbedding(x2, wires=range(n), n_repeats=2))
    return qml.probs(wires=range(n))

def k(x1, x2):
    return float(kernel_circuit(x1, x2)[0])

def gram(A, B, symmetric=False):
    K = onp.zeros((len(A), len(B)))
    for i in range(len(A)):
        for j in range(len(B)):
            if symmetric and j < i:
                K[i, j] = K[j, i]
            else:
                K[i, j] = k(A[i], B[j])
    return K

Ktr = gram(Xtr, Xtr, symmetric=True)
Kte = gram(Xte, Xtr)

clf = SVC(kernel="precomputed").fit(Ktr, ytr)
print("QSVM test accuracy:", clf.score(Kte, yte))
print("RBF SVM test accuracy:", SVC(kernel="rbf").fit(Xtr, ytr).score(Xte, yte))

# Kernel-target alignment
ypm = 2 * ytr - 1
Y = onp.outer(ypm, ypm)
align = (Ktr * Y).sum() / (onp.linalg.norm(Ktr) * onp.linalg.norm(Y))
print("alignment:", align)
print("smallest Gram eigenvalue (PSD check):", onp.linalg.eigvalsh(Ktr).min())
```

Steps for the learner: 1. Run and compare accuracies. Is the quantum kernel better, equal, or worse than RBF? Report the answer honestly. 2. Plot `Ktr` sorted by label as a heatmap. 3. Change `n_repeats` to 1 and 3 and record accuracy and alignment. 4. Add Gaussian noise of standard deviation 0.02 to every kernel entry (mimicking shot noise) and re-check the PSD eigenvalue and accuracy.

**Checkpoint quiz** 1. How is a fidelity kernel entry measured? → *Run U(x), then U(x′)†, and estimate the probability of the all-zeros outcome.* 2. What part of a QSVM is classical? → *Training and prediction of the SVM on the Gram matrix.* 3. What is kernel concentration? → *Kernel values cluster near a constant for expressive maps on many qubits, requiring exponentially many shots to distinguish points.* 4. Why might a noisy Gram matrix break an SVM solver? → *It may not be positive semidefinite.*

**AI tutor hooks** - "Why is my quantum kernel accuracy worse than RBF?" - "How would I tune the feature map?" (kernel alignment optimization; bandwidth scaling of inputs) - Hint tiers: (1) *Check input scaling.* (2) *Check alignment.* (3) *Worked sweep.*

**Recap:** Kernel from overlap of feature states; QSVM = quantum Gram + classical SVM; watch concentration, simulability, and shot noise. Reading: Havlíček et al. (2019); Schuld & Killoran, *Quantum machine learning in feature Hilbert spaces* (2019); Thanasilp et al. (2022).

---

### Lesson 12.3: Variational classifiers and QNNs

```yaml
id: m12-l3-variational-classifiers
module: M12
level: advanced
duration_min: 60
prerequisites: [m12-l1-encoding, m10-l4-optimizers]
concept_tags: [variational-classifier, qnn, loss, data-reuploading]
widgets: [DecisionBoundaryPlot]
backends: [pennylane]
```

**Objectives** - Express a variational circuit as a parameterized model f(x; θ) with a loss and training loop. - Train a data re-uploading classifier on a 2D dataset. - Read a decision-boundary plot and diagnose underfitting.

**Theory**

A **variational quantum classifier** (VQC) is a model f(x; θ) = ⟨ψ(x, θ)|O|ψ(x, θ)⟩ with: 1. **Encoding** of x (Lesson 12.1), 2. **Trainable layers** U(θ), 3. **Readout** of an observable O (e.g., Z on qubit 0) giving a value in \[−1, 1\], 4. **Loss** over labelled data, e.g. square loss L = (1/m) Σ (f(xᵢ; θ) − yᵢ)², with y ∈ {−1, +1}.

Prediction is the sign of f. Training uses the hybrid loop of M10: gradients via parameter-shift or autodiff.

**Model class.** A circuit with one encoding layer can only represent a *truncated Fourier series* in x whose frequencies are set by the encoding (Schuld, Sweke & Meyer, 2021). To represent richer functions, repeat the encoding (**data re-uploading**): more repetitions, more accessible frequencies.

**Practical points:** scale features to a sensible range (e.g., \[0, π\]); use batches; watch for local minima and plateaus (Lesson 10.6).

> **Key idea:** A VQC is a Fourier-series model in disguise. Expressivity comes from how many times and how the data enters the circuit, not from the number of trainable gates alone.
> 
> **Common mistake:** Using a single encoding layer and many trainable layers, then wondering why the model can't fit a curved boundary.

**Interactive demo: Decision-boundary plot.** Moons data with the model's decision regions drawn live during training; a slider changes the number of re-uploading layers.

**Guided lab: re-uploading classifier on moons**

```python
import numpy as onp
import pennylane as qml
from pennylane import numpy as np
from sklearn.datasets import make_moons
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split

X, y = make_moons(n_samples=120, noise=0.15, random_state=1)
X = MinMaxScaler((0, onp.pi)).fit_transform(X)
ypm = 2 * y - 1
Xtr, Xte, ytr, yte = train_test_split(X, ypm, test_size=0.3, random_state=1, stratify=ypm)

n, L = 2, 3
dev = qml.device("default.qubit", wires=n)

@qml.qnode(dev)
def model(w, x):
    for l in range(L):
        qml.AngleEmbedding(x, wires=range(n))            # data re-uploading
        for i in range(n):
            qml.Rot(w[l, i, 0], w[l, i, 1], w[l, i, 2], wires=i)
        qml.CNOT(wires=[0, 1])
    return qml.expval(qml.PauliZ(0))

def cost(w, X, y):
    preds = model(w, X)                 # x of shape (batch, n) is broadcast by the device
    return np.mean((preds - y) ** 2)

onp.random.seed(0)
w = np.array(onp.random.uniform(0, 2 * onp.pi, (L, n, 3)), requires_grad=True)
opt = qml.AdamOptimizer(0.05)
Xtr_p, ytr_p = np.array(Xtr, requires_grad=False), np.array(ytr, requires_grad=False)

for step in range(80):
    w = opt.step(lambda w_: cost(w_, Xtr_p, ytr_p), w)
    if step % 20 == 0:
        print(step, float(cost(w, Xtr_p, ytr_p)))

acc = lambda X_, y_: onp.mean(onp.sign(onp.array(model(w, np.array(X_)))) == y_)
print("train acc:", acc(Xtr, ytr), " test acc:", acc(Xte, yte))
```

Steps for the learner: 1. Train with L = 1, 2, 3, 4 and plot test accuracy vs L. Where does it saturate? 2. Plot the decision boundary on a grid of points. 3. Replace the square loss with a hinge-style loss and compare. 4. Report training and test accuracy together. A large gap is overfitting.

**Checkpoint quiz** 1. What does the sign of ⟨Z⟩ represent in the classifier? → *The predicted class.* 2. What does data re-uploading increase? → *The set of Fourier frequencies, so the model can represent more complex functions.* 3. Why scale inputs to \[0, π\]? → *Rotation angles are periodic, so unscaled inputs wrap around and different points collide.* 4. Which two numbers should always be reported together? → *Train and test accuracy.*

**AI tutor hooks** - "My loss decreases but the boundary is a straight line. Why?" - "How do I choose the number of layers?" - Hint tiers: (1) *How many times does x enter the circuit?* (2) *Try more repetitions.* (3) *Fourier-series explanation.*

**Recap:** VQC = encode + train + read out; Fourier-series view; re-upload data for expressivity. Reading: Schuld, Sweke & Meyer, *Effect of data encoding on the expressive power of variational quantum-machine-learning models* (2021); Pérez-Salinas et al. (2020).

---

### Lesson 12.4: Hybrid training

```yaml
id: m12-l4-hybrid-training
module: M12
level: advanced
duration_min: 55
prerequisites: [m12-l3-variational-classifiers]
concept_tags: [pytorch, jax, batching, gradients, torchlayer]
widgets: [TrainingDashboard]
backends: [pennylane]
```

**Objectives** - Embed a quantum circuit as a layer in a PyTorch model and train end to end. - Choose between backpropagation, adjoint, and parameter-shift gradients. - Use minibatches and track metrics on a dashboard.

**Theory**

PennyLane QNodes plug into autodiff frameworks (PyTorch, JAX, TensorFlow). `qml.qnn.TorchLayer` wraps a QNode as a `torch.nn.Module`, so classical layers before and after the circuit train together with the quantum weights.

**Gradient methods**

| Method | Works on | Cost | Notes |
| --- | --- | --- | --- |
| `backprop` | Simulators | Cheap in time, memory grows with circuit | Not available on hardware |
| `adjoint` | Simulators (state-vector) | Memory-light, fast | Exact gradients; limited to certain measurements |
| `parameter-shift` | Simulators and hardware | 2 evaluations per parameter | Hardware-compatible; use when you plan to run on a device |

**Batching.** Hardware and shot-based simulators evaluate circuits one at a time, so batch size multiplies runtime. On simulators, parameter broadcasting evaluates a whole batch in one call.

**Hybrid architectures:** classical encoder → quantum layer → classical head. Keep the quantum layer small: input size = number of qubits.

> **Key idea:** Pick the gradient method for where you'll *run*, not where you *prototype*. A model that trains only through backprop will not train on hardware cheaply.
> 
> **Common mistake:** Dtype mismatch (float32 tensors into a float64 simulator) silently causing errors or degraded gradients. Set the default dtype consistently.

**Interactive demo: Training dashboard.** Loss and accuracy curves per epoch, a gradient-norm panel, and a counter of total circuit executions under each gradient method.

**Guided lab: TorchLayer on moons**

```python
import torch
import numpy as onp
import pennylane as qml
from sklearn.datasets import make_moons
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split

torch.set_default_dtype(torch.float64)
torch.manual_seed(0)

X, y = make_moons(n_samples=200, noise=0.15, random_state=2)
X = MinMaxScaler((0, onp.pi)).fit_transform(X)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=2, stratify=y)
Xtr, Xte = torch.tensor(Xtr), torch.tensor(Xte)
ytr, yte = torch.tensor(ytr, dtype=torch.float64), torch.tensor(yte, dtype=torch.float64)

n = 2
dev = qml.device("default.qubit", wires=n)

@qml.qnode(dev, interface="torch", diff_method="backprop")
def qnode(inputs, weights):
    qml.AngleEmbedding(inputs, wires=range(n))
    qml.StronglyEntanglingLayers(weights, wires=range(n))
    return [qml.expval(qml.PauliZ(i)) for i in range(n)]

qlayer = qml.qnn.TorchLayer(qnode, {"weights": (3, n, 3)})
model = torch.nn.Sequential(torch.nn.Linear(2, 2), qlayer, torch.nn.Linear(2, 1))
opt = torch.optim.Adam(model.parameters(), lr=0.05)
loss_fn = torch.nn.BCEWithLogitsLoss()

for epoch in range(30):
    perm = torch.randperm(len(Xtr))
    for i in range(0, len(Xtr), 35):                 # minibatches of 35
        idx = perm[i:i + 35]
        opt.zero_grad()
        loss = loss_fn(model(Xtr[idx]).squeeze(-1), ytr[idx])
        loss.backward()
        opt.step()
    if epoch % 10 == 0:
        with torch.no_grad():
            acc = ((model(Xte).squeeze(-1) > 0).double() == yte).double().mean()
        print(f"epoch {epoch}: loss {loss.item():.3f}, test acc {acc:.3f}")
```

Steps for the learner: 1. Run and record test accuracy. Remove the classical `Linear(2, 2)` encoder layer and compare. 2. Switch to `diff_method="parameter-shift"` and measure wall-clock time per epoch. Explain the difference. 3. Count the number of circuit executions per optimization step under parameter-shift for 18 quantum weights and batch size 35. 4. Optional: reimplement with JAX and `jax.jit` and compare speed.

**Checkpoint quiz** 1. Which gradient method works on real hardware? → *Parameter-shift (and related shift rules).* 2. Why can adjoint differentiation be memory-light? → *It reuses the state by applying inverse gates instead of storing every intermediate state.* 3. How many circuit executions does one parameter-shift gradient of P parameters need per sample? → *2P.* 4. What should the quantum layer's input size match? → *The number of qubits used for encoding.*

**AI tutor hooks** - "Why is parameter-shift so slow here?" - "How big can the batch be on a real device?" - Hint tiers: (1) *Count executions.* (2) *Compare to backprop.* (3) *Worked count.*

**Recap:** TorchLayer for end-to-end training; choose gradients for the deployment target; batching multiplies hardware cost. Reading: PennyLane documentation on `qml.qnn` and gradient methods.

---

### Lesson 12.5: Generalization and trainability

```yaml
id: m12-l5-generalization
module: M12
level: advanced
duration_min: 55
prerequisites: [m12-l3-variational-classifiers, m10-l6-pitfalls]
concept_tags: [expressibility, barren-plateau, overfitting, effective-dimension]
widgets: [ExpressibilityGauge]
backends: [pennylane]
```

**Objectives** - Measure ansatz expressibility via the fidelity-distribution KL divergence from the Haar distribution. - Explain the tension between expressibility, trainability, and generalization. - Detect overfitting with a train/test gap experiment.

**Theory**

**Expressibility** (Sim et al., 2019): sample many pairs of random parameter vectors, compute the fidelity F = |⟨ψ(θ)|ψ(θ′)⟩|² for each pair, and compare the histogram to the Haar-random distribution P_Haar(F) = (N − 1)(1 − F)^{N−2} with N = 2ⁿ. A small KL divergence means the ansatz covers the state space nearly uniformly (highly expressive).

**Tension.** - High expressibility → can fit anything, including noise → higher overfitting risk, and approaches barren plateaus. - Low expressibility → trainable but may be unable to represent the target function.

**Generalization.** Theory ties generalization error to model complexity and data size. For QML, bounds scale with the number of trainable gates (Caro et al., 2022), suggesting that *fewer parameters and more data* helps. Related tools: *effective dimension* (Abbas et al., 2021) and Fourier-spectrum analysis.

**Practical protocol:** 1. Hold out a test set before any tuning. 2. Track train *and* test metrics per epoch. 3. Regularize by limiting depth, early stopping, or weight decay on parameters. 4. Repeat across seeds; report mean ± std.

> **Key idea:** The best ansatz is the *least* expressive one that fits the signal. Expressibility is a budget, not a goal.
> 
> **Common mistake:** Tuning layer count on the test set and reporting the same test set's score.

**Interactive demo: Expressibility gauge.** Learner chooses an ansatz and depth. The gauge shows a fidelity histogram versus Haar and the KL value, and a plot of gradient variance (from Lesson 10.6) beside it.

**Guided lab: expressibility of an ansatz**

```python
import numpy as onp
import pennylane as qml

def expressibility(ansatz, shape, n, pairs=2000, bins=75, seed=0):
    rng = onp.random.default_rng(seed)
    dev = qml.device("default.qubit", wires=n)

    @qml.qnode(dev)
    def state(w):
        ansatz(w, n)
        return qml.state()

    fids = []
    for _ in range(pairs):
        a = state(rng.uniform(0, 2 * onp.pi, shape))
        b = state(rng.uniform(0, 2 * onp.pi, shape))
        fids.append(abs(onp.vdot(a, b)) ** 2)
    hist, edges = onp.histogram(fids, bins=bins, range=(0, 1))
    p = hist / hist.sum()
    N = 2 ** n
    haar = (1 - edges[:-1]) ** (N - 1) - (1 - edges[1:]) ** (N - 1)   # Haar mass in each bin
    mask = p > 0
    return float(onp.sum(p[mask] * onp.log(p[mask] / haar[mask])))    # KL(P || Haar)

def ry_cnot(w, n):
    for layer in w:
        for i in range(n):
            qml.RY(layer[i], wires=i)
        for i in range(n - 1):
            qml.CNOT(wires=[i, i + 1])

def sel(w, n):
    qml.StronglyEntanglingLayers(w, wires=range(n))

n = 3
for L in [1, 2, 4]:
    print(f"RY+CNOT   L={L}: KL = {expressibility(ry_cnot, (L, n), n):.3f}")
    print(f"StrongEnt L={L}: KL = {expressibility(sel, (L, n, 3), n):.3f}")
```

Steps for the learner: 1. Plot KL vs L for both ansätze. Which is more expressive at equal depth? 2. Combine with the classifier from Lesson 12.3: record the train-test accuracy gap for L = 1…5. 3. Relate the two plots in a short paragraph: where does a "good" depth sit?

**Checkpoint quiz** 1. What does a low KL divergence from the Haar distribution indicate? → *High expressibility.* 2. Why can very expressive ansätze generalize poorly? → *They can fit noise and are more prone to barren plateaus.* 3. Name two regularization tactics for QML models. → *Limit depth/parameter count, early stopping, weight decay, more data.* 4. Why hold out a test set before tuning? → *To keep an unbiased estimate of generalization.*

**AI tutor hooks** - "Why does my KL go up when I add a layer?" (it should go down, with plateaus; check the sampling) - "How many parameters is too many for 100 training points?" - Hint tiers: (1) *Compute Haar bin masses correctly.* (2) *Increase pairs.* (3) *Worked example.*

**Recap:** Expressibility via fidelity statistics; tension with trainability and generalization; always keep a test set. Reading: Sim, Johnson & Aspuru-Guzik (2019); Abbas et al., *The power of quantum neural networks* (2021); Caro et al., *Generalization in quantum machine learning* (2022).

---

### Lesson 12.6: Reality check

```yaml
id: m12-l6-reality-check
module: M12
level: advanced
duration_min: 50
prerequisites: [m12-l2-kernels, m12-l5-generalization]
concept_tags: [dequantization, data-loading, advantage, benchmarking]
widgets: [ClaimsVsEvidenceTable]
backends: [pennylane]
```

**Objectives** - Explain dequantization and the data-loading bottleneck. - Evaluate a QML advantage claim against a checklist. - Run a cross-validated comparison of a quantum kernel with classical baselines.

**Theory**

**Dequantization.** Many early QML speedups assumed fast quantum access to classical data (qRAM). Tang (2018) gave a classical algorithm for recommendation systems that matches the quantum one up to polynomial factors when the classical data admits comparable *sampling-and-query* access. Related results dequantized several low-rank linear-algebra routines. The lesson: an exponential quantum speedup may disappear once classical algorithms get the same data-access assumptions.

**Data-loading bottleneck.** Reading n classical numbers takes at least Ω(n) time. A quantum algorithm that runs in polylog(n) after loading must justify the loading cost (qRAM is a hardware assumption with its own overhead), or the data must come from a quantum process.

**Where advantage may exist:** - *Quantum data:* learning properties of quantum states or experiments directly (Huang et al., 2022; learning from quantum experiments can need exponentially fewer samples than classical-only access). - *Constructed tasks* based on problems believed hard classically (Liu, Arunachalam & Temme, 2021). - *Structured problems* where the quantum model is conjectured classically intractable *and* the data truly has that structure. Evidence is thin for real-world classical datasets.

**The "power of data"** (Huang et al., 2021): given training data, classical models can often match quantum kernels; any advantage must survive a classical learner that also sees the data.

**Claims-vs-evidence checklist**

| Question | A credible claim says |
| --- | --- |
| What is the baseline? | Tuned classical models with equal tuning effort |
| What is the data access? | Includes the cost of loading |
| Scale? | Beyond classically simulable sizes, or provable scaling |
| Statistics? | Cross-validation, multiple seeds, confidence intervals |
| Noise? | Results under realistic noise or on hardware |
| Is the task natural? | Not contrived to favor the quantum model |

> **Key idea:** "Quantum model matched a classical model on a toy dataset" is a *correct but weak* statement. Strong claims need scaling evidence and strong baselines.
> 
> **Common mistake:** Tuning the quantum model carefully and the classical baseline with defaults.

**Interactive demo: Claims-vs-evidence table.** Cards for published QML claims (e.g., "exponential speedup for recommendation systems"). Learner drags each onto a verdict ("holds," "dequantized," "needs assumptions") and gets feedback with the relevant reference.

**Guided lab: a fair comparison** (reuses the quantum kernel from Lesson 12.2)

```python
import numpy as onp
import pennylane as qml
from sklearn.datasets import make_moons
from sklearn.preprocessing import MinMaxScaler
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, GridSearchCV

X, y = make_moons(n_samples=100, noise=0.2, random_state=3)
X = MinMaxScaler((0, onp.pi)).fit_transform(X)

n = 2
dev = qml.device("default.qubit", wires=n)
@qml.qnode(dev)
def kc(a, b):
    qml.IQPEmbedding(a, wires=range(n), n_repeats=2)
    qml.adjoint(qml.IQPEmbedding(b, wires=range(n), n_repeats=2))
    return qml.probs(wires=range(n))

K = onp.array([[float(kc(a, b)[0]) for b in X] for a in X])      # full Gram matrix once

def cv_scores(seed):
    skf = StratifiedKFold(5, shuffle=True, random_state=seed)
    out = {"quantum kernel": [], "RBF SVM (tuned)": [], "logistic": []}
    for tr, te in skf.split(X, y):
        out["quantum kernel"].append(SVC(kernel="precomputed").fit(K[onp.ix_(tr, tr)], y[tr])
                                     .score(K[onp.ix_(te, tr)], y[te]))
        grid = GridSearchCV(SVC(), {"C": [0.1, 1, 10, 100], "gamma": [0.1, 0.5, 1, 5]}, cv=3)
        out["RBF SVM (tuned)"].append(grid.fit(X[tr], y[tr]).score(X[te], y[te]))
        out["logistic"].append(LogisticRegression().fit(X[tr], y[tr]).score(X[te], y[te]))
    return {k: onp.mean(v) for k, v in out.items()}

runs = [cv_scores(s) for s in range(5)]
for name in runs[0]:
    vals = [r[name] for r in runs]
    print(f"{name:18s} mean {onp.mean(vals):.3f} ± {onp.std(vals):.3f}")
```

Steps for the learner: 1. Run it and fill a table of mean ± std. Does the quantum kernel beat the *tuned* RBF SVM? 2. Re-run on a harder, higher-dimensional dataset (e.g., `make_classification` with 6 features, 6 qubits) and observe kernel concentration (print the spread of off-diagonal kernel values). 3. Apply the claims-vs-evidence checklist to your own result and write a three-sentence honest conclusion.

**Checkpoint quiz** 1. What did dequantization show? → *Some quantum ML speedups vanish when classical algorithms get comparable sampling-and-query data access.* 2. Why is data loading a bottleneck? → *Reading n numbers takes Ω(n) time; qRAM is costly or unavailable.* 3. Where is quantum advantage in learning most plausible? → *Quantum data and constructed tasks tied to classically hard problems.* 4. What makes a baseline comparison unfair? → *Tuning the quantum model but not the classical one; ignoring loading costs.*

**AI tutor hooks** - "Is quantum machine learning worth learning?" (discuss honestly: the open questions and plausible niches) - "How do I know if my dataset has the right structure?" - Hint tiers: (1) *Review the checklist.* (2) *Match baselines on tuning effort.* (3) *Example write-up.*

**Recap:** Dequantization, loading cost, power of data; advantage most plausible for quantum data. Reading: Tang (2018); Huang et al., *Power of data in quantum machine learning* (2021); Liu et al. (2021); Schuld & Killoran, *Is quantum advantage the right goal for QML?* (2022).

---

### M12 module assessment

**Module test (15–20 questions, ≥ 75%):** encoding costs, kernel estimation and alignment, VQC model class, gradient methods, expressibility/generalization, dequantization and claims evaluation.

**Auto-graded challenge (`c-m12-moons-vs-svm`):** Learner submits a trained quantum model (kernel or variational) for a hidden moons/circles split. Grading: test accuracy ≥ 0.85, plus a results table of 5-seed mean ± std for the quantum model and a *tuned* classical SVM, and a one-paragraph conclusion checked against the claims checklist.

---

## M13. Advanced algorithms

**Duration:** \~8 h · **Needs:** M8, M10 · **Outcome:** Understand simulation, walks, estimation, and linear-algebra algorithms, and their assumptions. **Module challenge:** Trotterize a transverse-field Ising chain and plot error vs steps; compare a quantum walk with a classical random walk on a cycle. **Theme:** each algorithm is taught with its *assumptions*: input access, output form, and fault-tolerance cost.

---

### Lesson 13.1: Hamiltonian simulation

```yaml
id: m13-l1-hamiltonian-simulation
module: M13
level: advanced
duration_min: 60
prerequisites: [m8-l3-qpe, m10-l2-observables]
concept_tags: [trotter, suzuki, time-evolution, error-scaling]
widgets: [TrotterErrorVsSteps]
backends: [numpy, pennylane, aer]
```

**Objectives** - Build first- and second-order Trotter–Suzuki approximations of e^{−iHt}. - Verify the error scaling (O(1/r) vs O(1/r²)) numerically. - Turn a Trotter step into a circuit of RZZ and RX gates.

**Theory**

**Hamiltonian simulation** means implementing U(t) = e^{−iHt} for a given H on a quantum computer. It was Feynman's original motivation for quantum computing and remains the most natural quantum advantage target: classically, the cost of simulating general quantum dynamics grows exponentially with system size.

Suppose H = Σⱼ Hⱼ where each e^{−iHⱼτ} is easy to implement. The terms usually do not commute, so e^{−iHt} ≠ Πⱼ e^{−iHⱼt}. **Trotterization** splits the evolution into r short steps:

- **First order:** U(t) ≈ \[ Πⱼ e^{−iHⱼt/r} \]^r, with error O(t²/r).
- **Second order (symmetric/Strang):** U(t) ≈ \[ e^{−iH₁t/2r} ⋯ e^{−iH_Lt/r} ⋯ e^{−iH₁t/2r} \]^r, with error O(t³/r²).
- **Higher orders (Suzuki):** order 2k gives error O((t^{2k+1})/r^{2k}) at the cost of more exponentials per step (exponentially growing in k, with 5^{k−1} factor in the standard construction).

The error depends on commutators of the terms. If \[H₁, H₂\] = 0 the product is exact. To reach error ε, first-order needs r = O(t²/ε) steps.

**The transverse-field Ising model (TFIM):** H = −J Σ ZᵢZᵢ₊₁ − h Σ Xᵢ. The ZZ terms all commute with each other, and the X terms all commute with each other, so H splits into just two groups (H_ZZ and H_X). Each Trotter step is a layer of RZZ gates followed by a layer of RX gates.

Other approaches (qubitization, QSVT, linear-combination-of-unitaries) achieve better asymptotics, e.g. near-optimal scaling in t and log(1/ε); Lesson 13.5 surveys them.

> **Key idea:** Trotter error is a *commutator* effect. Group commuting terms together and higher order buys accuracy at a fixed number of steps.
> 
> **Common mistake:** Using one Trotter step for long times and trusting the output. The error grows with t²; always check convergence by doubling r.

**Interactive demo: Trotter error vs steps.** Log–log plot of ‖U_exact − U_Trotter‖ vs r for orders 1 and 2, slope guides at −1 and −2, and sliders for J, h, t, n.

**Guided lab: Trotterize the TFIM (NumPy)**

```python
import numpy as np
from scipy.linalg import expm
from functools import reduce
import matplotlib.pyplot as plt

I = np.eye(2); X = np.array([[0, 1], [1, 0]]); Z = np.diag([1, -1])

def op(P, i, n):
    return reduce(np.kron, [P if k == i else I for k in range(n)])

n, J, h, t = 4, 1.0, 0.8, 1.0
H_ZZ = -J * sum(op(Z, i, n) @ op(Z, i + 1, n) for i in range(n - 1))
H_X = -h * sum(op(X, i, n) for i in range(n))
U = expm(-1j * (H_ZZ + H_X) * t)

def trotter1(r):
    step = expm(-1j * H_ZZ * t / r) @ expm(-1j * H_X * t / r)
    return np.linalg.matrix_power(step, r)

def trotter2(r):
    half = expm(-1j * H_X * t / (2 * r))
    step = half @ expm(-1j * H_ZZ * t / r) @ half
    return np.linalg.matrix_power(step, r)

rs = [1, 2, 4, 8, 16, 32, 64]
err = lambda V: np.linalg.norm(V - U, 2)
e1 = [err(trotter1(r)) for r in rs]
e2 = [err(trotter2(r)) for r in rs]

plt.loglog(rs, e1, "o-", label="1st order"); plt.loglog(rs, e2, "s-", label="2nd order")
plt.xlabel("Trotter steps r"); plt.ylabel("operator-norm error"); plt.legend(); plt.show()

slope = lambda e: np.polyfit(np.log(rs[2:]), np.log(e[2:]), 1)[0]
print("fitted slopes:", slope(e1), slope(e2), "(expected ≈ -1 and ≈ -2)")
```

**Circuit form (PennyLane).** One first-order step for n qubits is:

```python
import pennylane as qml
def trotter_step(J, h, t, r, n):
    for i in range(n - 1):
        qml.IsingZZ(-2 * J * t / r, wires=[i, i + 1])   # e^{+i J (t/r) ZZ}
    for i in range(n):
        qml.RX(-2 * h * t / r, wires=i)                 # e^{+i h (t/r) X}
```

Steps for the learner: 1. Run the lab and confirm both slopes. 2. Change `h` to 0.1 and to 3.0. Which regime has smaller Trotter error and why? (commutator magnitude) 3. Build the circuit for r = 4 and check its unitary equals `trotter1(4)` using `qml.matrix`. 4. Count the two-qubit gates needed to reach error \< 1e-2 with each order.

**Checkpoint quiz** 1. Why does Trotterization have error? → *The exponentials of non-commuting terms don't multiply to the exponential of the sum.* 2. How does first-order error scale with r? → *O(1/r).* 3. How many groups does TFIM need? → *Two (all ZZ terms, all X terms).* 4. When is the product formula exact? → *When all terms commute.*

**AI tutor hooks** - "Why are the slopes not exactly −1 and −2?" (asymptotics; need larger r) - "Which order is cheapest for fixed accuracy?" (depends on t and ε; higher order wins for small ε) - Hint tiers: (1) *Check which terms commute.* (2) *Compare slopes.* (3) *Gate-count table.*

**Recap:** Trotter splits e^{−iHt} into easy exponentials; error is a commutator effect; order 2 is a good default. Reading: Childs et al., *Theory of Trotter error with commutator scaling* (2021); Lloyd, *Universal quantum simulators* (1996).

---

### Lesson 13.2: Quantum walks

```yaml
id: m13-l2-quantum-walks
module: M13
level: advanced
duration_min: 50
prerequisites: [m3-l2-controlled-gates]
concept_tags: [discrete-walk, coin, interference, spreading]
widgets: [WalkVsRandomWalkPlot]
backends: [numpy]
```

**Objectives** - Implement a discrete-time coined quantum walk on a line and on a cycle. - Show quadratic faster spreading: σ ∝ t (quantum) vs σ ∝ √t (classical). - Explain how walks lead to search and hitting-time speedups.

**Theory**

A classical random walk moves left or right with probability ½ each step; after t steps its standard deviation is √t. A **discrete-time quantum walk** adds a *coin* qubit and replaces randomness by interference.

**State space:** position register |x⟩ ⊗ coin |c⟩, c ∈ {0, 1}. One step: 1. **Coin:** apply a unitary (e.g., Hadamard) to the coin. 2. **Shift:** move right if c = 0, left if c = 1.

The state stays pure; amplitudes interfere. After t steps the distribution is spread over \[−t/√2, t/√2\] with most weight near the edges, and standard deviation grows **linearly in t**, a quadratic improvement over √t.

**Continuous-time walks** evolve under e^{−iAt} with A the graph adjacency or Laplacian matrix; they need no coin and are tied to Hamiltonian simulation (Lesson 13.1).

**Algorithmic consequences:** - **Search** on graphs: the Shenvi–Kempe–Whaley and Szegedy frameworks give Grover-like speedups for finding a marked vertex. - **Hitting times:** the "glued trees" problem has an exponential speedup for a quantum walk in a specific oracle setting (Childs et al., 2003). - **Universality:** quantum walks can perform universal quantum computation (Childs, 2009; Lovett et al., 2010).

> **Key idea:** Interference concentrates probability far from the origin, so walkers cover ground faster than diffusion.
> 
> **Common mistake:** Comparing the walks at a single time step and concluding nothing. The scaling (σ vs t) is the point, so fit the slope.

**Interactive demo: Walk vs random-walk plot.** Side-by-side histograms over time with a slider for t and a live σ(t) log–log plot for both.

**Guided lab: Hadamard walk on a line**

```python
import numpy as np
import matplotlib.pyplot as plt

def hadamard_walk(T):
    N = 2 * T + 1
    psi = np.zeros((N, 2), complex)
    psi[T, 0], psi[T, 1] = 1 / np.sqrt(2), 1j / np.sqrt(2)     # symmetric initial coin
    Hc = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
    for _ in range(T):
        psi = psi @ Hc.T                                       # coin: psi[x,:] -> Hc @ psi[x,:]
        new = np.zeros_like(psi)
        new[1:, 0] = psi[:-1, 0]                               # coin 0 moves right
        new[:-1, 1] = psi[1:, 1]                               # coin 1 moves left
        psi = new
    return (np.abs(psi) ** 2).sum(axis=1)

def sigma(prob, T):
    x = np.arange(-T, T + 1)
    return np.sqrt((prob * x**2).sum() - ((prob * x).sum()) ** 2)

Ts = [10, 20, 40, 80, 160]
sq = [sigma(hadamard_walk(T), T) for T in Ts]
cl = [np.sqrt(T) for T in Ts]                                  # classical σ = √T
plt.loglog(Ts, sq, "o-", label="quantum"); plt.loglog(Ts, cl, "s-", label="classical")
plt.legend(); plt.xlabel("t"); plt.ylabel("σ"); plt.show()
print("quantum slope:", np.polyfit(np.log(Ts), np.log(sq), 1)[0], "(expected ≈ 1)")
print("classical slope:", np.polyfit(np.log(Ts), np.log(cl), 1)[0], "(= 0.5)")
```

**On a cycle** (periodic boundary), replace the shift with `np.roll`:

```python
def cycle_walk(Ncyc, T):
    psi = np.zeros((Ncyc, 2), complex); psi[0, 0], psi[0, 1] = 1/np.sqrt(2), 1j/np.sqrt(2)
    Hc = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
    for _ in range(T):
        psi = psi @ Hc.T
        psi = np.stack([np.roll(psi[:, 0], 1), np.roll(psi[:, 1], -1)], axis=1)
    return (np.abs(psi) ** 2).sum(axis=1)
```

Steps for the learner: 1. Confirm σ scales linearly for the quantum walk. 2. Plot the position distribution at T = 100 and explain the two-peak shape. 3. Run the cycle walk for N = 32 and compare the distribution with a *lazy* classical walk (stay with probability ½) at the same T. Note that the quantum walk does not converge to uniform; its *time-average* does. 4. Compute the total-variation distance from uniform for both walks over time.

**Checkpoint quiz** 1. How does σ scale for a Hadamard walk? → *Linearly in t.* 2. What role does the coin play? → *It creates superposition of moving left and right, enabling interference.* 3. Why is a quantum walk's distribution not Gaussian? → *Interference concentrates weight near the ballistic edges.* 4. Name one algorithmic use of walks. → *Spatial/graph search, hitting-time speedups, universal computation.*

**AI tutor hooks** - "Why does the initial coin state matter?" (asymmetric states give asymmetric distributions) - "Are quantum walks used in practice?" - Hint tiers: (1) *Check the shift directions.* (2) *Check the symmetric initial coin.* (3) *Worked code.*

**Recap:** Coin + shift gives ballistic spreading; walks drive search and some exponential oracle separations. Reading: Kempe, *Quantum random walks: an introductory overview* (2003); Childs et al., *Exponential algorithmic speedup by quantum walk* (2003).

---

### Lesson 13.3: Amplitude estimation

```yaml
id: m13-l3-amplitude-estimation
module: M13
level: advanced
duration_min: 60
prerequisites: [m7-l5-amplitude-amplification, m8-l3-qpe]
concept_tags: [qae, mlae, monte-carlo, quadratic-speedup]
widgets: [PrecisionPlot]
backends: [numpy, aer]
```

**Objectives** - State the QAE accuracy-vs-query scaling and compare it with Monte Carlo. - Implement maximum-likelihood amplitude estimation (MLAE) without QPE. - Describe the finance application and its hidden costs.

**Theory**

Given a state A|0⟩ = √(1−a)|ψ₀⟩|0⟩ + √a|ψ₁⟩|1⟩, the goal is to estimate the "good" probability a. Write a = sin²θ. The Grover operator Q = A S₀ A† S_χ rotates by 2θ in the plane spanned by the good and bad states, so applying Qᵏ to A|0⟩ gives good-state probability sin²((2k+1)θ).

- **Classical Monte Carlo:** estimating a to error ε takes O(1/ε²) samples.
- **Canonical QAE** (Brassard, Høyer, Mosca, Tapp, 2002): run QPE on Q with m ancilla qubits, using about 2^m applications of Q. The error is O(1/2^m): error ε needs **O(1/ε)** queries, a *quadratic speedup*.
- **QPE-free variants:** MLAE (Suzuki et al., 2020), iterative QAE (Grinko et al., 2021), and others run circuits A Qᵏ|0⟩ for a schedule of k values (e.g., 0, 1, 2, 4, 8…), measure the good-state probability, and combine the data by maximum likelihood. They need shallower circuits and no QFT, which suits near-term devices, while keeping the O(1/ε) scaling (with constants).

**Application: option pricing.** The expected payoff E\[max(S_T − K, 0)\] can be written as a probability: A loads the (discretized) distribution of S_T into a register and rotates an ancilla by an angle proportional to the payoff, so the ancilla's |1⟩ probability encodes the normalized expectation (Stamatopoulos et al., 2020). QAE estimates it with quadratic fewer samples than Monte Carlo.

**Hidden costs:** loading the distribution (state preparation), fault-tolerant depth of Q^k (long circuits mean error correction is required), and the constant factors. Resource studies suggest that breakeven for useful finance problems needs fault-tolerant machines with large T-gate budgets (Chakrabarti et al., 2021). See Lesson 15.6.

> **Key idea:** QAE is Grover's rotation measured precisely: the number of rotations you can afford sets your precision, which is why precision costs *depth*.
> 
> **Common mistake:** Reporting a speedup in "samples" and ignoring that each quantum "sample" is a deep circuit run on error-corrected hardware.

**Interactive demo: Precision plot.** Error vs total oracle queries for classical Monte Carlo (slope −½) and MLAE (slope near −1), with a slider for the true value a and shots per circuit.

**Guided lab: MLAE simulation**

```python
import numpy as np

rng = np.random.default_rng(1)
a_true = 0.3
theta_true = np.arcsin(np.sqrt(a_true))
grid = np.linspace(1e-4, np.pi / 2 - 1e-4, 100001)

def mlae(ks, shots):
    ll = np.zeros_like(grid)
    for k in ks:
        p_true = np.sin((2 * k + 1) * theta_true) ** 2
        hits = rng.binomial(shots, p_true)                  # simulated measurement of A Q^k |0>
        p = np.sin((2 * k + 1) * grid) ** 2
        ll += hits * np.log(p + 1e-12) + (shots - hits) * np.log(1 - p + 1e-12)
    a_hat = np.sin(grid[np.argmax(ll)]) ** 2
    queries = shots * sum(2 * k + 1 for k in ks)            # each run uses 2k+1 applications of A
    return a_hat, queries

for m in range(1, 8):
    ks = [0] + [2 ** j for j in range(m)]                   # 0, 1, 2, 4, ...
    errs, qs = [], []
    for _ in range(100):
        a_hat, q = mlae(ks, shots=50)
        errs.append(abs(a_hat - a_true)); qs.append(q)
    q = np.mean(qs)
    classical = np.sqrt(a_true * (1 - a_true) / q) * np.sqrt(2 / np.pi)   # mean |error| of a Gaussian
    print(f"queries ≈ {q:7.0f}: MLAE error {np.mean(errs):.5f} | Monte Carlo error {classical:.5f}")
```

Steps for the learner: 1. Plot both errors vs queries on log–log axes and fit slopes. 2. Explain why MLAE with only k = 0 (all shots at k = 0) reduces to classical sampling. 3. Change `a_true` to 0.01 and describe how the problem changes.

**Checkpoint quiz** 1. How many queries does QAE need for additive error ε? → *O(1/ε).* 2. And classical Monte Carlo? → *O(1/ε²).* 3. What does Qᵏ do to the good-state amplitude angle? → *Multiplies it to (2k+1)θ.* 4. Name two hidden costs in the finance application. → *Distribution loading; deep fault-tolerant circuits and large constants.*

**AI tutor hooks** - "Why not just run Q^1000 once?" (the likelihood becomes highly multimodal; you need a schedule) - "Where does the √ come from?" (Grover rotation geometry) - Hint tiers: (1) *What angle does k add?* (2) *Look at the likelihood.* (3) *Worked MLAE schedule.*

**Recap:** a = sin²θ; Q rotates by 2θ; QAE gives 1/ε vs 1/ε². Reading: Brassard et al. (2002); Suzuki et al., *Amplitude estimation without phase estimation* (2020); Stamatopoulos et al., *Option pricing using quantum computers* (2020).

---

### Lesson 13.4: HHL and linear systems

```yaml
id: m13-l4-hhl
module: M13
level: advanced
duration_min: 55
prerequisites: [m8-l4-qpe-practice]
concept_tags: [hhl, condition-number, linear-systems, input-output-caveats]
widgets: [ConditionNumberExplorer]
backends: [numpy]
```

**Objectives** - Describe the HHL algorithm's stages and the quantum state it outputs. - Explain how the condition number κ and sparsity enter the runtime. - List the input/output caveats that limit practical speedups.

**Theory**

**Problem:** given a Hermitian matrix A (N × N) and vector b, find x with Ax = b.

**HHL** (Harrow, Hassidim, Lloyd, 2009) prepares the *quantum state* |x⟩ ∝ A⁻¹|b⟩: 1. Load |b⟩ = Σ βⱼ|uⱼ⟩, written in the eigenbasis of A (eigenvalues λⱼ). 2. **QPE** with e^{iAt} writes the eigenvalues into a register: Σ βⱼ|uⱼ⟩|λⱼ⟩. This requires efficient Hamiltonian simulation of A (A sparse or otherwise efficiently simulable). 3. **Controlled rotation** of an ancilla by an amount ∝ C/λⱼ: ancilla → √(1 − C²/λⱼ²)|0⟩ + (C/λⱼ)|1⟩. 4. **Uncompute** QPE and **post-select** the ancilla on |1⟩ (amplitude amplification boosts this success probability). The result is Σ βⱼ (C/λⱼ)|uⱼ⟩ ∝ |x⟩.

**Runtime:** roughly O(log N · s² κ² / ε) for sparsity s and condition number κ = λ_max/λ_min (original analysis; later work improves κ-dependence to nearly linear). Classical conjugate-gradient costs about O(N s κ log(1/ε)). The speedup is exponential in N *only if all of the following hold*.

**Caveats (Aaronson, "Read the fine print," 2015):** 1. **Loading b:** preparing |b⟩ must be efficient (cost can be O(N) otherwise). 2. **Hamiltonian simulation of A:** A must be sparse/structured with efficient oracle access. 3. **Conditioning:** κ must be at most polylog(N); large κ kills the advantage. 4. **Output:** you get |x⟩, not x. Reading all entries costs O(N) and removes the speedup. You can only efficiently estimate *global features* such as ⟨x|M|x⟩ for an efficiently implementable M. 5. **Dequantization:** for low-rank cases, classical sampling algorithms match the quantum scaling up to polynomial factors (Chia et al., 2020).

Despite caveats, HHL's building blocks (phase estimation, amplitude amplification, eigenvalue inversion) underpin many later algorithms and are re-derived in the QSVT framework (Lesson 13.5).

> **Key idea:** HHL does not "solve" linear systems in the usual sense; it prepares a *quantum state* whose amplitudes are the solution, and speedups apply only to problems where that state is what you need.
> 
> **Common mistake:** Presenting HHL as a drop-in speedup for ordinary linear algebra libraries.

**Interactive demo: Condition-number explorer.** Learner builds a 2×2 or 4×4 Hermitian matrix with a κ slider. The tool shows the eigenvalue-inversion rotation angles, the success probability, and the required amplitude-amplification rounds.

**Guided lab: HHL's arithmetic, emulated classically**

```python
import numpy as np

def hhl_emulation(A, b):
    lam, U = np.linalg.eigh(A)
    beta = U.T @ b / np.linalg.norm(b)               # b in the eigenbasis
    C = lam.min()                                    # largest valid C (|C/lambda| <= 1)
    x_amp = beta * (C / lam)                         # amplitudes after eigenvalue inversion
    p_success = np.sum(np.abs(x_amp) ** 2)           # ancilla = |1> probability
    x_state = U @ (x_amp / np.sqrt(p_success))       # normalized |x>
    return x_state, p_success, lam.max() / lam.min()

A = np.array([[1.0, -1 / 3], [-1 / 3, 1.0]])
b = np.array([1.0, 0.0])
x_state, p, kappa = hhl_emulation(A, b)
x_true = np.linalg.solve(A, b); x_true /= np.linalg.norm(x_true)
print("overlap with exact solution:", abs(x_state @ x_true), "| success prob:", p, "| kappa:", kappa)

# Success probability vs condition number
for kappa in [2, 5, 10, 50, 200]:
    A_k = np.diag([1.0, kappa])
    b_k = np.ones(2)
    _, p, _ = hhl_emulation(A_k, b_k)
    print(f"kappa = {kappa:4d}: success probability = {p:.5f}")
```

Steps for the learner: 1. Confirm the overlap is 1 (the algorithm's output state equals the normalized solution). 2. Fit the success probability vs κ and relate it to the 1/κ² scaling of the original algorithm. 3. Write a one-paragraph answer: for which applications is ⟨x|M|x⟩ the quantity you want?

**Checkpoint quiz** 1. What does HHL output? → *A quantum state |x⟩ ∝ A⁻¹|b⟩, not a classical vector.* 2. Why does large κ hurt? → *Eigenvalue inversion amplifies small-λ components; the success probability and runtime degrade as κ grows.* 3. Name three assumptions needed for exponential speedup. → *Efficient |b⟩ loading, sparse/efficiently simulable A, small κ, and output as a global feature.* 4. What does dequantization imply here? → *For low-rank problems classical sampling algorithms match the scaling up to polynomial factors.*

**AI tutor hooks** - "Can HHL speed up my machine learning training?" (discuss input/output caveats) - "How does post-selection work?" - Hint tiers: (1) *Where does 1/λ appear?* (2) *Compute p_success by hand for the diagonal case.* (3) *Worked emulation.*

**Recap:** QPE → invert eigenvalues → post-select; runtime \~κ² polylog N; read the fine print. Reading: Harrow, Hassidim & Lloyd (2009); Aaronson, *Read the fine print* (2015); Childs, Kothari & Somma (2017).

---

### Lesson 13.5: Block-encoding, QSP, and QSVT (survey)

```yaml
id: m13-l5-qsvt
module: M13
level: advanced
duration_min: 50
prerequisites: [m13-l1-hamiltonian-simulation, m13-l4-hhl]
concept_tags: [block-encoding, qsp, qsvt, unification]
widgets: [ConceptMap]
backends: [numpy]
```

**Objectives** - Define block-encoding and say what it allows. - Verify numerically that single-qubit quantum signal processing (QSP) produces a polynomial of the input signal. - Explain how QSVT unifies Grover, QPE, Hamiltonian simulation, and HHL.

**Theory**

**Block-encoding.** A unitary U_A block-encodes a matrix A (with ‖A‖ ≤ α) if

U_A = \[\[A/α, ∗\], \[∗, ∗\]\]

i.e. ⟨0|^a U_A |0⟩^a = A/α on some ancilla register. This lets a quantum computer "apply" a non-unitary matrix as a block of a unitary. Sparse matrices, linear combinations of unitaries, density matrices, and Pauli sums all have efficient block-encodings.

**QSP (quantum signal processing).** Take a single qubit, a "signal" rotation W(x) = \[\[x, i√(1−x²)\], \[i√(1−x²), x\]\] (a rotation by arccos x about the X axis), and interleave it with Z-rotations by chosen phases φ₀…φ_d:

U_Φ(x) = e^{iφ₀Z} Π\_{j=1..d} W(x) e^{iφⱼZ}.

The (0,0) entry of U_Φ is a polynomial P(x) of degree d with constraints on parity and magnitude. Conversely, *any* polynomial satisfying the constraints can be realized by a suitable phase sequence. With all phases 0, W(x)^d = e^{id·arccos(x)X}, whose (0,0) entry is cos(d·arccos x) = T_d(x), the Chebyshev polynomial.

**QSVT (quantum singular value transformation).** Replace the qubit signal with a block-encoding U_A, and the Z-rotations with projector-controlled phase rotations. The result block-encodes P^{(SV)}(A): the polynomial P applied to the **singular values** of A (Gilyén, Su, Low & Wiebe, 2019). With different polynomials:

| Task | Polynomial applied |
| --- | --- |
| Grover / amplitude amplification | Chebyshev-type "sign-like" polynomial |
| Hamiltonian simulation | Polynomial approximation of e^{−ixt} (Jacobi–Anger) |
| Matrix inversion (HHL-like) | Approximation of 1/x on \[1/κ, 1\] |
| Phase estimation / eigenvalue thresholding | Approximate step functions |

Result: near-optimal query complexities from one framework, hence "grand unification" (Martyn et al., 2021). In practice, finding the phase angles Φ is a classical precomputation that can be numerically delicate.

> **Key idea:** Quantum algorithms can often be read as *polynomial transformations of a block-encoded matrix*. Choose the polynomial, get the algorithm.
> 
> **Common mistake:** Treating QSVT as a separate algorithm to learn *instead* of the older ones. It is a lens that re-derives them with better constants.

**Interactive demo: Concept map.** Click a task (search, simulation, inversion) to see which polynomial it uses and how many block-encoding queries it needs, with links back to Lessons 7.x, 8.x, 13.1, 13.4.

**Guided lab: single-qubit QSP**

```python
import numpy as np
from numpy.polynomial import chebyshev as C

def W(x):
    s = np.sqrt(1 - x**2)
    return np.array([[x, 1j * s], [1j * s, x]])

def phase(p):
    return np.diag([np.exp(1j * p), np.exp(-1j * p)])

def qsp(x, phis):
    U = phase(phis[0])
    for p in phis[1:]:
        U = U @ W(x) @ phase(p)
    return U[0, 0]

xs = np.linspace(-0.99, 0.99, 9)
d = 5
zero_phases = np.zeros(d + 1)
T5 = [qsp(x, zero_phases) for x in xs]
ref = C.chebval(xs, [0] * d + [1])                         # Chebyshev T_5(x)
print("max |QSP - T_5|:", np.max(np.abs(np.array(T5) - ref)))
```

Steps for the learner: 1. Confirm the error is near machine precision. 2. Change `d` to 2, 3, 7 and verify against the matching Chebyshev polynomial. 3. Set a few phases nonzero (e.g., φ₀ = 0.3) and plot Re/Im of U\[0,0\]; observe how the polynomial changes shape. 4. Fill in a table mapping each of Grover, QPE, HHL, simulation to polynomial and degree scaling.

**Checkpoint quiz** 1. What does a block-encoding provide? → *A unitary whose top-left block equals A/α.* 2. What does QSVT apply to a block-encoded matrix? → *A polynomial of its singular values.* 3. Which polynomial arises with all-zero QSP phases? → *The Chebyshev polynomial T_d.* 4. Which polynomial approximation underlies QSVT matrix inversion? → *An approximation to 1/x on \[1/κ, 1\].*

**AI tutor hooks** - "Is QSVT something I need to implement by hand?" (libraries handle it; understanding matters) - "How are the phase angles found?" - Hint tiers: (1) *Write W(x)^d.* (2) *Compare with Chebyshev recurrence.* (3) *Worked example.*

**Recap:** Block-encode, interleave phases, get a polynomial of singular values; one framework for many algorithms. Reading: Gilyén et al. (2019); Martyn et al., *Grand unification of quantum algorithms* (2021); Low & Chuang, *Hamiltonian simulation by qubitization* (2019).

---

### Lesson 13.6: Choosing an algorithm

```yaml
id: m13-l6-choosing
module: M13
level: advanced
duration_min: 45
prerequisites: [m13-l3-amplitude-estimation, m13-l4-hhl, m11-l5-benchmarking]
concept_tags: [speedup-types, assumptions, resources, decision-matrix]
widgets: [DecisionMatrix]
backends: [numpy]
```

**Objectives** - Classify an algorithm's speedup (superpolynomial, polynomial, heuristic) and its assumptions. - Estimate the problem size at which a quadratic speedup breaks even. - Use a decision matrix to select candidate algorithms for a problem.

**Theory**

Three kinds of claims appear in the literature, and they should never be mixed:

| Speedup type | Examples | What backs it |
| --- | --- | --- |
| **Superpolynomial / exponential** | Shor (factoring), Hamiltonian simulation, some oracle problems (Simon, glued-trees walk) | Complexity-theoretic arguments; classical best known is superpolynomial |
| **Polynomial (often quadratic)** | Grover, amplitude estimation, Dürr–Høyer, some walk-based search | Proven for query models; wall-clock advantage depends on overheads |
| **Heuristic / empirical** | VQE, QAOA, QML models, annealing | No proven advantage; evidence is numerical or hardware experiments |

**Quadratic speedups and overheads.** Suppose a classical step takes t_c and a quantum step on a fault-tolerant machine takes t_q (logical gate time includes error-correction cycles, so t_q ≫ t_c). Classical cost: N·t_c. Quantum cost: √N·t_q. The quantum algorithm wins when N > (t_q/t_c)². With t_q/t_c \~ 10⁴–10⁶, N must exceed 10⁸–10¹², and total runtimes at the break-even scale may be days (Babbush et al., 2021, argue to focus on speedups beyond quadratic).

**Selection questions:** 1. What is the *input*? (Classical data of size N, an oracle, a Hamiltonian?) 2. What is the *output*? (A state, an expectation value, a sample, a full classical answer?) 3. What *type* of speedup is claimed, and under what assumptions? 4. What is the *resource cost* (qubits, depth, T-gates; Lesson 15.6)? 5. Is the problem *structured* so that classical algorithms already exploit the structure? 6. What is the *era*: NISQ (variational, shallow), early fault-tolerant, or large-scale fault-tolerant?

**Decision matrix**

| Algorithm | Speedup | Key assumption | Output | Era |
| --- | --- | --- | --- | --- |
| Shor | Superpolynomial | Modular exponentiation circuits | Classical factors | Large FT |
| Hamiltonian simulation | Exponential (vs generic classical) | Local/sparse H | State / observables | FT (limited NISQ demos) |
| Grover | Quadratic | Oracle access, unstructured | Marked item | FT for practical gain |
| Amplitude estimation | Quadratic | State prep A efficient | Number (probability) | FT; MLAE variants earlier |
| HHL | Exponential in N under caveats | Sparse A, small κ, state output | State / feature | FT |
| QAOA | Heuristic | Problem as Hamiltonian | Bitstrings | NISQ / early FT |
| VQE | Heuristic | Good ansatz, trainability | Energy estimate | NISQ / early FT |
| QML kernels / QNNs | Heuristic (some provable on constructed tasks) | Classical data loading, structure | Predictions | NISQ research |

> **Key idea:** A speedup claim is a *sentence with conditions*. Read the conditions before the headline.
> 
> **Common mistake:** Choosing an algorithm by speedup class alone and ignoring input/output costs and hardware era.

**Interactive demo: Decision matrix.** Learner answers six questions (input, output, structure, scale, era, budget), and the matrix filters and ranks candidate algorithms with the reasons for each exclusion.

**Guided lab: break-even calculator**

```python
import numpy as np

def breakeven(t_ratio, c=1.0, d=1.0):
    """Quantum cost = c*sqrt(N)*t_q, classical cost = d*N*t_c. Returns N where they are equal."""
    return (c * t_ratio / d) ** 2

for ratio in [1e2, 1e3, 1e4, 1e5, 1e6]:
    N = breakeven(ratio)
    t_classical = N * 1e-9                  # 1 ns per classical step
    print(f"t_q/t_c = {ratio:8.0e}: break-even N ≈ {N:9.2e}, classical time there ≈ {t_classical:9.2e} s")

# Extension: a cubic-vs-polynomial classical algorithm
def breakeven_general(t_ratio, classical_power, quantum_power):
    # solve N^classical_power = t_ratio * N^quantum_power
    return t_ratio ** (1 / (classical_power - quantum_power))

print("quartic speedup (N^2 vs N^0.5) at ratio 1e4:", f"{breakeven_general(1e4, 2, 0.5):.2e}")
```

Steps for the learner: 1. Fill in the table and explain why the break-even grows as the square of the clock-speed ratio. 2. Redo the calculation for a *quartic-root* speedup (N vs N^¼) and compare. 3. For three problems of your choice, complete the six selection questions and recommend an algorithm (or "none yet") with justification.

**Checkpoint quiz** 1. Why can a quadratic speedup fail to give practical advantage? → *Quantum logical steps are much slower, so break-even N can be astronomically large.* 2. Which speedup type is VQE? → *Heuristic.* 3. Which of the six questions did HHL's caveats concern? → *Input, output, and resource assumptions.* 4. Give one problem where a *structured* classical algorithm blocks a quantum claim. → *Many optimization or linear-algebra instances with exploitable structure (e.g., low rank, sparsity patterns).*

**AI tutor hooks** - "What should I use for my supply-chain optimization problem?" - "Is there any application with a clear exponential advantage today?" (discuss Hamiltonian simulation/chemistry and factoring honestly, including hardware timelines) - Hint tiers: (1) *Answer the six questions.* (2) *Check assumptions.* (3) *Worked decision.*

**Recap:** Separate proven, polynomial, and heuristic speedups; compute break-even with overheads; always list assumptions. Reading: Babbush et al., *Focus beyond quadratic speedups for error-corrected quantum advantage* (2021); Aaronson (2015); Bharti et al. (2022).

---

### M13 module assessment

**Module test (15–20 questions, ≥ 75%):** Trotter error and order, walk spreading, QAE scaling, HHL caveats, QSP/QSVT concepts, speedup classification and break-even reasoning.

**Auto-graded challenge (`c-m13-trotter-walk`):** (a) Submit `trotter_error(n, J, h, t, r, order)`; the hidden tests check values against exact evolution to 1e-8 and fitted slopes within ±0.2 of −1 and −2. (b) Submit `walk_sigma(T)` for the cycle/line walk; the grader checks σ(T) against the reference and the linear-vs-√T scaling comparison plot.

---

## M14. Noise, mitigation, and error correction

**Duration:** \~9 h · **Needs:** M3, M4 · **Outcome:** Simulate noise, mitigate it, and explain how error correction works. **Module challenge:** (1) Bell-state fidelity vs noise level; (2) a 3-qubit repetition code with injected errors; (3) zero-noise extrapolation on a small expectation value. **Conventions:** Qiskit + Aer for noisy simulation; NumPy for channels; Stim + PyMatching for the surface-code lab.

---

### Lesson 14.1: Noise sources

```yaml
id: m14-l1-noise-sources
module: M14
level: advanced
duration_min: 50
prerequisites: [m4-l2-qiskit, m1-l5-physical-qubits]
concept_tags: [t1, t2, gate-error, readout-error, crosstalk, calibration]
widgets: [CalibrationViewer]
backends: [numpy, aer]
```

**Objectives** - Define T1, T2, gate error, readout error, and crosstalk, and give typical orders of magnitude. - Compute the decoherence-limited fidelity of an idle or gate operation from T1, T2, and duration. - Read a backend's calibration data and identify its weakest qubits and links.

**Theory**

| Noise source | Physical meaning | Typical magnitude (superconducting; varies by device and over time) |
| --- | --- | --- |
| **T1** (relaxation) | Excited state | 1⟩ decays to |
| **T2** (dephasing) | Loss of relative phase between | 0⟩ and |
| **Single-qubit gate error** | Imperfect control pulses | \~10⁻⁴ to 10⁻³ |
| **Two-qubit gate error** | Harder interaction, longer duration | \~10⁻³ to 10⁻² |
| **Readout error** | Misclassifying 0/1 at measurement | \~1–5% |
| **Crosstalk** | Gates or measurements disturb neighbors | Device-specific |
| **Leakage** | State leaves the { | 0⟩, |

Other platforms (trapped ions, neutral atoms) have very different profiles: longer coherence, slower gates, and different dominant errors.

**Relationship:** 1/T2 = 1/(2T1) + 1/T_φ, where T_φ is the pure-dephasing time.

**Decoherence-limited fidelity** of an idle period of length t (average gate fidelity of the combined amplitude- and phase-damping channel):

F = (3 + e^{−t/T1} + 2e^{−t/T2}) / 6

so the error is approximately t/(6T1) + t/(3T2) for t ≪ T1, T2. A 300 ns gate on a qubit with T1 = 100 µs and T2 = 80 µs has decoherence error of order 10⁻³, which is comparable to the real single-qubit gate error, and the fraction is larger for slower two-qubit gates.

**Calibration data.** Providers publish per-qubit and per-link properties (T1, T2, readout error, gate error), refreshed regularly. Noise **drifts** over hours and days, so a transpilation or error model must use fresh data.

> **Key idea:** Circuit success is roughly the *product* of (1 − error) over all operations. A circuit with 100 two-qubit gates at 1% error each has success ≈ 0.99¹⁰⁰ ≈ 0.37 before readout error.
> 
> **Common mistake:** Using one global error rate for a device. Qubits and links differ by factors of 10, which is why layout selection matters (Lesson 15.1).

**Interactive demo: Calibration viewer.** A heat map of a chip layout colored by T1, T2, readout error, or two-qubit error per link. Learner picks the best 5-qubit line and sees its estimated circuit fidelity.

**Guided lab (1): decoherence-limited fidelity**

```python
import numpy as np

def idle_fidelity(t, T1, T2):
    return (3 + np.exp(-t / T1) + 2 * np.exp(-t / T2)) / 6

T1, T2 = 100e-6, 80e-6
for name, t in [("1q gate (35 ns)", 35e-9), ("2q gate (300 ns)", 300e-9), ("measurement (1 µs)", 1e-6)]:
    F = idle_fidelity(t, T1, T2)
    print(f"{name:20s} decoherence error ≈ {1 - F:.2e}")

# Circuit success estimate: product over gates
n_1q, n_2q, e1, e2, e_ro, n_meas = 200, 80, 3e-4, 5e-3, 2e-2, 5
success = (1 - e1) ** n_1q * (1 - e2) ** n_2q * (1 - e_ro) ** n_meas
print("estimated circuit success:", success)
```

**Guided lab (2): read calibration data from a fake backend (optional, needs `qiskit-ibm-runtime`)**

```python
from qiskit_ibm_runtime.fake_provider import FakeSherbrooke   # name depends on the installed release
backend = FakeSherbrooke()
props = backend.properties()
t1 = [props.t1(q) * 1e6 for q in range(backend.num_qubits)]
print("median T1 (µs):", sorted(t1)[len(t1) // 2], "| worst:", min(t1))
```

If the class is missing in your release, list available fake backends with `dir(qiskit_ibm_runtime.fake_provider)` and use another one.

Steps for the learner: 1. Compute the idle fidelity for T2 = T1 and for T2 = 2T1 and explain the difference. 2. Using lab (1), find the number of two-qubit gates at which estimated success drops below 50%. 3. From the fake backend, list the five worst qubits by readout error.

**Checkpoint quiz** 1. What does T1 describe? → *Energy relaxation from |1⟩ to |0⟩.* 2. What is the upper bound relating T2 and T1? → *T2 ≤ 2·T1.* 3. A circuit has 50 gates at 2% error each. Roughly what success probability? → *0.98⁵⁰ ≈ 0.36.* 4. Why does calibration data have a timestamp? → *Noise drifts, so stale numbers misrepresent the device.*

**AI tutor hooks** - "Which error dominates on current hardware?" - "Why are two-qubit gates so much worse?" - Hint tiers: (1) *Multiply per-gate fidelities.* (2) *Include readout.* (3) *Worked calculation.*

**Recap:** T1/T2, gate/readout error, crosstalk; success ≈ product of fidelities; noise drifts. Reading: Krantz et al., *A quantum engineer's guide to superconducting qubits* (2019); provider calibration documentation.

---

### Lesson 14.2: Density matrices and channels

```yaml
id: m14-l2-channels
module: M14
level: advanced
duration_min: 60
prerequisites: [m14-l1-noise-sources, m0-l3-matrices]
concept_tags: [density-matrix, purity, kraus, depolarizing, amplitude-damping]
widgets: [BlochBallShrinkage]
backends: [numpy]
```

**Objectives** - Describe mixed states with density matrices and compute purity and Bloch vectors. - Apply a quantum channel through Kraus operators. - Predict how depolarizing, amplitude-damping, and phase-damping channels deform the Bloch ball.

**Theory**

A **pure state** |ψ⟩ has density matrix ρ = |ψ⟩⟨ψ|. A **mixed state** is a probabilistic mixture ρ = Σ pᵢ|ψᵢ⟩⟨ψᵢ|, which is how a qubit that has interacted with an environment looks. Properties: ρ is Hermitian, positive semidefinite, Tr ρ = 1. **Purity** Tr(ρ²) = 1 for pure states and 1/2ⁿ for the maximally mixed state. For one qubit, ρ = (I + r·σ)/2 with Bloch vector r; mixed states lie *inside* the Bloch ball.

**Quantum channels.** A noisy operation is a completely positive trace-preserving (CPTP) map, written with **Kraus operators** {Kᵢ} with Σ Kᵢ†Kᵢ = I:

ρ → Σᵢ Kᵢ ρ Kᵢ†

| Channel | Kraus operators | Effect on Bloch vector (x, y, z) |
| --- | --- | --- |
| **Depolarizing(p)** (Pauli form) | √(1−p)·I, √(p/3)·X, √(p/3)·Y, √(p/3)·Z | Uniform shrink by (1 − 4p/3) |
| **Amplitude damping(γ)** | K₀ = \[\[1,0\],\[0,√(1−γ)\]\], K₁ = \[\[0,√γ\],\[0,0\]\] | x, y shrink by √(1−γ); z → γ + (1−γ)z (drifts toward |
| **Phase damping(λ)** | K₀ = diag(1, √(1−λ)), K₁ = diag(0, √λ) | x, y shrink by √(1−λ); z unchanged |

Amplitude damping models T1; phase damping models pure dephasing. Beware of conventions: some libraries define depolarizing with ρ → (1−λ)ρ + λ I/2 (shrink 1−λ); always read the docs.

> **Key idea:** Noise is *non-unitary*: it shrinks the Bloch ball and loses information to the environment. It can't be undone by any gate on the same qubit.
> 
> **Common mistake:** Confusing a classical probabilistic mixture with a superposition. Mixed states have no definite phase relationships.

**Interactive demo: Bloch-ball shrinkage.** Choose a channel and strength; a cloud of states on the sphere contracts to an ellipsoid (depolarizing: uniform; amplitude damping: squashed toward the north pole; phase damping: squeezed toward the z-axis).

**Guided lab: channels in NumPy**

```python
import numpy as np

I = np.eye(2); X = np.array([[0, 1], [1, 0]], complex)
Y = np.array([[0, -1j], [1j, 0]]); Z = np.diag([1, -1]).astype(complex)

def ket(v): v = np.array(v, complex); return v / np.linalg.norm(v)
def dm(v): v = ket(v); return np.outer(v, v.conj())
def bloch(rho): return np.real([np.trace(rho @ P) for P in (X, Y, Z)])
def purity(rho): return float(np.real(np.trace(rho @ rho)))
def apply(rho, kraus): return sum(K @ rho @ K.conj().T for K in kraus)

def depolarizing(p):
    return [np.sqrt(1 - p) * I, *[np.sqrt(p / 3) * P for P in (X, Y, Z)]]
def amp_damp(g):
    return [np.array([[1, 0], [0, np.sqrt(1 - g)]]), np.array([[0, np.sqrt(g)], [0, 0]])]
def phase_damp(l):
    return [np.diag([1, np.sqrt(1 - l)]), np.diag([0, np.sqrt(l)])]

plus, one = dm([1, 1]), dm([0, 1])
for name, ch in [("depolarizing p=0.3", depolarizing(0.3)),
                 ("amp damping g=0.3", amp_damp(0.3)),
                 ("phase damping l=0.3", phase_damp(0.3))]:
    for label, rho in [("|+>", plus), ("|1>", one)]:
        out = apply(rho, ch)
        print(f"{name:20s} {label}: Bloch = {np.round(bloch(out), 3)}, purity = {purity(out):.3f}")

# Completeness check: sum K†K = I
print(np.allclose(sum(K.conj().T @ K for K in depolarizing(0.3)), I))
```

Steps for the learner: 1. Verify depolarizing shrinks |+⟩'s Bloch vector from (1, 0, 0) to (1 − 4p/3, 0, 0) = (0.6, 0, 0). 2. Verify amplitude damping sends |1⟩ toward z = +1 and compute z after γ = 0.3. 3. Apply the same channel k times and show the shrinkage factors multiply. 4. Plot purity vs p for each channel on |+⟩.

**Checkpoint quiz** 1. What is the purity of a pure state? → *1.* 2. Where do mixed single-qubit states live on the Bloch picture? → *Inside the ball.* 3. Which channel models T1 decay? → *Amplitude damping.* 4. What condition must Kraus operators satisfy? → *Σ Kᵢ†Kᵢ = I (trace preservation).*

**AI tutor hooks** - "Why does noise make a state 'mixed' if only one qubit is physically present?" (entanglement with the environment) - "How are T1 and T2 connected to γ and λ?" (γ = 1 − e^{−t/T1}; combined dephasing relation) - Hint tiers: (1) *Compute ρ after each Kraus operator.* (2) *Take the Bloch components.* (3) *Worked table.*

**Recap:** ρ describes mixed states; channels act via Kraus operators; depolarizing, amplitude damping, phase damping are the standard models. Reading: Nielsen & Chuang, ch. 8; Preskill, lecture notes ch. 3.

---

### Lesson 14.3: Noisy simulation

```yaml
id: m14-l3-noisy-simulation
module: M14
level: advanced
duration_min: 55
prerequisites: [m14-l2-channels, m4-l6-simulation]
concept_tags: [noise-model, aer, fidelity, readout-error]
widgets: [NoiseLevelSlider]
backends: [aer, cirq, pennylane]
```

**Objectives** - Build a noise model in Qiskit Aer (gate depolarizing + readout error) and run circuits through it. - Compute state fidelity and total variation distance between noisy and ideal results. - Reproduce the same noise in Cirq and PennyLane.

**Theory**

A **noise model** attaches error channels to specific gates and to measurement. Typical recipe: - 1-qubit depolarizing error after each 1-qubit gate, - 2-qubit depolarizing error after each two-qubit gate, - a **readout error** (confusion matrix \[\[1−r₀, r₀\], \[r₁, 1−r₁\]\]), - optionally thermal relaxation per gate duration from T1, T2.

**Simulation methods.** Statevector simulation can't represent mixed states. Use a **density-matrix** simulator (memory 4ⁿ) or a **trajectory** (Monte-Carlo wavefunction) simulator, which samples noisy pure-state runs.

**Metrics** - **State fidelity** F(ρ, |ψ⟩) = ⟨ψ|ρ|ψ⟩ for pure target |ψ⟩. - **Total variation distance** between measured and ideal output distributions: TVD = ½ Σ |pᵢ − qᵢ|. - For samples, include statistical error in the comparison.

**Sanity check.** For a Bell state made with H then CNOT, with 2-qubit depolarizing parameter λ on the CNOT (ρ → (1−λ)ρ + λI/4) and no other errors, fidelity is exactly 1 − 3λ/4.

> **Key idea:** A noise model is a *hypothesis* about the device. Validate it by checking that simple benchmark circuits (Bell, GHZ, randomized benchmarking) behave like the hardware before trusting predictions about complex circuits.
> 
> **Common mistake:** Putting readout error in a noise model and then computing fidelity from the density matrix, which never sees readout error. Readout affects counts only.

**Interactive demo: Noise-level slider.** A Bell-state circuit with sliders for gate error and readout error; live histogram vs ideal, with fidelity and TVD readouts.

**Guided lab (Qiskit Aer)**

```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Statevector, state_fidelity
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError

qc0 = QuantumCircuit(2); qc0.h(0); qc0.cx(0, 1)
bell = Statevector(qc0)                      # ideal Bell state

def make_noise(p1, p2, r):
    nm = NoiseModel()
    nm.add_all_qubit_quantum_error(depolarizing_error(p1, 1), ["h"])
    nm.add_all_qubit_quantum_error(depolarizing_error(p2, 2), ["cx"])
    nm.add_all_qubit_readout_error(ReadoutError([[1 - r, r], [r, 1 - r]]))
    return nm

def bell_fidelity(p1, p2):
    sim = AerSimulator(noise_model=make_noise(p1, p2, 0.0), method="density_matrix")
    qc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1); qc.save_density_matrix()
    rho = sim.run(transpile(qc, sim, optimization_level=0)).result().data(0)["density_matrix"]
    return state_fidelity(rho, bell)

for p2 in [0.0, 0.01, 0.03, 0.1]:
    print(f"p2 = {p2:5.2f}: F = {bell_fidelity(0.0, p2):.4f}  (theory 1 - 0.75*p2 = {1 - 0.75*p2:.4f})")

# Shot-based distribution with readout error
sim = AerSimulator(noise_model=make_noise(0.001, 0.02, 0.03))
qc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1); qc.measure_all()
counts = sim.run(transpile(qc, sim, optimization_level=0), shots=20000).result().get_counts()
ideal = {"00": 0.5, "11": 0.5}
probs = {k: v / 20000 for k, v in counts.items()}
tvd = 0.5 * sum(abs(probs.get(k, 0) - ideal.get(k, 0)) for k in set(probs) | set(ideal))
print("counts:", counts, "| TVD:", round(tvd, 4))
```

**The same idea in other SDKs**

```python
# Cirq
import cirq
q = cirq.LineQubit.range(2)
circuit = cirq.Circuit(cirq.H(q[0]), cirq.CNOT(q[0], q[1]))
noisy = circuit.with_noise(cirq.depolarize(0.01))
rho = cirq.DensityMatrixSimulator().simulate(noisy).final_density_matrix

# PennyLane
import pennylane as qml
dev = qml.device("default.mixed", wires=2)
@qml.qnode(dev)
def noisy_bell(p):
    qml.Hadamard(0); qml.DepolarizingChannel(p, wires=0)
    qml.CNOT([0, 1]); qml.DepolarizingChannel(p, wires=0); qml.DepolarizingChannel(p, wires=1)
    return qml.state()
```

Steps for the learner: 1. Confirm the 1 − 0.75·p₂ check. Explain any deviation when p₁ > 0. 2. Add readout error r = 0.05 and quantify its effect on TVD. 3. Sweep p₂ and plot fidelity and TVD; fit a straight line. 4. Repeat the Bell experiment in Cirq and compare to Aer at equal noise strength (watch the depolarizing conventions!).

**Checkpoint quiz** 1. Why can't a statevector simulator model noise directly? → *Noise produces mixed states, which need density matrices or trajectories.* 2. What does readout error affect? → *Measured counts only, not the underlying density matrix.* 3. What is the Bell fidelity after a CNOT with 2-qubit depolarizing parameter λ (and no other error)? → *1 − 3λ/4.* 4. What is total variation distance? → *½ Σ |pᵢ − qᵢ| between distributions.*

**AI tutor hooks** - "My noisy fidelity doesn't match the formula." - "How do I build a noise model from a real backend?" (`NoiseModel.from_backend`) - Hint tiers: (1) *Check the depolarizing convention.* (2) *Check which gates have noise attached.* (3) *Worked example.*

**Recap:** Attach channels to gates and measurement; use density-matrix simulation; compare with fidelity and TVD; validate on simple circuits. Reading: Qiskit Aer noise documentation; Cirq noise guide.

---

### Lesson 14.4: Error mitigation

```yaml
id: m14-l4-mitigation
module: M14
level: advanced
duration_min: 60
prerequisites: [m14-l3-noisy-simulation]
concept_tags: [readout-mitigation, zne, pec, dynamical-decoupling]
widgets: [BeforeAfterPlot]
backends: [aer]
```

**Objectives** - Distinguish error *mitigation* (post-processing, sampling overhead) from error *correction* (encoding). - Implement readout-error correction and zero-noise extrapolation (ZNE). - Describe probabilistic error cancellation (PEC) and dynamical decoupling and their costs.

**Theory**

Mitigation reduces the *bias* of expectation values on NISQ devices without extra qubits, by running more or modified circuits and combining results classically. The price is **sampling overhead**, usually exponential in circuit size or error rate, so mitigation scales only to modest circuits.

| Technique | Idea | Cost / limit |
| --- | --- | --- |
| **Readout correction** | Measure the confusion matrix A (prepare each basis state, measure); correct p_ideal ≈ A⁻¹ p_noisy | 2ⁿ calibration circuits for full matrix (tensored/M3 methods scale better) |
| **ZNE** | Run the circuit at amplified noise levels (e.g., gate folding G → G G† G, scale factors 1, 3, 5), then extrapolate the observable to zero noise | Extrapolation bias; amplified circuits are deeper and noisier |
| **PEC** | Express the ideal gate as a *quasi-probability* mixture of noisy implementable operations; sample and reweight | Needs a well-characterized noise model; variance ∝ γ² per gate, exponential in gate count |
| **Dynamical decoupling (DD)** | Insert pulse sequences (e.g., X–X) on idle qubits to refocus dephasing | Works on idle periods only; needs hardware pulse control |
| **Symmetry / post-selection** | Discard shots violating a known conserved quantity | Throws away data |

**ZNE details.** Fold each noisy gate (here CNOT) to G·G†·G; the unitary is unchanged but noise accumulates roughly 3×. Measure ⟨O⟩ at noise factors λ = 1, 3, 5. Fit a model (linear, Richardson/polynomial, exponential) and read off its value at λ = 0. With three points, a degree-2 polynomial fits exactly (Richardson).

> **Key idea:** Mitigation trades *shots* for *accuracy*. It lowers bias but raises variance. Always report error bars on mitigated numbers.
> 
> **Common mistake:** Applying ZNE with a wrong noise-scaling assumption (e.g., the noise isn't gate-proportional) and trusting the extrapolated value without a sanity check on a known circuit.

**Interactive demo: Before/after plot.** An expectation value vs noise factor with fits (linear, Richardson, exponential), the extrapolated zero-noise value, the ideal value, and the variance cost.

**Guided lab (1): ZNE for ⟨ZZ⟩ on a Bell circuit**

```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import SparsePauliOp
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

nm = NoiseModel()
nm.add_all_qubit_quantum_error(depolarizing_error(0.03, 2), ["cx"])
sim = AerSimulator(noise_model=nm, method="density_matrix")

def noisy_zz(k):
    """CNOT folded so it runs 2k+1 times (noise factor 2k+1); ideal unitary unchanged."""
    qc = QuantumCircuit(2); qc.h(0)
    for _ in range(2 * k + 1):
        qc.cx(0, 1)
    qc.save_expectation_value(SparsePauliOp("ZZ"), [0, 1])
    return float(sim.run(transpile(qc, sim, optimization_level=0)).result().data(0)["expectation_value"])

factors = np.array([1, 3, 5])
vals = np.array([noisy_zz(k) for k in [0, 1, 2]])
print("noisy values at factors 1,3,5:", vals, "(ideal = 1)")

lin = np.polyval(np.polyfit(factors[:2], vals[:2], 1), 0)             # linear, first two points
rich = np.polyval(np.polyfit(factors, vals, 2), 0)                    # Richardson (degree 2)
expo = np.exp(np.polyval(np.polyfit(factors, np.log(vals), 1), 0))    # exponential fit
print(f"linear: {lin:.4f} | Richardson: {rich:.4f} | exponential: {expo:.4f}")
```

For this noise model ⟨ZZ⟩ = (1 − λ)^{noise factor} exactly, so the exponential fit should recover ≈ 1.

**Guided lab (2): readout correction (single qubit, by hand)**

```python
import numpy as np
r0, r1 = 0.02, 0.06                                   # P(read 1 | prepared 0), P(read 0 | prepared 1)
A = np.array([[1 - r0, r1], [r0, 1 - r1]])            # columns = prepared state
p_ideal = np.array([0.7, 0.3])
p_noisy = A @ p_ideal
p_mitigated = np.linalg.solve(A, p_noisy)
print("noisy:", p_noisy, "-> mitigated:", p_mitigated)

rng = np.random.default_rng(0)
shots = 2000
counts = rng.multinomial(shots, p_noisy)
print("from shots:", np.linalg.solve(A, counts / shots))   # may leave [0,1] due to sampling noise
```

Steps for the learner: 1. Run ZNE and compare the three extrapolations with the ideal value of 1. 2. Re-run with `shots`-based noise (use `save_expectation_value` replaced by measuring ZZ with finite shots) and compute the error bar of the extrapolated value. Observe the variance amplification. 3. In lab (2), repeat 200 times and show that the mitigated estimator is unbiased but noisier. 4. Explain why PEC would need the *exact* noise model.

**Checkpoint quiz** 1. How does gate folding amplify noise without changing the ideal circuit? → *Replacing G with G G† G keeps the unitary but triples the noisy operations.* 2. What does ZNE extrapolate? → *An observable measured at several noise levels, back to zero noise.* 3. What is the main cost of PEC? → *Sampling overhead growing exponentially with the number of noisy gates.* 4. Does mitigation require extra qubits? → *No, but it needs extra shots/circuits.*

**AI tutor hooks** - "Which extrapolation should I use?" - "Can I mitigate a 100-qubit circuit?" (overhead; recent probabilistic and tensor-network-based schemes extend range but with costs) - Hint tiers: (1) *Compare fits to the known answer.* (2) *Check variance.* (3) *Worked result.*

**Recap:** Mitigation = classical post-processing with extra shots; ZNE, PEC, readout correction, DD; bias vs variance. Reading: Temme, Bravyi & Gambetta, *Error mitigation for short-depth quantum circuits* (2017); Cai et al., *Quantum error mitigation* (Rev. Mod. Phys., 2023).

---

### Lesson 14.5: Error-correcting codes

```yaml
id: m14-l5-codes
module: M14
level: advanced
duration_min: 65
prerequisites: [m14-l2-channels, m3-l5-reversible-logic]
concept_tags: [bit-flip, phase-flip, shor-code, syndrome]
widgets: [InjectAndCorrectSimulator]
backends: [aer]
```

**Objectives** - Encode a logical qubit in the 3-qubit bit-flip code and correct a single X error with syndrome measurement. - Derive the phase-flip code and the 9-qubit Shor code. - Explain why measuring syndromes does not collapse the encoded state.

**Theory**

**No-cloning forbids copying**, so quantum codes encode *entanglement* instead of repeating the state.

**3-qubit bit-flip code.** |0⟩\_L = |000⟩, |1⟩\_L = |111⟩, so α|0⟩ + β|1⟩ → α|000⟩ + β|111⟩ using two CNOTs. A bit-flip (X) error on one qubit takes the state out of the code space. **Syndrome measurement** checks the parities Z₀Z₁ and Z₁Z₂ using two ancillas:

| Error | s₁ (Z₀Z₁) | s₂ (Z₁Z₂) |
| --- | --- | --- |
| none | 0 | 0 |
| X on q0 | 1 | 0 |
| X on q1 | 1 | 1 |
| X on q2 | 0 | 1 |

The syndrome identifies the error *without revealing α or β*, because it measures parities, not individual qubit values. Apply the corresponding X to fix it.

**Logical error rate.** If each qubit flips independently with probability p, the code fails when ≥ 2 qubits flip: p_L = 3p²(1−p) + p³ = 3p² − 2p³. This is better than p whenever p \< 1/2.

**Phase-flip code.** Phase (Z) errors become bit flips in the Hadamard basis: encode with |+⟩/|−⟩ instead of |0⟩/|1⟩ (apply H to each qubit of the bit-flip code).

**Shor 9-qubit code.** Concatenate: encode in the phase-flip code (3 qubits), then encode each of those qubits in a bit-flip code (3 qubits each). It corrects an arbitrary single-qubit error because any error can be expanded in {I, X, Y, Z} and Y = iXZ (error digitization: syndrome measurement projects onto one Pauli error).

> **Key idea:** Syndromes measure *which error happened*, never *what the state is*. That is why error correction can run indefinitely on an unknown quantum state.
> 
> **Common mistake:** Believing a code corrects errors that occur *during* syndrome extraction. Fault-tolerant design (Lesson 14.6) is needed so a single faulty gate doesn't spread into multiple data errors.

**Interactive demo: Inject-and-correct simulator.** Learner selects an error type and qubit, watches the syndrome bits light up, and applies the correction. A "double error" button shows the code failing.

**Guided lab: 3-qubit repetition code in Qiskit**

```python
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, transpile
from qiskit_aer import AerSimulator

sim = AerSimulator()

def run_rep_code(err_qubit, shots=200):
    q = QuantumRegister(3, "q"); a = QuantumRegister(2, "a"); c = ClassicalRegister(1, "c")
    qc = QuantumCircuit(q, a, c)
    qc.x(q[0])                                       # logical |1> before encoding
    qc.cx(q[0], q[1]); qc.cx(q[0], q[2])             # encode: |1> -> |111>
    if err_qubit is not None:
        qc.x(q[err_qubit])                           # inject a bit-flip error
    qc.cx(q[0], a[0]); qc.cx(q[1], a[0])             # s1 = parity(q0, q1)
    qc.cx(q[1], a[1]); qc.cx(q[2], a[1])             # s2 = parity(q1, q2)
    # coherent correction (deferred measurement):
    qc.x(a[1]); qc.ccx(a[0], a[1], q[0]); qc.x(a[1])  # syndrome (1,0) -> fix q0
    qc.ccx(a[0], a[1], q[1])                           # syndrome (1,1) -> fix q1
    qc.x(a[0]); qc.ccx(a[0], a[1], q[2]); qc.x(a[0])  # syndrome (0,1) -> fix q2
    qc.cx(q[0], q[1]); qc.cx(q[0], q[2])             # decode
    qc.measure(q[0], c[0])
    return sim.run(transpile(qc, sim), shots=shots).result().get_counts()

for e in [None, 0, 1, 2]:
    print("error on qubit", e, "->", run_rep_code(e))      # expect {'1': 200} each time
```

**Shor-code encoder (circuit skeleton)**

```python
def shor_encode(qc):
    qc.cx(0, 3); qc.cx(0, 6)                        # spread across 3 blocks
    for b in (0, 3, 6):
        qc.h(b)                                     # phase-flip layer
        qc.cx(b, b + 1); qc.cx(b, b + 2)            # bit-flip inner code
```

Steps for the learner: 1. Run the lab and verify logical |1⟩ is recovered for all single X errors. 2. Add a second injected error on another qubit and show that the code fails. 3. Monte-Carlo the code with independent flip probability p (in NumPy: sample three flips, majority vote) and plot the logical error rate vs p against 3p² − 2p³ and the line y = p. 4. Modify the code to protect against Z errors by conjugating with H, and verify by injecting Z.

**Checkpoint quiz** 1. Why can't we just copy a qubit three times? → *No-cloning theorem.* 2. What do the syndrome bits reveal? → *Which qubit (if any) flipped, not the logical state.* 3. What is the logical error rate of the 3-qubit code for flip probability p? → *3p² − 2p³.* 4. How does the Shor code handle Y errors? → *Y = iXZ; the bit-flip and phase-flip layers correct the X and Z parts separately.*

**AI tutor hooks** - "Why isn't measuring the parity a measurement that collapses my state?" - "What is the smallest code that corrects any single-qubit error?" (the 5-qubit \[\[5,1,3\]\] code) - Hint tiers: (1) *List syndromes for each error.* (2) *Map syndrome → correction.* (3) *Full circuit.*

**Recap:** Encode with entanglement, measure parities, correct; p_L ≈ 3p²; Shor code handles all single-qubit errors. Reading: Nielsen & Chuang, ch. 10; Shor, *Scheme for reducing decoherence in quantum computer memory* (1995).

---

### Lesson 14.6: Stabilizers and the surface code

```yaml
id: m14-l6-surface-code
module: M14
level: advanced
duration_min: 65
prerequisites: [m14-l5-codes]
concept_tags: [stabilizer, surface-code, threshold, fault-tolerance, magic-states]
widgets: [SurfaceCodeLatticeViewer]
backends: [stim]
```

**Objectives** - Use the stabilizer formalism to describe states and codes. - Explain the surface code's structure, distance, threshold, and logical error scaling. - Estimate logical error rates by simulating a small surface code with Stim and decoding with minimum-weight perfect matching.

**Theory**

**Stabilizer formalism.** A stabilizer state is the unique +1 eigenstate of a group of commuting Pauli operators. Example: the Bell state is stabilized by XX and ZZ. A **stabilizer code** \[\[n, k, d\]\] encodes k logical qubits in n physical qubits with distance d (corrects ⌊(d−1)/2⌋ arbitrary errors). The code space is the joint +1 eigenspace of the stabilizer generators; measuring them gives the syndrome. **Gottesman–Knill:** circuits of Clifford gates (H, S, CNOT) on stabilizer states are efficiently classically simulable (Lesson 15.5).

**Surface code.** Data qubits sit on a 2D lattice with two kinds of stabilizers: X-type and Z-type plaquette checks on 4 neighboring qubits (2 on the boundary). Properties: - Only **nearest-neighbor** interactions on a 2D grid. - A distance-d rotated surface code uses d² data qubits (plus \~d² − 1 measurement qubits). - Errors form chains whose endpoints are flagged by syndromes. A **decoder** (e.g., minimum-weight perfect matching) infers the likeliest error. - **Threshold:** below a critical physical error rate p_th (around 1% for circuit-level noise with good decoders), increasing d suppresses the logical error rate exponentially: p_L ≈ A·(p/p_th)^{⌊(d+1)/2⌋}. Above threshold, bigger codes make things worse. - In 2024 a superconducting experiment (Google Quantum AI) demonstrated logical error suppression with growing distance up to d = 7, an important "below threshold" milestone.

**Universality.** Transversal Clifford-like operations and lattice surgery handle Clifford gates; non-Clifford gates (T) need **magic-state distillation** or cultivation, which dominates the resource cost (Lesson 15.6). The Eastin–Knill theorem forbids a code from having a universal set of transversal gates.

> **Key idea:** Error correction is a *threshold phenomenon*. Below p_th, adding qubits buys exponential protection; above it, adding qubits hurts.
> 
> **Common mistake:** Quoting "1% threshold" as the requirement for useful computation. Useful algorithms need p_L ≪ 10⁻¹⁰, so the physical error must be well below threshold, or distances must be large.

**Interactive demo: Surface-code lattice viewer.** A d × d lattice with data qubits and X/Z plaquettes. Click qubits to inject errors, watch syndromes appear, and run a matching decoder step by step.

**Guided lab (1): stabilizers by hand**

```python
import numpy as np
X = np.array([[0, 1], [1, 0]]); Z = np.diag([1, -1]); I = np.eye(2)
bell = np.array([1, 0, 0, 1]) / np.sqrt(2)
for name, P in [("XX", np.kron(X, X)), ("ZZ", np.kron(Z, Z)), ("ZI", np.kron(Z, I))]:
    print(name, "expectation on Bell:", bell @ P @ bell)      # XX: +1, ZZ: +1, ZI: 0
print("XX and ZZ commute:", np.allclose(np.kron(X, X) @ np.kron(Z, Z), np.kron(Z, Z) @ np.kron(X, X)))
```

**Guided lab (2): surface-code memory with Stim and PyMatching** (`pip install stim pymatching`)

```python
import numpy as np, stim, pymatching

def logical_error_rate(d, p, shots=20000):
    circuit = stim.Circuit.generated(
        "surface_code:rotated_memory_z", rounds=d, distance=d,
        after_clifford_depolarization=p, after_reset_flip_probability=p,
        before_measure_flip_probability=p, before_round_data_depolarization=p)
    dem = circuit.detector_error_model(decompose_errors=True)
    matcher = pymatching.Matching.from_detector_error_model(dem)
    dets, obs = circuit.compile_detector_sampler().sample(shots, separate_observables=True)
    pred = matcher.decode_batch(dets)
    return np.mean(np.any(pred != obs, axis=1))

for p in [0.002, 0.005, 0.01, 0.02]:
    row = [logical_error_rate(d, p) for d in (3, 5, 7)]
    print(f"p = {p:5.3f}: d=3 {row[0]:.4f} | d=5 {row[1]:.4f} | d=7 {row[2]:.4f}")
```

Steps for the learner: 1. Find where the curves for d = 3, 5, 7 cross. That crossing estimates the threshold for this noise model. 2. Below threshold, fit log p_L vs d and extract the suppression factor Λ = p_L(d)/p_L(d+2). 3. Compare data-qubit counts at each distance and make a table of overhead vs logical error rate. 4. Write a short paragraph: how large a distance is needed for p_L = 10⁻¹² at p = 10⁻³ under your fit?

**Checkpoint quiz** 1. What stabilizes the Bell state? → *XX and ZZ.* 2. What does the code distance d control? → *How many errors it corrects (⌊(d−1)/2⌋) and the exponent of logical error suppression.* 3. What happens above the threshold? → *Larger codes perform worse; correction fails to help.* 4. Why are T gates expensive in the surface code? → *They aren't transversal/Clifford, so they require magic-state distillation.*

**AI tutor hooks** - "How does matching decode errors?" - "Why do we need 2D nearest-neighbor connectivity?" - Hint tiers: (1) *Look at where the curves cross.* (2) *Fit the exponent.* (3) *Worked overhead table.*

**Recap:** Stabilizers define codes; the surface code needs only local 2D interactions; below threshold, distance gives exponential suppression; T gates need magic states. Reading: Fowler et al., *Surface codes: Towards practical large-scale quantum computation* (2012); Gidney, *Stim: a fast stabilizer circuit simulator* (2021); Google Quantum AI, *Quantum error correction below the surface code threshold* (2024).

---

### M14 module assessment

**Module test (15–20 questions, ≥ 75%):** noise parameters and fidelity estimates, channels and Kraus operators, noise-model construction, mitigation tradeoffs, syndrome logic, stabilizers and thresholds.

**Auto-graded challenge (`c-m14-noise-suite`):** 1. `bell_fidelity_curve(p2_values)` returns Bell fidelity for each two-qubit error rate; tests compare to 1 − 3p₂/4 within 1e-3 (when p₁ = 0). 2. `repetition_code(err)` returns the recovered logical bit for injected single X errors; tests check all four cases and that two errors fail. 3. `zne_estimate(circuit_factory, factors)` returns an extrapolated expectation value; tests require error smaller than the unmitigated error on the hidden noisy backend, and a reported error bar.

---

## M15. Compilation, hardware, and scaling

**Duration:** \~6 h · **Needs:** M8, M14 · **Outcome:** Optimize circuits for devices, run on hardware, and know the limits of simulation. **Module challenge:** Transpile a QFT circuit for linear and grid coupling maps and report the depth and two-qubit-gate changes. A hardware run is optional. **Note on tooling:** Provider SDKs change quickly. Labs pin the *concepts* and show current-style code; learners should check the provider's documentation for the exact release they install.

---

### Lesson 15.1: Transpilation

```yaml
id: m15-l1-transpilation
module: M15
level: advanced
duration_min: 55
prerequisites: [m8-l2-qft, m14-l1-noise-sources]
concept_tags: [transpilation, coupling-map, routing, native-gates, swap-overhead]
widgets: [CouplingMapViewer]
backends: [aer]
```

**Objectives** - Name the stages of transpilation and explain what each one changes. - Measure the cost of limited connectivity (SWAP overhead) on depth and two-qubit gate count. - Choose optimization levels and seeds sensibly, given that routing is heuristic.

**Theory**

Algorithms are written with abstract gates between any pair of qubits. Real devices support only a **native gate set** and only certain **qubit pairs** (the coupling map). A **transpiler** converts one into the other. Typical stages:

1. **Init / unroll:** decompose high-level gates (multi-controlled gates, QFT blocks) into simpler ones.
2. **Layout:** choose which physical qubit hosts each virtual qubit (ideally the least noisy region).
3. **Routing:** insert SWAP gates so that every two-qubit gate acts on connected qubits.
4. **Translation:** rewrite gates in the device's basis (e.g., {rz, sx, x, cx} or {rz, sx, x, ecr/cz}).
5. **Optimization:** cancel and merge gates (Lesson 15.2).
6. **Scheduling:** timing, delays, dynamical decoupling insertion.

**SWAP overhead.** One SWAP costs three CNOTs. A gate between qubits at distance k on a line needs about k − 1 SWAPs (to bring them adjacent). The QFT on n qubits has all-to-all controlled-phase gates, so a line topology pays heavily, and a 2D grid pays less.

**Routing is heuristic** (finding the optimal routing is NP-hard). Results vary by random seed, so run several seeds and keep the best. Higher optimization levels cost compile time but usually reduce gate counts.

> **Key idea:** Connectivity is a *resource*. Algorithms with all-to-all interactions pay for sparse hardware in depth, which converts directly into error (Lesson 14.1).
> 
> **Common mistake:** Comparing circuit depth before transpilation across devices. Only the transpiled circuit reflects the real cost.

**Interactive demo: Coupling-map viewer.** Learner picks a device topology (line, ring, grid, heavy-hex) and a circuit; the viewer highlights routed SWAPs and reports depth, CNOT count, and estimated fidelity from error rates.

**Guided lab: QFT on line vs grid (Qiskit)**

```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.transpiler import CouplingMap

def qft_circuit(n):
    qc = QuantumCircuit(n)
    for j in range(n - 1, -1, -1):
        qc.h(j)
        for k in range(j - 1, -1, -1):
            qc.cp(np.pi / 2 ** (j - k), k, j)
    for i in range(n // 2):
        qc.swap(i, n - 1 - i)
    return qc

n = 6
qc = qft_circuit(n)
basis = ["rz", "sx", "x", "cx"]
maps = {"all-to-all": None, "line": CouplingMap.from_line(n), "2x3 grid": CouplingMap.from_grid(2, 3)}

def stats(tqc):
    ops = tqc.count_ops()
    return tqc.depth(), ops.get("cx", 0)

for name, cm in maps.items():
    best = None
    for seed in range(10):
        t = transpile(qc, coupling_map=cm, basis_gates=basis, optimization_level=2, seed_transpiler=seed)
        s = stats(t)
        if best is None or s[1] < best[1]:
            best = s
    print(f"{name:11s}: depth = {best[0]:4d}, CX count = {best[1]:4d}")

for level in range(4):
    t = transpile(qc, coupling_map=maps["line"], basis_gates=basis, optimization_level=level, seed_transpiler=7)
    print(f"line, optimization_level={level}: depth/CX = {stats(t)}")
```

Steps for the learner: 1. Fill a table of depth and CX count for the three connectivities. Quantify the overhead of the line vs all-to-all. 2. Plot CX count vs optimization level and seed spread (min/median/max over 20 seeds). 3. Estimate circuit fidelity for the line version assuming a 1% CX error and compare with all-to-all. 4. Extend to n = 8 and describe how the line overhead scales.

**Checkpoint quiz** 1. How many CNOTs is one SWAP? → *Three.* 2. Why can routing give different results with different seeds? → *Heuristic algorithms with random tie-breaking and initial layouts.* 3. Which stage chooses physical qubits? → *Layout.* 4. Why is QFT costly on a line? → *All-to-all controlled-phase gates require many SWAPs.*

**AI tutor hooks** - "Why is my transpiled depth 10× my original?" - "How do I pick the initial layout manually?" (via `initial_layout` using calibration data) - Hint tiers: (1) *Count two-qubit gates before/after.* (2) *Check coupling distances.* (3) *Worked comparison.*

**Recap:** Layout → routing → translation → optimization; SWAPs cost 3 CNOTs; use several seeds. Reading: Qiskit transpiler documentation; Li, Ding & Xie, *Tackling the qubit mapping problem for NISQ-era quantum devices* (2019).

---

### Lesson 15.2: Circuit optimization

```yaml
id: m15-l2-circuit-optimization
module: M15
level: advanced
duration_min: 50
prerequisites: [m15-l1-transpilation]
concept_tags: [gate-cancellation, commutation, depth-reduction, t-count]
widgets: [BeforeAfterCircuitDiff]
backends: [aer]
```

**Objectives** - Apply gate cancellation, commutation, and single-qubit merging and measure the savings. - Explain why two-qubit-gate count and T-count are the key cost metrics. - Count T gates in a standard Toffoli decomposition and reason about T-count reduction.

**Theory**

**Local optimizations** - **Cancellation:** adjacent inverse pairs vanish (H·H = I, CX·CX = I, T·T† = I). - **Merging:** consecutive single-qubit gates fuse into one rotation (decomposed into a native U-gate or rz–sx–rz). - **Commutation:** gates that commute can be moved past each other to expose cancellations. Example: Rz on the *control* of a CNOT commutes with it; X on the *target* does too. - **Two-qubit resynthesis:** any two-qubit unitary can be implemented with at most 3 CNOTs (KAK decomposition), often fewer. Blocks of gates on a qubit pair can be collapsed and re-synthesized.

**Which metric matters?**

| Setting | Dominant cost | Reason |
| --- | --- | --- |
| NISQ hardware | Two-qubit gate count and depth | Highest error rates, plus decoherence over depth |
| Fault-tolerant (surface code) | **T-count** (and T-depth) | Clifford gates are cheap; T gates need magic states |

**T-count reduction.** Phase-polynomial methods, ZX-calculus rewrite rules, and optimal synthesis algorithms reduce the number of T gates. Example: the standard Toffoli decomposition uses 7 T/T† gates; ancilla-assisted and measurement-based variants lower the count in specific contexts.

> **Key idea:** "Optimize" depends on the *target*: minimize CNOTs for NISQ, T gates for fault-tolerant machines. These goals can conflict.
> 
> **Common mistake:** Trusting that higher optimization levels never hurt. Always verify that the optimized circuit is equivalent (unitary or statevector comparison on small cases).

**Interactive demo: Before/after circuit diff.** Side-by-side circuits with removed gates shown in red and merged gates in green, with a metrics bar (depth, 2q count, T-count).

**Guided lab: optimize and verify**

```python
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Operator
from qiskit.transpiler import PassManager
from qiskit.transpiler.passes import CommutativeCancellation

# 1. A deliberately redundant circuit
qc = QuantumCircuit(2)
qc.h(0); qc.h(0)                          # cancels
qc.cx(0, 1); qc.rz(0.3, 0); qc.rz(0.4, 0); qc.cx(0, 1)   # rz on control commutes with cx
qc.t(1); qc.tdg(1)                        # cancels
print("before:", dict(qc.count_ops()), "depth", qc.depth())

opt = PassManager([CommutativeCancellation()]).run(qc)
print("commutative cancellation:", dict(opt.count_ops()), "depth", opt.depth())

full = transpile(qc, basis_gates=["rz", "sx", "x", "cx"], optimization_level=3)
print("optimization_level=3:", dict(full.count_ops()), "depth", full.depth())

# 2. Verify equivalence (up to global phase)
print("equivalent:", Operator(qc).equiv(Operator(full)))

# 3. T-count of a Toffoli
tof = QuantumCircuit(3); tof.ccx(0, 1, 2)
clifford_t = transpile(tof, basis_gates=["h", "t", "tdg", "cx"], optimization_level=0)
ops = clifford_t.count_ops()
print("Toffoli in Clifford+T:", dict(ops), "| T-count =", ops.get("t", 0) + ops.get("tdg", 0))
```

Steps for the learner: 1. Run it and record which optimizations removed which gates. 2. Build your own redundant circuit with at least five avoidable gates and measure the reduction. 3. Confirm every optimization with `Operator.equiv` (global phase is physically irrelevant). 4. Count the T-count of a controlled-controlled-Z and of two chained Toffolis. Discuss how you would reduce it.

**Checkpoint quiz** 1. Why does Rz on a CNOT's control commute with the CNOT? → *Both are diagonal in the control qubit's Z basis.* 2. What is the maximum CNOTs needed for any two-qubit unitary? → *Three.* 3. Which metric dominates fault-tolerant cost? → *T-count (and T-depth).* 4. How should you validate an optimization? → *Compare unitaries/statevectors on small instances (up to global phase).*

**AI tutor hooks** - "Why did level 3 give a worse circuit than level 2 for me?" - "What is the ZX calculus?" (graphical rewriting calculus for optimizing circuits) - Hint tiers: (1) *List commuting pairs.* (2) *Run the pass alone.* (3) *Worked reduction.*

**Recap:** Cancel, merge, commute, resynthesize; NISQ cares about CNOTs, fault-tolerance about T gates; always verify equivalence. Reading: Amy, Maslov & Mosca, *Polynomial-time T-depth optimization of Clifford+T circuits via matroid partitioning* (2014); Kissinger & van de Wetering, *Reducing T-count with the ZX-calculus* (2020).

---

### Lesson 15.3: Hardware access

```yaml
id: m15-l3-hardware-access
module: M15
level: advanced
duration_min: 50
prerequisites: [m15-l1-transpilation]
concept_tags: [ibm-quantum, braket, azure-quantum, qbraid, job-lifecycle]
widgets: [JobStatusTimeline]
backends: [ibm, braket, azure, qbraid]
```

**Objectives** - Describe the job lifecycle and execution modes on cloud quantum platforms. - Submit a transpiled circuit to a real or fake backend and interpret the counts. - Compare provider ecosystems and account for queue time and cost.

**Theory**

| Platform | What it offers | Notes |
| --- | --- | --- |
| **IBM Quantum** (Qiskit Runtime) | IBM superconducting devices via primitives (`SamplerV2`, `EstimatorV2`) | Execution modes: *job* (single), *batch* (many independent jobs), *session* (dedicated, iterative workloads) |
| **AWS Braket** | Multiple providers' hardware (ion-trap, superconducting, neutral-atom, annealing) plus simulators | Pay per task/shot; devices have availability windows |
| **Azure Quantum** | Provider hardware and resource estimation tools | Credits and provider-specific targets |
| **qBraid** | Cross-platform access, circuit conversion between SDKs | Aggregates multiple backends |

Provider lineups, free-tier limits, and pricing change often, so check current documentation before planning a lab.

**Job lifecycle:** build → transpile for the *specific* backend ("ISA circuit") → submit → **queued** → **running** → **done** (or **error/cancelled**) → retrieve results → post-process. Queue time can dominate wall-clock time; jobs submitted in **batches** and sessions avoid repeated queueing.

**Practical rules** - Transpile against the target device's current coupling map and basis gates. - Use primitives (Sampler for distributions, Estimator for expectation values with built-in mitigation options) rather than raw backend runs when available. - Always run the same circuit on a noiseless and a noisy *simulator* first. - Record job IDs, backend name, calibration timestamp, shots, transpilation seed: they are needed to reproduce a result. - Never put API tokens in a notebook that you share. Store them using the SDK's saved-credentials mechanism.

> **Key idea:** Hardware results are *experimental data*. Metadata (backend, time, calibration, seed) is part of the result.
> 
> **Common mistake:** Submitting an un-transpiled circuit, or one transpiled for a different device, and misreading the resulting errors as hardware noise.

**Interactive demo: Job-status timeline.** A simulated job moving through queued → running → done with timestamps, queue position, and a cost/shot estimator.

**Guided lab: submit a Bell circuit** (IBM Quantum example; use a fake backend if you have no account)

```python
from qiskit import QuantumCircuit
from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager

qc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1); qc.measure_all()

# --- Option A: real hardware (requires a saved IBM Quantum account) ---
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2 as Sampler
service = QiskitRuntimeService()                                  # uses saved credentials
backend = service.least_busy(operational=True, simulator=False)
pm = generate_preset_pass_manager(backend=backend, optimization_level=2)
isa = pm.run(qc)                                                  # backend-specific circuit
sampler = Sampler(mode=backend)
job = sampler.run([isa], shots=4000)
print("job id:", job.job_id(), "| status:", job.status())
counts = job.result()[0].data.meas.get_counts()                   # 'meas' = register from measure_all()

# --- Option B: noisy local emulation of the same backend ---
# from qiskit_aer import AerSimulator
# sim = AerSimulator.from_backend(backend)
# counts = sim.run(isa, shots=4000).result().get_counts()

print(counts)
```

AWS Braket local simulator (no account needed):

```python
from braket.circuits import Circuit
from braket.devices import LocalSimulator
res = LocalSimulator().run(Circuit().h(0).cnot(0, 1), shots=1000).result()
print(res.measurement_counts)
```

Steps for the learner: 1. Run Option B (or the fake backend from Lesson 14.1) and compute TVD against the ideal Bell distribution. 2. If you have access, run Option A and compare with Option B, then record backend, date, and calibration data. 3. Write a one-page "run card" template listing the metadata a reproducible hardware run must record.

**Checkpoint quiz** 1. What is an "ISA circuit"? → *A circuit already transpiled to the target backend's native gates and connectivity.* 2. Why use batch or session mode? → *Avoid re-queueing for many related jobs and reduce total latency.* 3. Name three metadata items to store with a hardware result. → *Backend name, timestamp/calibration, shots, transpiler seed, job ID.* 4. Why test on a noisy simulator first? → *Catch bugs and set expectations before spending queue time and budget.*

**AI tutor hooks** - "Which provider should I use for a 20-qubit experiment?" - "My job has been queued for an hour, what can I do?" - Hint tiers: (1) *Check your transpile target.* (2) *Check queue and mode.* (3) *Worked submission.*

**Recap:** Transpile for the target, submit via primitives, record metadata, expect queues. Reading: IBM Quantum, AWS Braket, and Azure Quantum documentation; qBraid documentation.

---

### Lesson 15.4: Benchmarking

```yaml
id: m15-l4-benchmarking
module: M15
level: advanced
duration_min: 55
prerequisites: [m14-l3-noisy-simulation]
concept_tags: [randomized-benchmarking, quantum-volume, circuit-fidelity, mirror-circuits]
widgets: [RBDecayCurve]
backends: [numpy, aer]
```

**Objectives** - Explain randomized benchmarking (RB) and extract an error per Clifford from a decay curve. - Describe quantum volume (QV) and other holistic benchmarks. - Estimate a circuit's success probability from per-gate error rates.

**Theory**

**Randomized benchmarking.** Apply a random sequence of m Clifford gates followed by the single Clifford that inverts the whole sequence, so the ideal outcome is the initial state. Average the survival probability over many random sequences and fit

P(m) = A·pᵐ + B.

The decay parameter p is insensitive to state-preparation-and-measurement (SPAM) errors, which only affect A and B. For n qubits (d = 2ⁿ), the average error per Clifford is r = (1 − p)(d − 1)/d, so for one qubit r = (1 − p)/2. Interleaved RB isolates the error of a specific gate.

**Quantum volume** (IBM): run random square circuits (n qubits, depth n, random two-qubit unitaries) and test whether the device produces **heavy outputs** (outputs with ideal probability above the median) more than 2/3 of the time, with statistical confidence. The largest passing n gives QV = 2ⁿ. It is a holistic metric (connectivity, gate errors, compiler) but a single number hides structure.

**Other metrics:** CLOPS (circuit layer operations per second: speed), EPLG (error per layered gate over a chain), mirror-circuit benchmarks (scalable to many qubits), cross-entropy benchmarking (used in supremacy experiments), and application-oriented benchmark suites.

**Circuit-fidelity estimate.** For a circuit with gate error rates eᵍ and readout errors e_r: F ≈ Π(1 − eᵍ) · Π(1 − e_r). It ignores correlated errors, so treat it as an optimistic estimate.

> **Key idea:** No single number describes a quantum computer. Use RB for gate quality, application-level benchmarks for usefulness, and always compare at the same circuit width and depth.
> 
> **Common mistake:** Comparing a "gate fidelity" from RB (a *Clifford* average) with a specific non-Clifford gate's error, or comparing QV across vendors without the same compiler settings.

**Interactive demo: RB decay curve.** Sliders for error rate and shot count produce a noisy decay, with a live exponential fit and the extracted error per Clifford, plus a toggle for SPAM error that changes A and B but not p.

**Guided lab: RB analysis (synthetic data)**

```python
import numpy as np
from scipy.optimize import curve_fit

rng = np.random.default_rng(0)
r_true = 1e-3                                   # error per Clifford
p_true = 1 - 2 * r_true                         # single qubit: r = (1-p)/2
A_true, B_true = 0.48, 0.5                      # SPAM sets A and B

lengths = np.array([1, 10, 30, 60, 120, 250, 500, 800])
shots, n_seq = 1000, 30
surv = []
for m in lengths:
    p_succ = A_true * p_true ** m + B_true
    surv.append(rng.binomial(shots, p_succ, size=n_seq).mean() / shots)
surv = np.array(surv)

model = lambda m, A, p, B: A * p ** m + B
(A, p, B), cov = curve_fit(model, lengths, surv, p0=[0.5, 0.99, 0.5])
r_est = (1 - p) / 2
r_err = np.sqrt(cov[1, 1]) / 2
print(f"fit: A={A:.3f}, p={p:.5f}, B={B:.3f}")
print(f"error per Clifford = {r_est:.2e} ± {r_err:.1e}   (true {r_true:.1e})")

# Circuit-fidelity estimate
n_1q, n_2q, n_meas = 150, 60, 4
e1, e2, er = 3e-4, 6e-3, 1.5e-2
print("estimated circuit fidelity:", (1 - e1) ** n_1q * (1 - e2) ** n_2q * (1 - er) ** n_meas)
```

For a real RB experiment with simulated noise, use `qiskit-experiments` (`StandardRB`) and the noise model from Lesson 14.3.

Steps for the learner: 1. Run the fit and compare r_est to the truth. Change `shots` and `n_seq` and track the uncertainty. 2. Change `A_true` and `B_true` (more SPAM error) and confirm the estimated r barely moves. 3. Use too-short sequence lengths only (≤ 30) and observe the loss of precision. 4. Compute the circuit fidelity for a 100-CX circuit at e₂ = 0.5% and 1%.

**Checkpoint quiz** 1. In P(m) = A pᵐ + B, which parameters absorb SPAM errors? → *A and B.* 2. What is the single-qubit error per Clifford in terms of p? → *r = (1 − p)/2.* 3. What is the heavy-output threshold for passing a QV test? → *Greater than 2/3 of shots (with statistical confidence).* 4. Why is the product-of-fidelities estimate optimistic? → *It ignores crosstalk and other correlated errors.*

**AI tutor hooks** - "Why use Clifford gates for RB?" (efficient inversion and twirling make noise approximately depolarizing) - "Does a high quantum volume mean my algorithm will work?" - Hint tiers: (1) *Where does SPAM enter the fit?* (2) *Use more sequence lengths.* (3) *Worked fit.*

**Recap:** RB gives SPAM-robust gate error; QV is a holistic width-depth test; fidelity products estimate success. Reading: Magesan, Gambetta & Emerson, *Scalable and robust randomized benchmarking* (2011); Cross et al., *Validating quantum computers using randomized model circuits* (2019).

---

### Lesson 15.5: Classical simulation limits

```yaml
id: m15-l5-simulation-limits
module: M15
level: advanced
duration_min: 50
prerequisites: [m14-l6-surface-code]
concept_tags: [statevector-memory, mps, tensor-network, stabilizer-simulation, gottesman-knill]
widgets: [MemoryVsQubitsChart]
backends: [aer]
```

**Objectives** - Compute the memory needed for exact statevector simulation. - Explain why matrix-product-state (MPS) simulation depends on entanglement, and why stabilizer circuits are classically easy. - Choose the right simulation method for a given circuit.

**Theory**

**Statevector.** n qubits need 2ⁿ complex amplitudes: 16·2ⁿ bytes in double precision. n = 30 needs 16 GiB; every added qubit doubles it, so n = 40 needs 16 TiB. Gate application time also grows like 2ⁿ per gate. A laptop reaches roughly 28–30 qubits, a large cluster roughly 45–50 (with heavy engineering and reduced precision).

**Structure helps.** Exact simulation of *all* circuits is hard, but many circuits are special:

| Method | Efficient when | Cost scaling |
| --- | --- | --- |
| **Statevector** | n ≲ 30 (laptop) | 2ⁿ |
| **MPS / tensor network** | Low entanglement (e.g., 1D, shallow, short-range) | Polynomial in n, exponential in the bond dimension χ needed |
| **Stabilizer (Clifford)** | Only Clifford gates (H, S, CNOT, Paulis) and Pauli measurements | Polynomial in n (Gottesman–Knill theorem) |
| **Extended stabilizer / Clifford+T** | Few non-Clifford gates | Exponential in the number of T gates |
| **Path integral, Pauli propagation, etc.** | Particular circuit families | Problem dependent |

**Entanglement and MPS.** An MPS with bond dimension χ stores 2nχ² numbers. A state with area-law entanglement needs small χ. A random deep circuit generates volume-law entanglement, so χ grows like 2^{n/2} and MPS offers no advantage.

**Gottesman–Knill:** circuits of Clifford gates acting on stabilizer states are simulable in polynomial time by tracking the stabilizer generators. Hence entangled states like GHZ with hundreds of qubits are trivial to simulate and are *not* evidence of quantum advantage. Magic (non-Clifford) resources are what make circuits hard.

**Consequence for claims:** a "beyond classical" claim must account for *all* these methods and for noise (noisy circuits often become easier to simulate).

> **Key idea:** "2ⁿ" is the worst case, not the typical case. Entanglement structure, Clifford content, and noise decide what a classical computer can do.
> 
> **Common mistake:** Concluding that a 100-qubit circuit is classically intractable because 2¹⁰⁰ is huge, without checking whether the circuit is Clifford or low-entanglement.

**Interactive demo: Memory-vs-qubits chart.** A log-scale chart of statevector memory vs n with markers for laptop, workstation, cluster, with an overlay for MPS cost as a function of bond dimension.

**Guided lab: three simulators**

```python
import time
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.random import random_circuit
from qiskit_aer import AerSimulator

# 1. Statevector memory table
for n in [20, 25, 30, 35, 40, 45]:
    gib = 16 * 2**n / 2**30
    print(f"n = {n}: {gib:12,.2f} GiB")

# 2. GHZ with 100 qubits: impossible for statevector, trivial for MPS and stabilizer
def ghz(n):
    qc = QuantumCircuit(n); qc.h(0)
    for i in range(n - 1):
        qc.cx(i, i + 1)
    qc.measure_all()
    return qc

for method in ["matrix_product_state", "stabilizer"]:
    sim = AerSimulator(method=method)
    t0 = time.perf_counter()
    counts = sim.run(transpile(ghz(100), sim), shots=1000).result().get_counts()
    print(f"{method:22s}: {time.perf_counter() - t0:6.2f} s, outcomes seen: {len(counts)}")

# 3. Random circuits: entanglement grows with depth, so MPS slows down
def timed(n, depth, method):
    qc = random_circuit(n, depth, max_operands=2, seed=1); qc.measure_all()
    sim = AerSimulator(method=method)
    t0 = time.perf_counter()
    sim.run(transpile(qc, sim), shots=100).result()
    return time.perf_counter() - t0

for depth in [2, 4, 8, 16]:
    print(f"n=18, depth={depth:2d}: MPS {timed(18, depth, 'matrix_product_state'):6.2f} s | "
          f"statevector {timed(18, depth, 'statevector'):6.2f} s")
```

Steps for the learner: 1. Fill in the memory table and mark the maximum n for your own machine's RAM. 2. Confirm the GHZ run saw only two outcomes ('0'×100 and '1'×100). 3. Plot MPS vs statevector time against depth. Where does MPS lose its advantage and why? 4. Add a few T gates to the 100-qubit GHZ circuit and observe which methods still work.

**Checkpoint quiz** 1. Memory for 32 qubits in double-precision complex amplitudes? → *16·2³² bytes = 64 GiB.* 2. What property makes a circuit easy for MPS? → *Low entanglement (small bond dimension).* 3. State the Gottesman–Knill theorem. → *Clifford circuits on stabilizer states (with Pauli measurements) are efficiently classically simulable.* 4. Why isn't a 100-qubit GHZ experiment evidence of advantage? → *It's a stabilizer state, classically trivial to simulate.*

**AI tutor hooks** - "How did researchers simulate 50+ qubits classically?" - "Does noise make simulation easier?" - Hint tiers: (1) *Compute bytes per amplitude.* (2) *Check Clifford content.* (3) *Worked comparison.*

**Recap:** 2ⁿ memory for exact simulation; MPS works for low entanglement; Clifford circuits are easy; magic and entanglement create hardness. Reading: Aaronson & Gottesman, *Improved simulation of stabilizer circuits* (2004); Orús, *A practical introduction to tensor networks* (2014); Pednault et al., *Leveraging secondary storage to simulate deep 54-qubit Sycamore circuits* (2019).

---

### Lesson 15.6: Resource estimation

```yaml
id: m15-l6-resource-estimation
module: M15
level: advanced
duration_min: 55
prerequisites: [m14-l6-surface-code, m15-l2-circuit-optimization]
concept_tags: [logical-qubits, t-count, code-distance, runtime, magic-state-factories]
widgets: [EstimatorCalculator]
backends: [numpy]
```

**Objectives** - Build a first-order fault-tolerant resource estimate (logical qubits, code distance, physical qubits, runtime). - Explain how T-count, circuit depth, and physical error rate drive the result. - Interpret published estimates for factoring and chemistry.

**Theory**

A fault-tolerant resource estimate converts an algorithm into hardware requirements. Inputs: **logical qubits** Q, **logical depth or T-count** (the number of sequential logical operations), the **physical error rate** p, and a target **total failure probability** ε.

**Step 1: required logical error per operation.** With Q·D logical space-time volume (D = number of logical time steps), each location must fail with probability below ε/(Q·D).

**Step 2: code distance.** For the surface code, p_L ≈ 0.1·(p/p_th)^{(d+1)/2} per logical qubit per round, with p_th ≈ 10⁻². Choose the smallest odd d satisfying Q·D·p_L ≤ ε.

**Step 3: physical qubits.** About 2d² physical qubits per logical qubit (data + measurement qubits), plus overhead for **magic-state factories** and routing, which often take a large share of the total.

**Step 4: runtime.** Each logical time step takes about d code cycles (a cycle is \~1 µs on superconducting hardware, slower for ions or atoms). Sequential T gates (limited by factory throughput and "reaction time" for classical feed-forward) often set the runtime.

**Published anchors (approximate; check the originals):** - Gidney & Ekerå (2019): RSA-2048 factoring with about 20 million noisy physical qubits in about 8 hours under assumptions of 10⁻³ gate error and surface-code architecture. - Gidney (2025): improved algorithms and codes lowered this to under 1 million noisy qubits and about a week. - Chemistry (e.g., FeMoco, Li et al., Lee et al., 2019–2021): resource estimates in the range of millions of physical qubits and days of runtime, depending on assumptions.

Estimates fall quickly as algorithms and codes improve, and they also rise when realistic constraints (connectivity, decoding latency) are added. Tools: the Azure Quantum Resource Estimator, Google's Qualtran, and similar packages automate this analysis.

> **Key idea:** Physical qubit counts are dominated by *distance* (quadratic in d) and *magic-state production*, and distance is set by the total number of operations. Algorithmic improvements and error-rate improvements both compound.
> 
> **Common mistake:** Quoting "n logical qubits" as the machine size needed. Physical qubits are typically 10³–10⁴× more.

**Interactive demo: Estimator calculator.** Sliders for logical qubits, T-count, depth, physical error rate, cycle time, and factory overhead. Outputs: distance, physical qubits, runtime; a sensitivity plot shows the effect of halving the physical error rate.

**Guided lab: a first-order estimator**

```python
import numpy as np

def estimate(logical_qubits, logical_depth, p_phys, eps_total=0.1,
             p_th=1e-2, cycle_time=1e-6, factory_overhead=0.5):
    if p_phys >= p_th:
        raise ValueError("physical error rate must be below threshold")
    ops = logical_qubits * logical_depth
    d = 3
    while 0.1 * (p_phys / p_th) ** ((d + 1) / 2) * ops > eps_total:
        d += 2
    phys_per_logical = 2 * d**2
    n_phys = logical_qubits * phys_per_logical * (1 + factory_overhead)
    runtime = logical_depth * d * cycle_time               # d cycles per logical step
    return d, n_phys, runtime

# A hypothetical workload: 1,000 logical qubits, 10^10 sequential logical steps
d, n_phys, t = estimate(1_000, 1e10, p_phys=1e-3)
print(f"distance {d}, physical qubits ≈ {n_phys:,.0f}, runtime ≈ {t/86400:.1f} days")

# Sensitivity to physical error rate
for p in [5e-3, 2e-3, 1e-3, 5e-4, 1e-4]:
    d, n_phys, t = estimate(1_000, 1e10, p_phys=p)
    print(f"p = {p:7.1e}: d = {d:3d}, qubits ≈ {n_phys:12,.0f}, runtime ≈ {t/86400:6.2f} days")
```

For the first workload the estimator should return a distance in the mid-20s, roughly two million physical qubits, and a runtime of a few days.

Steps for the learner: 1. Reproduce the output and explain which line contributes most to the qubit count. 2. Plot physical qubits vs p_phys and find the point where halving p reduces qubits by a factor of 2 or more. 3. Replace the workload with a Shor-style estimate (e.g., 6,000 logical qubits, 10⁹–10¹⁰ steps) and compare to the published anchors. Which assumptions in the published estimates reduce the count relative to this simple model? 4. Add a parameter for T-factory count and see how runtime trades against qubits.

**Checkpoint quiz** 1. What decides the required code distance? → *The total number of logical operations (space-time volume), the physical error rate, and the target failure probability.* 2. Roughly how many physical qubits per logical qubit in the surface code? → *About 2d².* 3. What often dominates runtime for T-heavy algorithms? → *Sequential T gates limited by factory throughput and reaction time.* 4. Why do published estimates keep decreasing? → *Better algorithms, codes, compilation, and magic-state methods.*

**AI tutor hooks** - "When will a quantum computer break RSA?" (point to resource estimates, hardware roadmaps, and honest uncertainty; link to Lesson 9.5) - "What is magic-state cultivation?" (recent method reducing T-state cost) - Hint tiers: (1) *Compute the required logical error rate.* (2) *Solve for d.* (3) *Worked estimate.*

**Recap:** Estimate d from operation count and error rate; physical ≈ 2d² per logical + factories; runtime ≈ steps × d × cycle. Reading: Gidney & Ekerå (2021, Quantum); Gidney (2025); Beverland et al., *Assessing requirements to scale to practical quantum advantage* (2022).

---

### M15 module assessment

**Module test (15–20 questions, ≥ 75%):** transpilation stages and SWAP costs, optimization metrics, hardware workflow, RB and QV, simulation-method selection, resource-estimation reasoning.

**Auto-graded challenge (`c-m15-qft-transpile`):** Learner submits `transpile_report(n, coupling_map_kind)` for n = 5–8 and for `line` and `grid` maps. Hidden tests verify (a) the transpiled circuit is equivalent to the QFT (unitary check up to global phase, n ≤ 6), (b) it respects the coupling map and basis gates, (c) the reported depth and CX count match the circuit, and (d) the best-of-10-seeds CX count is within 20% of the reference. A hardware or fake-backend run with TVD against the ideal output is an optional bonus.

---

## Level 3 project

**Pick a problem, implement it in two frameworks, run noiseless and noisy, compare to a classical baseline, and write a report.**

**Suggested problems:** MaxCut on 6-node graphs (M11) · H₂ ground energy (M10) · a moons-classification task (M12) · Trotterized TFIM dynamics (M13).

**Required deliverables** 1. Code in two SDKs (e.g., PennyLane + Qiskit) producing matching noiseless results (state fidelity or TVD below 0.01). 2. Noisy runs using a documented noise model from M14, with at least one mitigation technique (ZNE or readout correction) and error bars. 3. A transpilation report from M15 for a chosen topology: depth, two-qubit gate count, estimated circuit fidelity. 4. A classical baseline (exact diagonalization, local search, tuned SVM, or exact evolution) with equal tuning effort. 5. A written report (3–5 pages) with a claims-vs-evidence paragraph following the checklist from Lessons 11.5 and 12.6.

**Rubric (graded on correctness, analysis, and clarity):** correctness of both implementations (30%) · rigor of noise and mitigation analysis (25%) · fairness of the classical comparison (20%) · transpilation and resource discussion (10%) · clarity and honesty of conclusions (15%).