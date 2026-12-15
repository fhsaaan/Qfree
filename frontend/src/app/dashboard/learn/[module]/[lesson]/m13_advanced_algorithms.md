# M13. Advanced algorithms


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

