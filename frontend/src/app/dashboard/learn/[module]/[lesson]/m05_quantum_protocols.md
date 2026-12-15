# M5. Quantum protocols

**Level 2 (Intermediate) · ~5 h · needs: M3 · 5 lessons**

> Format and install notes: see the M0 file.

---

## 5.1 No-cloning

`id: m5-l1-no-cloning` · 60 min · widgets: `CloningAttemptDemo` · tags: `no-cloning`, `unitarity`, `security`

**Objectives**
- State the no-cloning theorem and prove it from the preservation of inner products.
- Explain why CNOT "copies" basis states but not superpositions.

### Content
**Theorem.** No physical process (no unitary U) can map |ψ⟩|0⟩ → |ψ⟩|ψ⟩ for every unknown state |ψ⟩.

**Proof sketch.** Suppose one device copies two states: U|φ⟩|0⟩ = |φ⟩|φ⟩ and U|ψ⟩|0⟩ = |ψ⟩|ψ⟩. Unitaries preserve inner products, so ⟨φ|ψ⟩ = ⟨φ|ψ⟩². The only solutions are ⟨φ|ψ⟩ = 0 or 1. A given device can copy states only from a mutually orthogonal (or identical) set, never an arbitrary unknown state.

**CNOT as a copier.** CNOT with target |0⟩ maps |0⟩|0⟩ → |0⟩|0⟩ and |1⟩|0⟩ → |1⟩|1⟩, so it copies computational-basis states. On |+⟩ it produces the Bell state (|00⟩ + |11⟩)/√2, not |+⟩|+⟩. The fidelity with |+⟩|+⟩ is only ½.

**Consequences.**
- Eavesdroppers cannot copy qubits in flight, which underlies QKD security (lesson 5.4).
- Quantum memory and communication cannot use classical fan-out or "backups".
- Quantum error correction must spread information across qubits by entangling, not copying (M14).
- If cloning were possible, entanglement could be used to signal faster than light.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def try_copy(prep):
    qc = QuantumCircuit(2)
    prep(qc)                       # prepare |psi> on qubit 0; qubit 1 starts in |0>
    qc.cx(0, 1)                    # the "copy" attempt
    return Statevector(qc)

clean = try_copy(lambda qc: qc.x(0))                  # |1>: copying works
print({str(k): float(v) for k, v in clean.probabilities_dict().items()})        # {'11': 1.0}

