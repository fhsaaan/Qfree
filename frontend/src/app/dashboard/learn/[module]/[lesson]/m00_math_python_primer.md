# M0. Math and Python primer

**Level 0 · ~9 h · needs: none · 6 lessons**

> **Format (applies to every module file).** Each lesson has a metadata line, objectives, content, a lab with runnable code, a common mistake, a 3-question checkpoint quiz, and AI tutor prompts. The module test is the pooled lesson quiz questions. Code blocks are self-contained and tested on Python 3.10+. Install once: `pip install qiskit qiskit-aer cirq-core pennylane numpy scipy matplotlib scikit-learn`.

---

## 0.1 Complex numbers

`id: m0-l1-complex-numbers` · 90 min · widgets: `ComplexPlane` · tags: `complex`, `phase`, `euler`

**Objectives**
- Add, multiply, and conjugate complex numbers, and convert between rectangular and polar form.
- Explain why a phase factor e^{iθ} rotates a number without changing its size.

### Content
A complex number is z = a + bi with i² = −1. Plot it as the point (a, b). Its **modulus** is |z| = √(a² + b²), its **argument** is arg z = atan2(b, a), and its **conjugate** is z* = a − bi, so z·z* = |z|².

**Euler's formula:** e^{iθ} = cos θ + i sin θ. Every complex number can be written z = r·e^{iθ}. Multiplying two complex numbers multiplies their moduli and *adds* their angles, so multiplying by e^{iθ} rotates a point by θ.

Key values: e^{iπ} = −1, e^{iπ/2} = i, e^{iπ/4} = (1 + i)/√2, and |e^{iθ}| = 1 for every real θ.

Why this matters: qubit amplitudes are complex numbers. Probabilities come from |amplitude|², so the angle (phase) is invisible to a single measurement, but phases decide how amplitudes add or cancel (interference). That is the engine of every quantum algorithm in this course.

### Lab
```python
import numpy as np

z = (1 + 1j) / np.sqrt(2)
print(abs(z), np.angle(z), np.pi / 4)               # modulus 1, angle pi/4
w = np.exp(1j * np.pi / 2)                          # phase factor, equals i
print(np.round(z * w, 3), np.angle(z * w) / np.pi)  # angles add: 3pi/4 -> 0.75
print(z * np.conj(z))                               # |z|^2 = 1
```
Then, in the `ComplexPlane` widget, multiply two points and watch the angles add.

**Common mistake:** Thinking the phase e^{iθ} changes the *size* of a number. It only rotates it.

### Checkpoint quiz
1. |3 + 4i| = ? (a) 5 (b) 7 (c) 25 → **a**
2. e^{iπ} = ? (a) 1 (b) −1 (c) i → **b**
3. Multiplying z by e^{iπ/2} does what to its position? (a) doubles its distance (b) rotates it 90° counterclockwise (c) reflects it across the real axis → **b**

**Ask the tutor:** "Why is |e^{iθ}| = 1 for every real θ?" · "Show complex multiplication geometrically."

---

## 0.2 Vectors and Dirac notation

`id: m0-l2-vectors-dirac` · 90 min · widgets: `BasisExplorer` · tags: `vectors`, `inner-product`, `dirac`

**Objectives**
- Compute inner products, norms, and projections of complex vectors.
- Read and write kets, bras, and outer products.

### Content
A **ket** |ψ⟩ is a column vector in ℂⁿ. Its **bra** ⟨ψ| is the conjugate transpose (a row). The **inner product** is ⟨φ|ψ⟩ = Σᵢ φᵢ* ψᵢ and the **norm** is ‖ψ‖ = √⟨ψ|ψ⟩.

The computational basis is |0⟩ = (1, 0)ᵀ and |1⟩ = (0, 1)ᵀ. Any vector expands as |ψ⟩ = α|0⟩ + β|1⟩ with α = ⟨0|ψ⟩ and β = ⟨1|ψ⟩. A second orthonormal basis is |±⟩ = (|0⟩ ± |1⟩)/√2, and ⟨+|−⟩ = 0.

