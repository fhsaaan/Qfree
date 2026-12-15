# M8. QFT and phase estimation

**Level 2 (Intermediate) · ~7 h · needs: M6 · 5 lessons**

> Format and install notes: see the M0 file.

---

## 8.1 Fourier refresher

`id: m8-l1-fourier-refresher` · 85 min · widgets: `SignalDFTPlotter` · tags: `dft`, `frequency`, `period`

**Objectives**
- Relate the period of a signal to the peaks of its discrete Fourier transform.
- Compare the classical FFT with the quantum Fourier transform.

### Content
The **discrete Fourier transform** of x₀,…,x_{N−1} is X_k = Σₙ xₙ e^{−2πi kn/N}. A signal that repeats every r samples produces peaks at the bins k = 0, N/r, 2N/r, …. So **period r can be read from peak positions**: r = N/k for the first peak.

The classical **FFT** computes all N outputs in O(N log N) time.

The **quantum Fourier transform (QFT)** applies the same unitary matrix, F_{jk} = e^{2πi jk/N}/√N, to the *amplitudes* of an n-qubit state with N = 2ⁿ, using only O(n²) gates. Two cautions:
- It transforms amplitudes, not a stored list, and you cannot read all N output amplitudes. You can only *sample* from them.
- It is useful when the structure you want (such as a period) shows up as a few large peaks in the output, so a handful of samples reveals it.

That is exactly the setting of phase estimation and Shor's algorithm.

### Lab
```python
import numpy as np

N = 64
n = np.arange(N)
x = np.cos(2 * np.pi * n / 8)                   # a signal with period 8 samples
X = np.abs(np.fft.fft(x))
peaks = sorted(np.argsort(X)[-2:].tolist())
print("peak bins:", peaks, "(expect 8 and N - 8 = 56)")
print("period = N / k =", N / peaks[0])
```
In `SignalDFTPlotter`, change the period and watch the peak move.

**Common mistake:** Expecting the QFT to give you the whole spectrum. It gives a quantum state you can only sample.

### Checkpoint quiz
1. A signal with period r in N samples has DFT peaks at multiples of (a) N/r (b) r (c) N·r → **a**
2. The FFT time complexity is (a) O(N log N) (b) O(N²) (c) O(log N) → **a**
3. The QFT acts on (a) the amplitudes of a quantum state (b) a classical array (c) measurement counts → **a**

**Ask the tutor:** "Why can't I read out the full QFT output?" · "How does N/r relate to the period?"

---

## 8.2 The quantum Fourier transform

`id: m8-l2-qft` · 85 min · widgets: `QFTCircuitBuilder` · tags: `qft`, `controlled-phase`, `approximate-qft`

**Objectives**
- Write the QFT's action and product form, and construct its circuit.
- Count its gates and explain the approximate QFT.

### Content
**Definition.** For N = 2ⁿ: QFT|j⟩ = (1/√N) Σ_k e^{2πi jk/N}|k⟩.

**Product form.** The output is a product state: qubit by qubit it equals (|0⟩ + e^{2πi·0.jₗ…jₙ}|1⟩)/√2, where 0.jₗ…jₙ is a binary fraction. That makes a circuit easy:

1. For the most significant qubit: apply H, then controlled-phase rotations from each less significant qubit, with angles π/2, π/4, π/8, …
2. Repeat for the next qubit, and so on.
3. Reverse the qubit order with SWAPs.

**Cost.** n Hadamards, n(n−1)/2 controlled-phase gates, and ⌊n/2⌋ swaps: **O(n²)** gates. The **approximate QFT** drops the controlled rotations with very small angles, reducing the count to O(n log n) with small error. The **inverse QFT** is the reversed circuit with negated angles.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Operator

def qft_circuit(n):
    qc = QuantumCircuit(n)
    for target in reversed(range(n)):
        qc.h(target)
        for control in range(target):
            qc.cp(np.pi / 2 ** (target - control), control, target)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    return qc

