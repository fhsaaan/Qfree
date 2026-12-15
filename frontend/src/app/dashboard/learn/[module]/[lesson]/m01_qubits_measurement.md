# M1. Qubits and measurement

**Level 1 (Beginner) · ~5 h · needs: M0 · 5 lessons**

> Format and install notes: see the M0 file.

---

## 1.1 Why quantum computing

`id: m1-l1-why-quantum` · 60 min · widgets: `Timeline`, `UseCaseCards` · tags: `motivation`, `history`, `myths`

**Objectives**
- State which problems quantum computers are expected to help with, and why.
- Recognize and correct three common misconceptions.

### Content
**The original motivation is simulation.** Feynman (1981) pointed out that a classical computer needs resources that grow as 2ⁿ to track n quantum particles. A machine built from quantum systems can simulate other quantum systems directly. Chemistry and materials science are the most natural applications.

**Landmark algorithms.**
- Shor (1994): factoring and discrete logarithms in polynomial time. The best known classical algorithms are super-polynomial. This threatens RSA and elliptic-curve cryptography.
- Grover (1996): searching N unstructured items in about √N queries instead of N, a quadratic speedup.
- Quantum simulation: believed to give large speedups for dynamics of quantum systems.

**Where quantum is not expected to help.** Everyday computing, most data processing, and NP-complete problems in general (no polynomial-time quantum algorithm is known or expected). Comparison-based sorting needs Ω(N log N) steps on a quantum computer too.

**State of the field.** Today's devices are noisy and small ("NISQ", covered in M10 and M14). Large algorithms need error-corrected machines. Resource estimates and hardware milestones change quickly, so always check dates on claims.

**Three myths.**
1. *"A quantum computer tries every answer at once and returns the best."* Measurement returns one outcome. Speedups come from **interference**, which boosts the amplitude of correct answers and cancels the rest.
2. *"A qubit is just a bit with probabilities."* Amplitudes are complex and can cancel; probabilities cannot.
3. *"Quantum computers will replace classical ones."* They are specialized accelerators for specific problem classes.

### Lab (no code)
In the `UseCaseCards` widget, sort ten tasks into *likely advantage / unlikely / unclear*. Reference answers: factoring large integers (likely, needs fault tolerance), simulating molecules (likely), unstructured search (quadratic only), web browsing (unlikely), comparison sorting (unlikely), training deep networks (unclear).

**Common mistake:** Equating "quantum parallelism" with speedup. Evaluating a function on a superposition does not let you read all the results.

### Checkpoint quiz
1. The 2ⁿ cost of classical simulation refers to (a) number of gates (b) number of amplitudes in an n-qubit state (c) number of measurements → **b**
2. Shor's algorithm is notable because it (a) searches databases quadratically faster (b) factors integers in polynomial time on a quantum computer (c) solves NP-complete problems → **b**
3. Which statement is a myth? (a) interference is essential to quantum speedups (b) a quantum computer evaluates all inputs and you can read all results (c) today's devices are noisy → **b**

**Ask the tutor:** "Why doesn't quantum parallelism alone give a speedup?" · "Give me a fair summary of what quantum computers cannot do."

---

## 1.2 Bits vs qubits

`id: m1-l2-bits-vs-qubits` · 60 min · widgets: `StateBuilder` · tags: `qubit`, `amplitude`, `normalization`

**Objectives**
- Write a qubit state and check that it is normalized.
- Explain how the number of amplitudes grows with the number of qubits.

### Content
A bit is 0 or 1. A **qubit** state is a unit vector in ℂ²:

|ψ⟩ = α|0⟩ + β|1⟩, with α, β ∈ ℂ and |α|² + |β|² = 1.

|α|² is the probability of reading 0 and |β|² the probability of reading 1 (the Born rule, lesson 1.4). The amplitudes themselves are *not* probabilities: they are complex and can carry a sign or phase.

Examples: |+⟩ = (|0⟩ + |1⟩)/√2 gives 50/50. The state (√3|0⟩ + i|1⟩)/2 gives P(0) = 3/4 and P(1) = 1/4. The states |+⟩ and |−⟩ give identical 50/50 statistics in the 0/1 basis, but they are different states and can be told apart by another measurement.

A superposition is a definite state. It is not "0 and 1 at the same time as stored values". Only its measurement statistics in the 0/1 basis are random.

**Growth.** n qubits have 2ⁿ amplitudes: 10 qubits → 1,024; 50 qubits → about 10¹⁵; 300 qubits → more amplitudes than atoms in the observable universe. Any vector can be **normalized** by dividing by its norm.

