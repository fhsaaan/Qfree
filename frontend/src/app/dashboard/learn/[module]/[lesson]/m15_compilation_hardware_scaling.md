# M15. Compilation, hardware, and scaling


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