n = 3
N = 2 ** n
F = np.array([[np.exp(2j * np.pi * j * k / N) for j in range(N)] for k in range(N)]) / np.sqrt(N)   # F[k, j]
c = qft_circuit(n)
print("matches the DFT matrix:", np.allclose(Operator(c).data, F))
print("gates:", dict(c.count_ops()), "| depth:", c.depth())
```

**Common mistake:** Forgetting the final swaps. The circuit then computes the QFT with reversed output bit order.

### Checkpoint quiz
1. The QFT on n qubits uses (a) O(n²) gates (b) O(2ⁿ) gates (c) O(n) gates → **a**
2. The approximate QFT drops (a) tiny-angle controlled rotations (b) all Hadamards (c) all swaps → **a**
3. The inverse QFT is (a) the reversed circuit with negated angles (b) identical to the QFT (c) a different algorithm → **a**

**Ask the tutor:** "Derive the product form of the QFT." · "How accurate is the approximate QFT?"

---

## 8.3 Phase estimation

`id: m8-l3-qpe` · 85 min · widgets: `PhaseBitHistogram` · tags: `qpe`, `eigenphase`, `kickback`

**Objectives**
- State the QPE problem and build its circuit.
- Relate the number of ancilla qubits to the precision and the success probability.

### Content
**Problem.** Given a unitary U and an eigenstate |u⟩ with U|u⟩ = e^{2πiφ}|u⟩ (φ ∈ [0, 1)), estimate φ.

**Circuit** (t ancilla qubits):
1. Put the ancillas in |+⟩^{⊗t} and the target register in |u⟩.
2. Apply controlled-U^{2^j} from ancilla j. By phase kickback the ancillas become (1/√2^t) Σ_k e^{2πiφk}|k⟩.
3. Apply the **inverse QFT** to the ancillas and measure them to get an integer m.
4. Estimate φ ≈ m/2^t.

**Accuracy.** If φ = m/2^t exactly, the result is certain. Otherwise the best t-bit estimate appears with probability at least 4/π² ≈ 0.405, and one of the two nearest estimates with probability at least 8/π² ≈ 0.81. To get n bits of accuracy with failure probability ε, use t = n + ⌈log₂(2 + 1/(2ε))⌉ ancillas.

**Example.** The T gate has T|1⟩ = e^{iπ/4}|1⟩, so φ = 1/8. With t = 3, the register reads 001 with certainty.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def qft_circuit(n):
    qc = QuantumCircuit(n)
    for target in reversed(range(n)):
        qc.h(target)
        for control in range(target):
            qc.cp(np.pi / 2 ** (target - control), control, target)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    return qc

def qpe_phase_gate(phi, t):
    """QPE for U = P(2*pi*phi) acting on its eigenstate |1> (eigenvalue e^{2 pi i phi})."""
    qc = QuantumCircuit(t + 1)
    qc.x(t)                                               # target register in |1>
    qc.h(range(t))
    for j in range(t):
        qc.cp(2 * np.pi * phi * 2 ** j, j, t)             # controlled-U^(2^j)
    qc.append(qft_circuit(t).inverse().to_gate(), range(t))
    return qc

t = 3
probs = Statevector(qpe_phase_gate(1 / 8, t)).probabilities_dict(qargs=list(range(t)))
best = max(probs, key=probs.get)
print("T gate: read", best, "-> phi =", int(best, 2) / 2 ** t, "| P =", round(float(probs[best]), 3))     # 001 -> 0.125, P = 1.0

t = 4
probs = Statevector(qpe_phase_gate(0.3, t)).probabilities_dict(qargs=list(range(t)))
top = sorted(probs.items(), key=lambda kv: -kv[1])[:3]
print([(str(k), int(k, 2) / 2 ** t, round(float(v), 3)) for k, v in top])     # best estimate 0.3125 (m = 5)
```

**Common mistake:** Using too few ancillas. The precision is 2⁻ᵗ, so t qubits give at most t bits.

### Checkpoint quiz
1. QPE outputs (a) an estimate of an eigenphase (b) the eigenvector (c) the circuit depth → **a**
2. If φ = m/2ᵗ exactly, the measurement result is (a) certain (b) 50% (c) random → **a**
3. More ancilla qubits give (a) more precision (b) only more noise (c) nothing → **a**

**Ask the tutor:** "Why does phase kickback produce the Fourier state?" · "Derive the 4/π² bound."

---

## 8.4 QPE in practice

`id: m8-l4-qpe-practice` · 85 min · widgets: `PrecisionAncillaSlider` · tags: `qpe`, `iterative-qpe`, `cost`

**Objectives**
- Predict QPE's output when the input is a superposition of eigenstates.
- Explain the cost of controlled powers and how iterative QPE saves qubits.

### Content
**Non-eigenstate input.** If the target state is Σⱼ cⱼ|uⱼ⟩, QPE returns an eigenphase φⱼ with probability |cⱼ|² (and collapses the target onto |uⱼ⟩). It samples the spectrum weighted by the overlaps. This is how QPE finds ground-state energies when you have a good guess for the ground state.

**Cost.** Controlled-U^{2^j} done naively means 2^j repetitions of U, so total cost grows like 2^t, exponential in the number of bits. QPE is efficient only when powers of U are cheap, for example modular exponentiation in Shor's algorithm (M9) or Hamiltonian simulation with good scaling (M13).

**Iterative (Kitaev) QPE.** Use a *single* ancilla qubit repeatedly: measure one bit at a time from least significant to most significant, with classical phase corrections fed back from earlier bits. This needs far fewer qubits at the price of mid-circuit measurement, and it suits early fault-tolerant hardware.

**Noise.** Deep controlled powers limit QPE on today's devices, which is why variational methods (M10) exist.

