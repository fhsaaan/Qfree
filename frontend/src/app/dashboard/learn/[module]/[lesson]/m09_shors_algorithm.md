# M9. Shor's algorithm

**Level 2 (Intermediate) · ~6 h · needs: M8 · 5 lessons**

> Format and install notes: see the M0 file.

---

## 9.1 Factoring as order finding

`id: m9-l1-factoring-order-finding` · 70 min · widgets: `ReductionCalculator` · tags: `shor`, `number-theory`, `order`, `gcd`

**Objectives**
- Reduce factoring to finding the order of an element modulo N.
- Predict when the reduction succeeds and when it fails.

### Content
**Order.** For a coprime to N, the *order* r of a mod N is the smallest r > 0 with aʳ ≡ 1 (mod N).

**Reduction.** To factor an odd composite N that is not a prime power:
1. Pick a random a with 1 < a < N. If gcd(a, N) > 1, that gcd is already a factor.
2. Find the order r of a mod N (the *only* quantum step).
3. If r is even and a^{r/2} ≢ −1 (mod N), then gcd(a^{r/2} − 1, N) and gcd(a^{r/2} + 1, N) are non-trivial factors.

**Why.** Since aʳ ≡ 1, (a^{r/2} − 1)(a^{r/2} + 1) ≡ 0 (mod N), so N divides the product. If N divides neither factor alone, each shares a non-trivial factor with N. A random a succeeds with probability at least ½.

**Preprocessing.** Handle even N, prime powers, and primes classically first.

**Example.** N = 15, a = 7: powers are 7, 4, 13, 1, so r = 4. Then 7² = 49 ≡ 4, and gcd(4 − 1, 15) = 3, gcd(4 + 1, 15) = 5.

### Lab
```python
from math import gcd

def order(a, N):
    r, x = 1, a % N
    while x != 1:
        x = (x * a) % N
        r += 1
    return r

def attempt(a, N):
    g = gcd(a, N)
    if g > 1:
        return f"lucky: gcd = {g}"
    r = order(a, N)
    if r % 2:
        return f"r = {r} is odd: pick another a"
    y = pow(a, r // 2, N)
    if y == N - 1:
        return f"r = {r}, but a^(r/2) = -1 mod N: pick another a"
    return f"r = {r}: factors {gcd(y - 1, N)} x {gcd(y + 1, N)}"

for N in (15, 21):
    results = {a: attempt(a, N) for a in range(2, N)}
    coprime = [a for a in results if gcd(a, N) == 1]
    good = sum("factors" in results[a] for a in coprime)
    print(f"N = {N}: {good} of {len(coprime)} coprime choices of a give factors via order finding")
    for a in (2, 4, 7, 14):
        if a < N:
            print("   a =", a, "->", results[a])
```

**Common mistake:** Using the order when it is odd or when a^{r/2} ≡ −1. Both give trivial factors; pick another a.

### Checkpoint quiz
1. Shor reduces factoring to (a) finding the order of a mod N (b) searching (c) sorting → **a**
2. We need r even and a^{r/2} ≢ −1 because (a) otherwise the gcds give only trivial factors (b) the circuit fails (c) N must be prime → **a**
3. For N = 15, a = 7, the order is (a) 2 (b) 4 (c) 6 → **b**

**Ask the tutor:** "Why does (a^{r/2} − 1)(a^{r/2} + 1) ≡ 0 help?" · "Why is the success probability at least ½?"

---

## 9.2 Modular exponentiation

`id: m9-l2-modular-exponentiation` · 70 min · widgets: `GateCountEstimator` · tags: `modular-arithmetic`, `circuit-cost`, `permutation`

**Objectives**
- Describe the multiplication-by-a unitary and its eigenstructure.
- Explain why modular exponentiation dominates Shor's cost.