sv = try_copy(lambda qc: qc.h(0))                     # |+>: copying fails
want = Statevector.from_label("++")
print({str(k): round(float(v), 2) for k, v in sv.probabilities_dict().items()}) # Bell state: '00' and '11'
print("fidelity with |+>|+>:", round(abs(sv.inner(want)) ** 2, 3))              # 0.5
```

**Common mistake:** Confusing *copying an unknown state* (impossible) with *measuring and preparing a new qubit* (which loses information).

### Checkpoint quiz
1. No-cloning says (a) no unitary copies every unknown state (b) qubits cannot be measured (c) entanglement is impossible → **a**
2. CNOT with target |0⟩ copies (a) any state (b) only computational-basis states (c) nothing → **b**
3. Which application relies on no-cloning? (a) QKD security (b) Grover search (c) transpilation → **a**

**Ask the tutor:** "Why do inner products rule out cloning?" · "Does no-cloning forbid copying known states?"

---

## 5.2 Quantum teleportation

`id: m5-l2-teleportation` · 60 min · widgets: `StepThroughCircuit` · tags: `teleportation`, `bell-measurement`, `deferred-measurement`

**Objectives**
- Describe the teleportation protocol and what each party does.
- Implement it and verify the fidelity of the received state.

### Content
**Goal:** transfer an unknown qubit state |ψ⟩ from Alice to Bob using a shared Bell pair and two classical bits.

1. Alice and Bob share |Φ⁺⟩ (Alice holds q1, Bob holds q2). Alice also holds |ψ⟩ on q0.
2. Alice applies CNOT(q0 → q1) then H(q0), and measures q0, q1 to get bits (m₀, m₁).
3. She sends the two bits to Bob classically.
4. Bob applies X^{m₁} then Z^{m₀} to q2. His qubit is now |ψ⟩.

**Why it works.** After Alice's rotation, the four measurement branches each leave Bob's qubit as |ψ⟩ transformed by one of I, X, Z, or XZ. The bits tell him which Pauli to undo.

**Facts to remember.** The original state is destroyed at Alice's end (no-cloning). Bob's qubit is useless until the classical bits arrive, so nothing travels faster than light. The qubit itself is never "sent": its *information* is moved using entanglement and 2 classical bits.

**Deferred measurement.** Measuring and then classically controlling a gate is equivalent to using a *quantum*-controlled gate and measuring at the end. That gives the simple circuit below (CX and CZ in place of the classical corrections). In Qiskit you can also write the classically controlled version with `qc.if_test(...)`.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, partial_trace, state_fidelity

psi = QuantumCircuit(1); psi.ry(1.1, 0); psi.rz(0.7, 0)          # the "unknown" state
target = Statevector(psi)

qc = QuantumCircuit(3)
qc.ry(1.1, 0); qc.rz(0.7, 0)          # q0 holds |psi>   (Alice)
qc.h(1); qc.cx(1, 2)                  # Bell pair: q1 (Alice), q2 (Bob)
qc.cx(0, 1); qc.h(0)                  # Alice's Bell-basis rotation
qc.cx(1, 2); qc.cz(0, 2)              # corrections, in deferred-measurement form
bob = partial_trace(Statevector(qc), [0, 1])
print("fidelity of Bob's qubit with |psi>:", round(float(state_fidelity(bob, target)), 6))   # 1.0
```
In `StepThroughCircuit`, pause after each gate and watch Bob's reduced state.

**Common mistake:** Applying the corrections in the wrong order or with the wrong control. Z depends on q0's outcome, X on q1's.

### Checkpoint quiz
1. Teleportation needs (a) a Bell pair and 2 classical bits (b) one classical bit only (c) no classical communication → **a**
2. After teleportation, the original qubit's state is (a) preserved (b) destroyed by Alice's measurement (c) copied → **b**
3. Why can't teleportation beat the speed of light? (a) Bob needs Alice's classical bits (b) Bell pairs are slow (c) it fails over distance → **a**

**Ask the tutor:** "Show the four measurement branches." · "What changes if the Bell pair is noisy?"

---

## 5.3 Superdense coding

`id: m5-l3-superdense-coding` · 60 min · widgets: `EncodeDecodeSimulator` · tags: `superdense`, `bell-basis`, `holevo`

**Objectives**
- Encode two classical bits into one qubit using shared entanglement.
- Decode them with a Bell-basis measurement.

### Content
Superdense coding is the mirror image of teleportation: with a shared Bell pair, **one transmitted qubit carries two classical bits**.

**Encoding.** Alice and Bob share |Φ⁺⟩. Alice applies a gate to *her* qubit only:

| Bits (x, z) | Alice applies | Joint state |
|---|---|---|
| (0, 0) | I | \|Φ⁺⟩ |
| (1, 0) | X | \|Ψ⁺⟩ |
| (0, 1) | Z | \|Φ⁻⟩ |
| (1, 1) | ZX | \|Ψ⁻⟩ |

She sends her qubit to Bob. The four states are orthogonal, so a Bell-basis measurement distinguishes them perfectly.