### Lab
```python
import numpy as np
from qiskit.quantum_info import Statevector

psi = Statevector([np.sqrt(3) / 2, 1j / 2])        # (sqrt(3)|0> + i|1>)/2
print(psi.is_valid(), psi.probabilities())          # True [0.75 0.25]
raw = np.array([3, 4j])
print(raw / np.linalg.norm(raw))                    # normalized: [0.6, 0.8i]
print([2 ** n for n in (1, 10, 30, 50)])            # amplitudes needed for n qubits
```
In `StateBuilder`, drag α and β and watch the normalization constraint.

**Common mistake:** Treating α and β as probabilities. Only |α|² and |β|² are.

### Checkpoint quiz
1. Which is a valid qubit state? (a) |0⟩ + |1⟩ (b) (|0⟩ + |1⟩)/√2 (c) (|0⟩ + 2|1⟩)/√2 → **b**
2. For (√3|0⟩ + i|1⟩)/2, P(1) = ? (a) 1/2 (b) 1/4 (c) 3/4 → **b**
3. How many amplitudes describe 10 qubits? (a) 20 (b) 100 (c) 1024 → **c**

**Ask the tutor:** "Why do |+⟩ and |−⟩ give the same 0/1 statistics?" · "What does normalization mean physically?"

---

## 1.3 The Bloch sphere

`id: m1-l3-bloch-sphere` · 60 min · widgets: `BlochSphere3D` · tags: `bloch-sphere`, `phase`, `geometry`

**Objectives**
- Convert between a state's amplitudes and its Bloch angles (θ, φ).
- Identify the six standard states on the sphere and explain global vs relative phase.

### Content
Ignoring an unobservable global phase, every pure qubit state is

|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, θ ∈ [0, π], φ ∈ [0, 2π).

It maps to the point (x, y, z) = (sin θ cos φ, sin θ sin φ, cos θ) on the unit sphere. Landmarks:

| State | Bloch point |
|---|---|
| \|0⟩ | north pole (z = +1) |
| \|1⟩ | south pole (z = −1) |
| \|+⟩ | +x |
| \|−⟩ | −x |
| \|+i⟩ = (\|0⟩ + i\|1⟩)/√2 | +y |
| \|−i⟩ | −y |

Latitude θ sets the measurement probabilities: P(1) = sin²(θ/2). Longitude φ is the **relative phase** between the |0⟩ and |1⟩ components. Orthogonal states sit at antipodal points. The coordinates are expectation values: x = ⟨X⟩, y = ⟨Y⟩, z = ⟨Z⟩.

**Global phase** e^{iγ}|ψ⟩ is physically meaningless: it does not move the point. **Relative phase** matters because it controls interference.

Mixed states lie *inside* the ball (M14). A qubit that is entangled with another has a reduced state inside the ball, which is why one sphere per qubit cannot show entanglement.

### Lab
```python
import numpy as np

def bloch(alpha, beta):
    """Bloch vector (x, y, z) of alpha|0> + beta|1>."""
    return (2 * np.real(np.conj(alpha) * beta),
            2 * np.imag(np.conj(alpha) * beta),
            abs(alpha) ** 2 - abs(beta) ** 2)

s = 1 / np.sqrt(2)
states = {"|0>": (1, 0), "|1>": (0, 1), "|+>": (s, s), "|->": (s, -s), "|+i>": (s, 1j * s)}
for name, (a, b) in states.items():
    print(name, np.round(bloch(a, b), 3))

theta, phi = 1.0, 2.0
a, b = np.cos(theta / 2), np.exp(1j * phi) * np.sin(theta / 2)
print(np.round(bloch(a, b), 4))
print(np.round([np.sin(theta) * np.cos(phi), np.sin(theta) * np.sin(phi), np.cos(theta)], 4))  # same
```

**Common mistake:** Reading the Bloch angle θ as the *state* angle. The state vector uses θ/2.

### Checkpoint quiz
1. Which state sits on the +x axis? (a) |0⟩ (b) |+⟩ (c) |+i⟩ → **b**
2. Orthogonal states correspond to (a) the same point (b) antipodal points (c) points 90° apart → **b**
3. Multiplying a state by a global phase e^{iγ} (a) rotates it about z (b) does not move its Bloch point (c) shrinks the vector → **b**

**Ask the tutor:** "Why is the Bloch angle θ/2 in the amplitudes?" · "Where would (|0⟩ − i|1⟩)/√2 sit?"

---

## 1.4 Measurement

`id: m1-l4-measurement` · 60 min · widgets: `MeasurementHistogram` · tags: `born-rule`, `collapse`, `bases`

**Objectives**
- Apply the Born rule in any orthonormal basis.
- Explain collapse and implement X- and Y-basis measurements with gates.

### Content
**Born rule.** Measuring |ψ⟩ = α|0⟩ + β|1⟩ in the computational basis returns 0 with probability |α|² and 1 with probability |β|². Afterward the state is the observed basis state (projective measurement, "collapse"). Measuring again immediately gives the same result.

