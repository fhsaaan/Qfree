# M12. Quantum machine learning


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