The **outer product** |φ⟩⟨ψ| is a matrix. |0⟩⟨0| is a **projector**: it keeps the |0⟩ component and removes the rest.

Changing basis means taking inner products with the new basis vectors: the amplitude of |ψ⟩ along |+⟩ is ⟨+|ψ⟩.

### Lab
```python
import numpy as np

k0, k1 = np.array([1, 0]), np.array([0, 1])
plus, minus = (k0 + k1) / np.sqrt(2), (k0 - k1) / np.sqrt(2)
print(np.vdot(plus, minus))                  # 0 -> orthogonal
psi = np.array([1, 1j]) / np.sqrt(2)
print(np.vdot(psi, psi).real)                # norm squared = 1
print(np.vdot(plus, psi), abs(np.vdot(plus, psi)) ** 2)   # amplitude along |+>, weight 0.5
P0 = np.outer(k0, k0.conj())                 # projector |0><0|
print(P0 @ psi)
```

**Common mistake:** Forgetting the complex conjugate in the inner product. ⟨ψ|ψ⟩ must be real and non-negative; `np.vdot` conjugates its first argument, `np.dot` does not.

### Checkpoint quiz
1. ⟨0|1⟩ = ? (a) 0 (b) 1 (c) −1 → **a**
2. The norm of (|0⟩ + i|1⟩)/√2 is (a) 1/2 (b) 1 (c) √2 → **b**
3. `np.vdot(a, b)` differs from `np.dot(a, b)` because it (a) conjugates a (b) conjugates b (c) normalizes → **a**

**Ask the tutor:** "Why do we conjugate the first vector in an inner product?" · "Explain |0⟩⟨0| as a projector."

---

## 0.3 Matrices and unitaries

`id: m0-l3-matrices-unitaries` · 90 min · widgets: `MatrixOnVector` · tags: `matrix`, `unitary`, `hermitian`, `tensor`

**Objectives**
- Multiply matrices, take adjoints, and test for unitary and Hermitian structure.
- Build multi-qubit vectors and operators with the Kronecker product.

### Content
A matrix A maps vectors to vectors, and (AB)ψ = A(Bψ). Matrix multiplication does not commute in general. The **adjoint** A† is the conjugate transpose.

- **Unitary:** U†U = I. Unitaries preserve norms and inner products, so they are exactly the reversible, probability-preserving transformations. Every quantum gate is unitary. The eigenvalues of a unitary have modulus 1.
- **Hermitian:** A = A†. Hermitian matrices have real eigenvalues and represent measurable quantities (observables).

The **Kronecker (tensor) product** A ⊗ B builds operators on composite systems. (A ⊗ B)(|a⟩ ⊗ |b⟩) = A|a⟩ ⊗ B|b⟩. Sizes multiply: a 2×2 ⊗ 2×2 is 4×4, and |0⟩ ⊗ |1⟩ = |01⟩ = (0, 1, 0, 0)ᵀ.

### Lab
```python
import numpy as np

X = np.array([[0, 1], [1, 0]]); Z = np.diag([1, -1]); I = np.eye(2)
H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
for name, U in [("X", X), ("Z", Z), ("H", H)]:
    print(name, "unitary:", np.allclose(U.conj().T @ U, I), "| hermitian:", np.allclose(U, U.conj().T))
print("XZ == ZX ?", np.allclose(X @ Z, Z @ X))        # False: order matters
print(np.linalg.eigvalsh(H).round(3))                  # [-1.  1.]
k0, k1 = np.array([1, 0]), np.array([0, 1])
print(np.kron(k0, k1))                                 # |01> = [0 1 0 0]
print(np.kron(X, I).shape)                             # (4, 4)
```

**Common mistake:** Assuming AB = BA. Gate order changes the result.