### Lab
```python
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def qft_circuit(n):
    qc = QuantumCircuit(n)
    for target in reversed(range(n)):
        qc.h(target)
        for control in range(target):
            qc.cp(np.pi / 2 ** (target - control), control, target)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    return qc

def qpe_t_gate(t, prep):
    qc = QuantumCircuit(t + 1)
    prep(qc, t)                                           # prepare the target qubit
    qc.h(range(t))
    for j in range(t):
        qc.cp(np.pi / 4 * 2 ** j, j, t)                   # controlled-T^(2^j); T = P(pi/4)
    qc.append(qft_circuit(t).inverse().to_gate(), range(t))
    return qc

probs = Statevector(qpe_t_gate(3, lambda qc, q: qc.h(q))).probabilities_dict(qargs=[0, 1, 2])
print({str(k): round(float(v), 3) for k, v in probs.items() if v > 1e-9})   # |+> = (|0> + |1>)/sqrt(2): '000' and '001' at 0.5 each

phi = 0.3
for t in (3, 5, 7, 9):
    M = 2 ** t
    m = np.arange(M)
    d = phi - m / M
    with np.errstate(divide="ignore", invalid="ignore"):
        P = np.where(np.abs(d) < 1e-12, 1.0, (np.sin(np.pi * M * d) / (M * np.sin(np.pi * d))) ** 2)
    print(f"t={t}: best estimate {m[P.argmax()] / M:.5f}  P(best) = {P.max():.3f}  P(within 1/2^t) = {P[np.abs(d) <= 1 / M].sum():.3f}")
```

**Common mistake:** Assuming a superposition input gives an "average" phase. It samples individual eigenphases.

### Checkpoint quiz
1. If the target is a superposition of eigenstates, QPE returns (a) one eigenphase, sampled with probability |cⱼ|² (b) the average phase (c) an error → **a**
2. Iterative QPE saves (a) ancilla qubits (b) all controlled gates (c) shots → **a**
3. Implementing controlled-U^{2^j} by repetition costs (a) 2^j applications of U (b) j applications (c) 1 application → **a**

**Ask the tutor:** "How do I choose t for 8-bit accuracy with 99% success?" · "Walk me through iterative QPE."

---

## 8.5 Period finding

`id: m8-l5-period-finding` · 85 min · widgets: `PeriodPeakVisualizer` · tags: `period-finding`, `continued-fractions`, `qft`

**Objectives**
- Explain how the QFT turns a periodic function into measurable peaks.
- Recover the period from a measurement outcome with continued fractions.

### Content
**Problem.** f(x) = aˣ mod N is periodic with period r (the *order* of a). Find r.

**Algorithm.**
1. Put a t-qubit input register in uniform superposition and compute f(x) into a second register.
2. Measuring the second register (optional; the result is the same) leaves the input register in a *comb*: a uniform superposition over all x ≡ x₀ (mod r).
3. Apply the QFT to the input register. The Fourier transform of a comb with spacing r is a comb with spacing Q/r (Q = 2^t), so the register now holds multiples of Q/r.
4. Measure to get m ≈ sQ/r for a random s ∈ {0, …, r − 1}. The fraction m/Q is close to s/r.
5. Recover r from m/Q with **continued fractions** (lesson 9.3).

If r divides Q exactly the peaks are sharp (Q/r apart). Otherwise they spread slightly around multiples of Q/r, which is why Shor uses Q ≥ N² so the continued-fraction step succeeds.

### Lab
```python
import numpy as np

def qft_probs_of_comb(Q, r, x0=1):
    state = np.zeros(Q, dtype=complex)
    state[x0::r] = 1.0                               # uniform superposition over x = x0 (mod r)
    state /= np.linalg.norm(state)
    return np.abs(np.fft.fft(state) / np.sqrt(Q)) ** 2     # unitary DFT: the QFT's measurement probabilities

for Q, r in [(16, 4), (64, 6)]:
    P = qft_probs_of_comb(Q, r)
    top = np.argsort(P)[::-1][:r]
    print(f"Q={Q}, r={r}: strongest outcomes {sorted(top.tolist())} | total probability {P[top].sum():.3f}")
print("multiples of Q/r for Q=64, r=6:", [round(k * 64 / 6, 1) for k in range(6)])
```

**Common mistake:** Reading the peak position as r. The peak is near sQ/r. You must divide and use continued fractions.

### Checkpoint quiz
1. After the QFT of a comb with period r in Q points, the peaks sit at multiples of (a) Q/r (b) r (c) Q·r → **a**
2. The period r is recovered from a measurement m using (a) continued fractions of m/Q (b) squaring (c) Grover → **a**
3. Measuring the second register before the QFT (a) leaves the first register in a periodic comb (b) destroys the period (c) is mandatory → **a**

**Ask the tutor:** "Why does a comb transform to a comb?" · "What happens when r does not divide Q?"

---

## Module challenge and grader spec

**Estimate an eigenphase.** For hidden gates (T, S, and Rz-type phase gates with eigenphase φ) and a target precision of n = 3 to 5 bits, the learner builds and runs a QPE circuit.
- **Grader:** requires the most likely outcome to be within 2⁻ⁿ of φ and success probability ≥ 0.8 over 4096 shots; the learner must justify the number of ancillas (t ≥ n + 2) in a short note, which the AI tutor checks against the formula in lesson 8.3.
- **Module test:** the 15 pooled lesson questions. Pass at ≥ 75% plus the challenge.