**Other bases.** For an orthonormal basis {|b₀⟩, |b₁⟩}, P(i) = |⟨bᵢ|ψ⟩|². Hardware measures in Z, so other bases are done by rotating first:
- X basis: apply H, then measure.
- Y basis: apply S†, then H, then measure.

Example: |+⟩ gives 50/50 in the Z basis but a deterministic result in the X basis. The same state looks random or certain depending on what you ask.

**Shots.** One run gives one sample. Estimating probabilities needs many shots (M0.4). The Bloch coordinates ⟨X⟩, ⟨Y⟩, ⟨Z⟩ are estimated by measuring in the three bases.

### Lab
```python
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

sim = AerSimulator()
def run(qc, shots=2000):
    return sim.run(transpile(qc, sim), shots=shots, seed_simulator=1).result().get_counts()

z_basis = QuantumCircuit(1, 1); z_basis.h(0); z_basis.measure(0, 0)           # |+> measured in Z
x_basis = QuantumCircuit(1, 1); x_basis.h(0); x_basis.h(0); x_basis.measure(0, 0)  # H, then measure = X-basis
print("Z basis:", run(z_basis))     # about 50/50
print("X basis:", run(x_basis))     # always '0' (the + outcome)
```
In `MeasurementHistogram`, switch the basis and watch the same state change from random to certain.

**Common mistake:** Believing measurement "reveals a pre-existing value". The outcome statistics depend on the chosen basis.

### Checkpoint quiz
1. Measuring α|0⟩ + β|1⟩ returns 1 with probability (a) |β| (b) |β|² (c) β² → **b**
2. After measuring 0, the state is (a) unchanged (b) |0⟩ (c) |+⟩ → **b**
3. To measure in the X basis you (a) apply H then measure Z (b) apply X then measure (c) apply Z then measure → **a**

**Ask the tutor:** "Why does the basis choice change the outcome statistics?" · "How do I measure along the Y axis?"

---

## 1.5 Physical qubits

`id: m1-l5-physical-qubits` · 60 min · widgets: `PlatformCards` · tags: `hardware`, `coherence`, `platforms`

**Objectives**
- List the requirements for a usable quantum computer (DiVincenzo criteria).
- Compare the main qubit platforms by speed, coherence, connectivity, and scalability.

### Content
**DiVincenzo criteria (summary).** A scalable system of well-defined qubits; the ability to initialize them; coherence times long compared to gate times; a universal set of gates; qubit-specific measurement.

**Platforms** (typical trade-offs; numbers vary by device and year, so check current specs):

| Platform | Strengths | Challenges |
|---|---|---|
| Superconducting circuits (transmons) | very fast gates, mature fabrication, microwave control | needs millikelvin cryogenics, fixed nearest-neighbor connectivity, shorter coherence |
| Trapped ions | very high gate fidelity, long coherence, all-to-all connectivity in a trap | slower gates, scaling a single trap is hard (modular or shuttling approaches) |
| Neutral atoms | large reconfigurable arrays in optical tweezers, Rydberg interactions | slower cycles, atom loss and loading |
| Photonic | room temperature, "flying" qubits, suited to networking | probabilistic two-qubit gates, photon loss |
| Spin qubits (silicon) | tiny, compatible with semiconductor manufacturing | control and uniformity at scale |

Topological qubits remain a research direction.

**Key quantities.** *Coherence time* (T₁, T₂) is how long a qubit keeps its state. *Gate time* is how long an operation takes. Their ratio bounds how many gates fit before errors dominate. Also compare gate fidelity, readout fidelity, connectivity, and operating conditions.

### Lab (no code)
Use the `PlatformCards` widget to pick a platform for three scenarios: (1) deep circuits needing all-to-all connectivity, (2) fastest possible gate cycles, (3) a large 2D array with reconfigurable connectivity. Justify each choice with one trade-off.

**Common mistake:** Declaring one platform "best". The right choice depends on the algorithm and the constraint that binds first.

### Checkpoint quiz
1. Which platform commonly offers all-to-all connectivity within one trap? (a) superconducting (b) trapped ions (c) spin qubits → **b**
2. Superconducting devices need dilution refrigerators mainly because (a) thermal noise would destroy coherence (b) the lasers need cooling (c) it speeds up gates → **a**
3. Coherence time measures (a) how long a qubit keeps its quantum state (b) gate speed (c) readout time → **a**

**Ask the tutor:** "Why are trapped-ion gates slower than superconducting ones?" · "What limits scaling for each platform?"

---

## Module challenge and grader spec

**Predict the histogram.** Given a state described by (θ, φ) or by amplitudes, the learner chooses the measurement basis and enters the expected probabilities, then runs the circuit to check.
- **Grader:** compares the learner's predicted probabilities against the exact Born-rule values within ±0.03 for five hidden states, including one X-basis and one Y-basis case.
- **Module test:** the 15 pooled lesson questions. Pass at ≥ 75% plus the challenge.