### Content
**The unitary.** Define U_a|y⟩ = |a·y mod N⟩ for y < N. It permutes the basis states, so it is unitary. Its eigenvalues are e^{2πi s/r} for s = 0, …, r − 1, with eigenstates |u_s⟩ = (1/√r) Σ_k e^{−2πi sk/r} |aᵏ mod N⟩. The starting state |1⟩ equals (1/√r) Σ_s |u_s⟩, so phase estimation on U_a with input |1⟩ returns s/r for a *random* s, which is exactly what continued fractions need.

**Controlled powers.** The circuit needs controlled-U_a^{2^j}. But U_a^{2^j} is just multiplication by a^{2^j} mod N, a *constant computed classically* by repeated squaring. No need to repeat U_a 2^j times.

**Implementation.** Each controlled modular multiplication is built from modular adders: QFT-based (Draper) adders, ripple-carry adders, and Beauregard's design uses 2n + 3 qubits and O(n³) gates for an n-bit N. Later work (windowed arithmetic, approximate residue arithmetic, and other optimizations) lowers the cost substantially. Whatever the design, **modular exponentiation is the dominant cost** of Shor's algorithm, not the QFT.

### Lab
```python
import numpy as np

def mult_unitary(a, N, n):
    """Permutation matrix of y -> a*y mod N on n qubits (states y >= N are left unchanged)."""
    U = np.zeros((2 ** n, 2 ** n))
    for y in range(2 ** n):
        U[(a * y) % N if y < N else y, y] = 1
    return U

N, a, n = 15, 7, 4
U = mult_unitary(a, N, n)
print("unitary:", np.allclose(U.T @ U, np.eye(2 ** n)))
eig = np.linalg.eigvals(U)
phases = sorted(set((np.round(np.angle(eig) / (2 * np.pi), 4) % 1).tolist()))
print("eigenphases of U_7 mod 15:", phases)                       # 0, 0.25, 0.5, 0.75  (r = 4)
print("a^(2^j) mod N for j = 0..4:", [pow(a, 2 ** j, N) for j in range(5)])     # [7, 4, 1, 1, 1]
print("Beauregard-style qubit count for a 2048-bit N:", 2 * 2048 + 3)
```

**Common mistake:** Thinking U_a must be applied 2^j times. Precompute a^{2^j} mod N classically and apply it once.

### Checkpoint quiz
1. Controlled-U_a^{2^j} is implemented as (a) one multiplication by a^{2^j} mod N, precomputed classically (b) 2^j copies of U_a (c) a Grover step → **a**
2. The dominant cost of Shor's algorithm is (a) modular exponentiation (b) the QFT (c) measurement → **a**
3. The eigenphases of U_a are of the form (a) s/r (b) random (c) 1/N → **a**

**Ask the tutor:** "Show the eigenvectors of U_7 mod 15." · "How does a QFT-based adder work?"

---

## 9.3 The full algorithm

`id: m9-l3-full-algorithm` · 70 min · widgets: `ContinuedFractionSolver` · tags: `shor`, `continued-fractions`, `post-processing`

**Objectives**
- List the steps of Shor's algorithm end to end.
- Perform the classical post-processing and handle its failure cases.

### Content
**Algorithm.**
1. Choose N and a random a (with the preprocessing from lesson 9.1).
2. Allocate **t = 2n** counting qubits (n = bit length of N, so 2ᵗ ≥ N²) and a work register holding |1⟩.
3. Apply H to the counting register and controlled-U_a^{2^j} for each counting qubit j.
4. Apply the inverse QFT and measure the counting register to get m.
5. Compute the fraction m/2ᵗ ≈ s/r and use **continued fractions** to find the closest fraction with denominator ≤ N. Its denominator is a candidate r.
6. Check aʳ ≡ 1 (mod N). If so, compute the gcds from lesson 9.1.

**Why 2n qubits?** With 2ᵗ ≥ N², any two distinct fractions with denominators below N differ by more than 1/(2·2ᵗ), so the continued-fraction expansion identifies s/r uniquely.