**Decoding.** Bob applies CNOT (Alice's qubit controlling his), then H on Alice's qubit, then measures both. The outcome reveals (z, x).

A lone qubit cannot carry more than one classical bit (Holevo bound). Entanglement already shared in advance is what doubles the capacity.

### Lab
```python
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

sim = AerSimulator()

def superdense(bit_x, bit_z):
    qc = QuantumCircuit(2, 2)
    qc.h(0); qc.cx(0, 1)                      # shared Bell pair: Alice holds q0, Bob holds q1
    if bit_x: qc.x(0)                         # Alice encodes on her qubit only
    if bit_z: qc.z(0)
    qc.cx(0, 1); qc.h(0)                      # Bob's Bell-basis decoding
    qc.measure([0, 1], [0, 1])                # c0 <- q0 (bit_z), c1 <- q1 (bit_x)
    counts = sim.run(transpile(qc, sim), shots=100).result().get_counts()
    return next(iter(counts))                 # one outcome only; string is c1 c0 = bit_x bit_z

for bx in (0, 1):
    for bz in (0, 1):
        print(f"sent (x={bx}, z={bz}) -> received {superdense(bx, bz)}")
```

**Common mistake:** Thinking Alice can send two bits *without* the pre-shared pair. Without it, one qubit carries at most one bit.

### Checkpoint quiz
1. Superdense coding sends (a) 2 classical bits with 1 qubit plus a shared Bell pair (b) 1 qubit using 2 bits (c) 2 qubits using 1 bit → **a**
2. Alice's encoding gates are (a) I, X, Z, ZX on her qubit (b) CNOTs on both qubits (c) measurements → **a**
3. Bob decodes with (a) CNOT, then H, then measure (b) H only (c) X, then measure → **a**

**Ask the tutor:** "Why are the four Bell states orthogonal?" · "Compare teleportation and superdense coding."

---

## 5.4 Quantum key distribution (BB84)

`id: m5-l4-bb84-qkd` · 60 min · widgets: `BB84WithEve` · tags: `bb84`, `qkd`, `qber`, `e91`

**Objectives**
- Walk through BB84 including sifting and eavesdropper detection.
- Estimate the error rate that an intercept-resend attack causes.

### Content
BB84 lets two parties agree on a secret key with security guaranteed by physics rather than computational hardness.

1. Alice picks random bits and random bases (Z or X) and sends the matching qubits (|0⟩, |1⟩, |+⟩, |−⟩).
2. Bob measures each qubit in a randomly chosen basis.
3. **Sifting:** over a public channel they compare *bases only* and keep positions where the bases matched (about half).
4. They publicly compare a sample of the kept bits to estimate the **quantum bit error rate (QBER)**.
5. If the QBER is low, they run error correction and privacy amplification to distill a shorter secret key. If it is too high (roughly above 11% in the standard asymptotic analysis), they abort.

**Why eavesdropping is detectable.** Eve cannot copy the qubits (no-cloning) and must measure. When she guesses the wrong basis (half the time), she disturbs the state, and Bob's result disagrees with Alice's on half of those, so an intercept-resend attack produces a QBER of about **25%** on the sifted key.

**E91** is a related protocol that uses entangled pairs and a CHSH test (lesson 3.6) to certify security. Real systems add finite-size effects, detector loopholes, and authenticated classical channels. QKD is also distinct from post-quantum cryptography (M9 and the electives).

### Lab
```python
import numpy as np

rng = np.random.default_rng(42)
n = 20000

def bb84(eve: bool):
    a_bits = rng.integers(0, 2, n)
    a_bases = rng.integers(0, 2, n)                    # 0 = Z basis, 1 = X basis
    bits, bases = a_bits.copy(), a_bases.copy()         # the qubit in flight
    if eve:                                             # intercept-resend in random bases
        e_bases = rng.integers(0, 2, n)
        e_bits = np.where(e_bases == bases, bits, rng.integers(0, 2, n))   # wrong basis -> random result
        bits, bases = e_bits, e_bases                   # Eve resends what she measured
    b_bases = rng.integers(0, 2, n)
    b_bits = np.where(b_bases == bases, bits, rng.integers(0, 2, n))       # Bob: wrong basis -> random
    keep = a_bases == b_bases                           # sifting (public basis comparison)
    return int(keep.sum()), float(np.mean(a_bits[keep] != b_bits[keep]))

for eve in (False, True):
    kept, qber = bb84(eve)
    print(f"Eve={str(eve):5}  sifted bits={kept}  QBER={qber:.3f}")    # about 0.000 without Eve, about 0.25 with Eve
```
In `BB84WithEve`, toggle the eavesdropper and watch the QBER jump.

**Common mistake:** Assuming Alice and Bob share the key *before* the protocol. They share only the *bases*, publicly, after the quantum transmission.

### Checkpoint quiz
1. In BB84, Alice and Bob keep the bits where (a) their bases matched (b) the bits were equal (c) Eve measured → **a**
2. Intercept-resend by Eve causes a QBER of about (a) 0% (b) 25% (c) 50% → **b**
3. Eavesdropping is detected because (a) measuring in the wrong basis disturbs the state (b) Eve is slow (c) bases are secret → **a**

**Ask the tutor:** "What is privacy amplification?" · "How does E91 certify security?"

---

## 5.5 Quantum networking overview

`id: m5-l5-quantum-networking` · 60 min · widgets: `NetworkDiagram` · tags: `entanglement-swapping`, `repeaters`, `networks`

**Objectives**
- Explain entanglement swapping and why long-distance links need repeaters.
- Simulate entanglement swapping.

### Content
**Why direct links fail.** Optical fiber loses roughly 0.2 dB per kilometre, so the surviving fraction of photons falls exponentially with distance (about 1% at 100 km, around 10⁻¹⁰ at 500 km). Classical networks amplify; quantum networks cannot clone, so they cannot amplify a qubit.

**Entanglement swapping.** Start with two Bell pairs A–B and C–D. Perform a Bell measurement on B and C. The outer qubits A and D, which never interacted, become entangled. It is teleportation applied to half of an entangled pair.

**Quantum repeaters.** Split a long link into short segments, create entanglement across each, store it in quantum memories, and chain the segments with swapping. Error-corrected or purified links extend this further.

**Network applications.** QKD across nodes, distributed quantum computing, clock synchronization, and blind quantum computing. Open engineering problems include memory lifetime, transduction between matter qubits and photons, and rate.

### Lab
```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, partial_trace, state_fidelity

qc = QuantumCircuit(4)
qc.h(0); qc.cx(0, 1)                      # pair A: q0-q1
qc.h(2); qc.cx(2, 3)                      # pair B: q2-q3
qc.cx(1, 2); qc.h(1)                      # Bell measurement on the middle qubits (deferred form)
qc.cx(2, 3); qc.cz(1, 3)                  # corrections on q3
ends = partial_trace(Statevector(qc), [1, 2])          # keep q0 and q3

ref = QuantumCircuit(2); ref.h(0); ref.cx(0, 1)
print("fidelity of (q0, q3) with a Bell pair:", round(float(state_fidelity(ends, Statevector(ref))), 6))   # 1.0

for km in (50, 100, 300, 1000):
    print(f"{km:>5} km of fiber: transmission = {10 ** (-0.2 * km / 10):.2e}")
```

**Common mistake:** Expecting a quantum amplifier to fix loss. No-cloning forbids it, so entanglement must be *distributed in segments* instead.

### Checkpoint quiz
1. Entanglement swapping (a) entangles two qubits that never interacted (b) copies a state (c) removes noise → **a**
2. Direct long-distance transmission fails because (a) loss grows exponentially with length and qubits cannot be amplified by cloning (b) photons are slow (c) fibers are opaque → **a**
3. A quantum repeater uses (a) entanglement swapping and quantum memories (b) classical amplifiers (c) cloning → **a**

**Ask the tutor:** "Why does swapping reduce to teleportation?" · "What limits repeater rates today?"

---

## Module challenge and grader spec

**Teleportation and BB84.**
1. Teleport an arbitrary state given by Bloch angles (θ, φ). **Grader:** the fidelity between the received state and the target must be ≥ 0.99 for three hidden states.
2. Implement BB84 on 2000 qubits with a configurable eavesdropper. **Grader:** with Eve absent, QBER < 0.02; with intercept-resend Eve present, QBER within 0.25 ± 0.04; the learner's code must also report whether to abort at a 0.11 threshold.
- **Module test:** the 15 pooled lesson questions. Pass at ≥ 75% plus both tasks.
