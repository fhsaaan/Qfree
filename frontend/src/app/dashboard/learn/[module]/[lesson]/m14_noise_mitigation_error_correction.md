# M14. Noise, mitigation, and error correction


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