**Failure cases.**
- m is near 0 (s = 0): carries no information, so rerun.
- s and r share a factor: the denominator is a proper divisor of r. Try small multiples of it, or rerun.
- r is odd, or a^{r/2} ≡ −1: choose another a.
Each run succeeds with constant probability, so a few repetitions suffice.

### Lab
```python
from fractions import Fraction

def recover_order(m, t, a, N):
    """Turn a counting-register value m into the order r of a mod N (or None)."""
    r0 = Fraction(m, 2 ** t).limit_denominator(N).denominator
    if r0 == 1:                                      # m/2^t is near 0: no information
        return None
    for mult in range(1, 6):                         # s and r may share a factor: try small multiples
        if pow(a, r0 * mult, N) == 1:
            return r0 * mult
    return None

a, N, t = 7, 15, 8
for m in (0, 64, 128, 192):
    print(f"m = {m:>3}  m/2^t = {m / 2 ** t:.4f}  ->  order:", recover_order(m, t, a, N))
# m = 128 gives 1/2, whose denominator 2 is a proper divisor of r = 4: the multiple loop finds 4
```

**Common mistake:** Taking the first candidate denominator as r without checking aʳ ≡ 1 (mod N).

### Checkpoint quiz
1. A counting register of 2n qubits ensures (a) continued fractions recover s/r unambiguously (b) fewer gates (c) no noise → **a**
2. If the denominator found is a proper divisor of r, you should (a) try multiples or rerun (b) abort forever (c) trust it → **a**
3. Shor's final classical step uses (a) gcd computations (b) the QFT (c) measurement of the work register → **a**

**Ask the tutor:** "Run continued fractions on 0.1667 by hand." · "What is the success probability of one run?"

---

## 9.4 Toy runs

`id: m9-l4-toy-runs` · 70 min · widgets: `RunAndInspectHistogram` · tags: `shor`, `simulation`, `n15`, `n21`

**Objectives**
- Run the order-finding circuit for N = 15 and interpret the histogram.
- Emulate the quantum step for N = 21 and complete the factoring.

### Content
**N = 15, a = 7 (circuit).** The powers 7^{2^j} mod 15 are 7, 4, 1, 1, …, so controlled-U gates for j ≥ 2 are identity. With t = 4 counting qubits and r = 4, the counting register shows four equally likely outcomes **0, 4, 8, 12**, i.e. m/16 = s/4. Outcomes 4 and 12 give r = 4 directly; outcome 8 gives the divisor 2 and needs the multiple step; outcome 0 is a retry.

**N = 21, a = 2 (emulation).** Here r = 6 does not divide 2ᵗ, so peaks spread around multiples of 2ᵗ/6. A full circuit needs more qubits, so we emulate the quantum step with its exact output distribution. *An emulator can do this because it knows r; real hardware cannot, and that is the point of Shor's algorithm.* The classical post-processing is identical.

### Lab
```python
import numpy as np
from math import gcd
from fractions import Fraction
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

def mult_unitary(a, N, n):
    U = np.zeros((2 ** n, 2 ** n))
    for y in range(2 ** n):
        U[(a * y) % N if y < N else y, y] = 1
    return U

def qft_circuit(n):
    qc = QuantumCircuit(n)
    for target in reversed(range(n)):
        qc.h(target)
        for control in range(target):
            qc.cp(np.pi / 2 ** (target - control), control, target)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    return qc

N, a, t, n = 15, 7, 4, 4
qc = QuantumCircuit(t + n)
qc.x(t)                                                   # work register |0001> = |1>
qc.h(range(t))
for j in range(t):
    U = UnitaryGate(mult_unitary(pow(a, 2 ** j, N), N, n))
    qc.append(U.control(1), [j] + list(range(t, t + n)))
qc.append(qft_circuit(t).inverse().to_gate(), range(t))
probs = Statevector(qc).probabilities_dict(qargs=list(range(t)))
print({int(k, 2): round(float(v), 3) for k, v in sorted(probs.items()) if v > 1e-9})   # peaks at 0, 4, 8, 12

def recover_order(m, t, a, N):
    r0 = Fraction(m, 2 ** t).limit_denominator(N).denominator
    if r0 == 1:
        return None
    for mult in range(1, 6):
        if pow(a, r0 * mult, N) == 1:
            return r0 * mult
    return None

for m in (4, 8, 12):
    r = recover_order(m, t, a, N)
    y = pow(a, r // 2, N)
    print(f"m = {m:>2} -> order {r} -> factors {gcd(y - 1, N)} x {gcd(y + 1, N)}")
```