### Checkpoint quiz
1. Which property do all quantum gates share? (a) Hermitian (b) unitary (c) diagonal → **b**
2. The Kronecker product of a 2×2 and a 4×4 matrix has shape (a) 6×6 (b) 8×8 (c) 16×16 → **b**
3. For the Pauli matrices, XZ compared with ZX is (a) equal (b) opposite in sign (c) different by a factor i → **b**

**Ask the tutor:** "Why must quantum gates be unitary?" · "Walk me through a Kronecker product by hand."

---

## 0.4 Probability and sampling

`id: m0-l4-probability-sampling` · 90 min · widgets: `DiceSampler` · tags: `probability`, `shots`, `statistics`

**Objectives**
- Compute expectation and variance for a discrete distribution.
- Estimate how many samples (shots) a target precision needs.

### Content
A discrete distribution assigns pᵢ ≥ 0 to outcomes with Σpᵢ = 1. The **expectation** is E[X] = Σ pᵢxᵢ and the **variance** is E[X²] − E[X]².

For a yes/no event with probability p, the average of N independent trials has **standard error** √(p(1 − p)/N). Quadrupling the samples halves the error. With 1000 shots and p = 0.5 the estimate is 0.5 ± 0.016.

The law of large numbers says the sample mean converges to the true mean. In quantum computing every measurement is one sample, so results are statistics: you run a circuit many times (shots) and estimate probabilities from the counts. Quantum probabilities come from squared amplitudes (the Born rule, M1).

### Lab
```python
import numpy as np

rng = np.random.default_rng(seed=7)
p = 0.5
for shots in (100, 1_000, 10_000, 100_000):
    est = rng.binomial(shots, p) / shots
    print(shots, round(est, 4), "std error ~", round(np.sqrt(p * (1 - p) / shots), 4))
vals = np.arange(1, 7)
print("E[fair die] =", (vals / 6).sum())               # 3.5
```
In `DiceSampler`, change the shot count and watch the histogram settle.

**Common mistake:** Expecting a finite sample to match the probability exactly. Fluctuations of order 1/√N are normal.

### Checkpoint quiz
1. The standard error of an estimated probability with N shots scales as (a) 1/N (b) 1/√N (c) 1/N² → **b**
2. Is {0.2, 0.3, 0.6} a valid probability distribution? (a) yes (b) no, it sums to 1.1 (c) no, it has a negative entry → **b**
3. To cut shot noise by 10× you need (a) 10× the shots (b) 100× the shots (c) 1000× the shots → **b**

**Ask the tutor:** "How many shots do I need for ±0.01 precision?" · "Why does error scale as 1/√N?"

---

## 0.5 Python and NumPy

`id: m0-l5-python-numpy` · 90 min · widgets: `CodeSandbox` · tags: `python`, `numpy`, `tooling`

**Objectives**
- Create and manipulate complex arrays, and use `@`, `np.kron`, and `np.linalg`.
- Write small tested helper functions and make a plot.

### Content
Tooling: use a virtual environment (`python -m venv .venv`) and `pip install`. In the platform editor, packages are preinstalled; press Run and read the output panel.

NumPy essentials for this course:
- Arrays have a `shape` and `dtype`. Quantum amplitudes are `complex128`.
- `A @ B` is matrix multiplication; `A * B` is element-wise. `np.kron(A, B)` is the tensor product.
- Never compare floats with `==`. Use `np.allclose(a, b)`.
- `np.linalg.eigh` is for Hermitian matrices and `np.linalg.eig` for general ones.
- Seed random generators (`np.random.default_rng(seed)`) so results are reproducible.
- Matplotlib draws plots; `savefig` works in any environment.

### Lab
Write two helpers used throughout the course.
```python
import numpy as np
import matplotlib
matplotlib.use("Agg")            # headless backend; omit this line in a notebook
import matplotlib.pyplot as plt

def ket(bits: str) -> np.ndarray:
    """State vector |bits>, e.g. ket('01') -> [0, 1, 0, 0]."""
    v = np.array([1.0])
    for b in bits:
        v = np.kron(v, np.array([1, 0]) if b == "0" else np.array([0, 1]))
    return v

def is_unitary(U, tol=1e-10) -> bool:
    return np.allclose(U.conj().T @ U, np.eye(len(U)), atol=tol)

print(ket("101"))                                   # a 1 at index 5
theta = np.linspace(0, 2 * np.pi, 200)
plt.plot(theta, np.cos(theta / 2) ** 2)
plt.xlabel("theta"); plt.ylabel("P(0)"); plt.savefig("p0.png")
```

