# M10. Variational and hybrid algorithms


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