```python
import numpy as np
from math import gcd
from fractions import Fraction

def order_distribution(N, a, t):
    """Exact counting-register distribution of the order-finding circuit (emulates the quantum step)."""
    r = next(k for k in range(1, N) if pow(a, k, N) == 1)         # the emulator knows r; hardware does not
    Q = 2 ** t
    m = np.arange(Q)
    P = np.zeros(Q)
    for s in range(r):
        d = s / r - m / Q
        with np.errstate(divide="ignore", invalid="ignore"):
            amp = np.where(np.abs(d) < 1e-12, 1.0, np.sin(np.pi * Q * d) / (Q * np.sin(np.pi * d)))
        P += amp ** 2 / r
    return P / P.sum()

rng = np.random.default_rng(3)
N, a, t = 21, 2, 10                                               # t = 2n = 10 counting qubits
P = order_distribution(N, a, t)
for _ in range(6):
    m = int(rng.choice(len(P), p=P))
    r = Fraction(m, 2 ** t).limit_denominator(N).denominator
    ok = pow(a, r, N) == 1
    msg = ""
    if ok and r % 2 == 0 and pow(a, r // 2, N) != N - 1:
        y = pow(a, r // 2, N)
        msg = f"-> factors {gcd(y - 1, N)} x {gcd(y + 1, N)}"
    print(f"m = {m:>4}  m/2^t = {m / 2 ** t:.4f}  candidate r = {r}  valid = {ok}  {msg}")
```
Some runs fail (for example when s and r share a factor); rerun until one succeeds.

**Common mistake:** Concluding that a failed run means the algorithm is wrong. Individual runs fail with constant probability by design.

### Checkpoint quiz
1. For N = 15 and a = 7 with t = 4, the counting-register peaks are at (a) 0, 4, 8, 12 (b) only 0 (c) random values → **a**
2. An emulator like `order_distribution` is possible because (a) it knows r, which real hardware does not (b) it is quantum (c) it is faster than hardware → **a**
3. The order of 2 modulo 21 is (a) 2 (b) 6 (c) 21 → **b**

**Ask the tutor:** "Why does the N = 21 histogram have broader peaks?" · "How many runs do I expect before succeeding?"

---

## 9.5 Implications

`id: m9-l5-implications` · 70 min · widgets: `TimelineResourceChart` · tags: `rsa`, `ecc`, `pqc`, `harvest-now-decrypt-later`

**Objectives**
- State which cryptosystems Shor's algorithm breaks and which it does not.
- Describe current resource estimates and the post-quantum migration plan.

### Content
**What Shor breaks.** Integer factoring (RSA) and discrete logarithms (finite-field Diffie–Hellman, DSA, and elliptic-curve cryptography). Elliptic curves need *fewer* logical qubits than RSA at comparable classical security.

**What it does not break.** Symmetric ciphers and hash functions. Grover search gives only a quadratic speedup, so the idealized quantum security of an n-bit key is about n/2 bits. Using 256-bit symmetric keys leaves a comfortable margin, and Grover's deep serial circuits make attacks even less practical than the idealized count suggests.