**Common mistake:** Using `*` when you mean `@`. The result has the right shape for scalars but the wrong meaning.

### Checkpoint quiz
1. Why use `np.allclose` instead of `==`? (a) floating-point rounding (b) speed (c) complex numbers → **a**
2. In NumPy, `a @ b` is (a) element-wise product (b) matrix product (c) Kronecker product → **b**
3. The natural dtype for quantum amplitudes is (a) int (b) float32 (c) complex128 → **c**

**Ask the tutor:** "Why does my `ket` function return floats?" · "Show me how to vectorize this loop."

---

## 0.6 Classical computing refresher

`id: m0-l6-classical-refresher` · 90 min · widgets: `TruthTableBuilder` · tags: `logic`, `reversible`, `big-o`

**Objectives**
- Decide whether a classical gate is reversible and explain why quantum gates must be.
- Compare growth rates (polynomial vs exponential) and name what "efficient" means.

### Content
Classical gates (AND, OR, NOT, XOR, NAND) act on bits. NAND alone is universal. A gate is **reversible** if its truth table is a bijection: distinct inputs give distinct outputs. NOT and CNOT are reversible. AND is not: inputs 00, 01, 10 all give 0, so information is erased.

The **Toffoli** (CCNOT) gate flips the third bit when the first two are 1. With the target set to 0 it computes AND, so reversible circuits can compute anything classical circuits can, using extra "ancilla" bits. Quantum gates are unitary and therefore reversible, so quantum circuits compute this way. (Landauer's principle ties irreversible bit erasure to a minimum heat cost.)

**Big-O:** T(N) = O(f(N)) bounds growth. Polynomial running times (N, N²) are called *efficient*; exponential ones (2ⁿ) are not. 2⁵⁰ ≈ 10¹⁵. Speedups in this course are stated this way: Grover gives O(√N) vs O(N); Shor gives polynomial vs the best-known super-polynomial classical time.

### Lab
```python
from itertools import product

def is_reversible(f, n):
    outs = [f(x) for x in product([0, 1], repeat=n)]
    return len(set(outs)) == len(outs)

AND  = lambda x: (x[0] & x[1],)
CNOT = lambda x: (x[0], x[0] ^ x[1])
TOFF = lambda x: (x[0], x[1], x[2] ^ (x[0] & x[1]))
print(is_reversible(AND, 2), is_reversible(CNOT, 2), is_reversible(TOFF, 3))   # False True True
for a, b in product([0, 1], repeat=2):
    print(a, b, "->", TOFF((a, b, 0))[2])           # Toffoli with target 0 computes AND
```

**Common mistake:** Calling any 1-in/1-out circuit "reversible". Reversibility is about the whole truth table being a bijection.

### Checkpoint quiz
1. Which gate is reversible? (a) AND (b) OR (c) CNOT → **c**
2. A Toffoli gate with target 0 computes (a) XOR (b) AND (c) NOT → **b**
3. A running time of 2ⁿ is called (a) polynomial (b) exponential (c) linear → **b**

**Ask the tutor:** "Why is erasing a bit irreversible?" · "Give examples of polynomial vs exponential growth."

---

## Module challenge and grader spec

**Diagnostic placement test (20 questions).** The 18 quiz questions above plus two coding items: implement `is_unitary(U)` and `ket(bits)`.
- **Grader:** runs hidden matrices and bitstrings; passes when outputs match with `np.allclose`.
- **Pass rule:** ≥ 80% skips straight to M1. Lower scores route the missed concept tags to lessons 0.1–0.6 through the recommender.