**Resource estimates** (estimates, not demonstrations; the assumptions matter):
- Gidney and Ekerå (2019): RSA-2048 in about 8 hours with about **20 million** noisy physical qubits.
- Gidney (2025): RSA-2048 in under a week with **fewer than one million** noisy physical qubits, under the same hardware assumptions (a 2D grid with nearest-neighbor connectivity, 0.1% gate error, 1 µs surface-code cycle). The reduction came from algorithmic and error-correction improvements, not new hardware.
- No machine near this scale exists today, but estimates keep falling, so plan for the trend.

**Harvest now, decrypt later.** An adversary can store encrypted traffic today and decrypt it once a large quantum computer exists. Data with a long secrecy lifetime is already at risk.

**Migration.** NIST finalized the first post-quantum standards in 2024: **FIPS 203 (ML-KEM)** for key establishment, **FIPS 204 (ML-DSA)** and **FIPS 205 (SLH-DSA)** for signatures. NIST's draft transition guidance (IR 8547, initial public draft, November 2024) proposes deprecating quantum-vulnerable algorithms of the RSA-2048 and ECC P-256 class after 2030 and disallowing them after 2035. Authors should re-check these dates against the current final guidance. Practical steps: inventory cryptography, adopt **crypto-agility**, and deploy hybrid classical + post-quantum schemes.

**Mosca's inequality** gives a simple risk test: if the years your data must stay secret (X) plus your migration time (Y) exceed the years until a cryptographically relevant quantum computer (Z), you are already late.

### Lab
```python
def mosca_risk(secrecy_years, migration_years, years_to_crqc):
    return secrecy_years + migration_years > years_to_crqc

for secrecy, migration, crqc in [(5, 3, 15), (20, 5, 15), (10, 8, 12)]:
    status = "AT RISK" if mosca_risk(secrecy, migration, crqc) else "ok"
    print(f"secrecy={secrecy}y  migration={migration}y  CRQC in {crqc}y  ->  {status}")
```
In `TimelineResourceChart`, drag the CRQC arrival date and see which data classes become exposed.

**Common mistake:** Treating a resource estimate as a prediction of *when*. It bounds *how much* is needed, not when it will exist.

### Checkpoint quiz
1. Shor's algorithm threatens (a) RSA, finite-field Diffie–Hellman, and elliptic-curve cryptography (b) AES (c) hash functions only → **a**
2. The 2025 resource estimate for RSA-2048 is about (a) under one million noisy qubits and under a week (b) 100 qubits (c) one billion qubits → **a**
3. "Harvest now, decrypt later" means (a) adversaries store encrypted data today to decrypt later (b) hash collisions (c) side channels → **a**

**Ask the tutor:** "Why is ECC easier for Shor than RSA at the same classical security?" · "What is a hybrid key exchange?"

---

## Module challenge and level project

**Factor 15 with several choices of a.** The learner runs the order-finding circuit for a ∈ {2, 4, 7, 8, 11, 13, 14}, reports the order, and says whether each choice yields factors or fails (and why).
- **Grader:** compares the (a, r, outcome) table against the reference: a = 2, 7, 8, 13 give r = 4; a = 4, 11 give r = 2 (factors 3 and 5); a = 14 has r = 2 with 14 ≡ −1 (mod 15), which fails. Interpretation notes are checked by the AI tutor for the s/r structure of the histogram.
- **Module test:** the 15 pooled lesson questions. Pass at ≥ 75% plus the challenge.

**Level 2 project: Algorithm showdown.** For Deutsch–Jozsa, Bernstein–Vazirani, Simon, Grover, and Shor:
1. Plot classical vs quantum cost (queries or gates) as the problem size grows.
2. State the exact model for each comparison (deterministic vs randomized classical, query vs gate cost).
3. Note the assumptions that could erase the speedup (oracle cost, error correction, input loading).
4. Write a one-page summary ranking the five by "strength of evidence for real-world advantage".

**Rubric:** accuracy of the complexity statements (40%), quality of plots and data (30%), honesty about assumptions (30%).
