# Quantum Computing and Algorithms: Complete Curriculum

16 core modules (M0–M15), about 90 lessons, about 113 h, plus 5 electives and a capstone.

## Contents

- [1. Level map](#1-level-map)
- [2. Lesson template](#2-lesson-template-every-lesson)
- [Level 0: Foundations](#level-0-foundations)
- [Level 1: Beginner](#level-1-beginner)
- [Level 2: Intermediate](#level-2-intermediate)
- [Level 3: Advanced](#level-3-advanced)
- [Level 4: Electives and capstone](#level-4-electives-and-capstone)
- [3. Prerequisite graph](#3-prerequisite-graph)
- [4. Assessment and progression rules](#4-assessment-and-progression-rules)
- [5. Learning paths](#5-learning-paths)
- [6. Content schema](#6-content-schema)

---

## 1. Level map

| Level | Tag | Modules | Hours | Exit outcome |
|---|---|---|---|---|
| 0 Foundations | Prep | M0 | ~9 | Math and Python ready (skippable via diagnostic) |
| 1 Beginner | Beginner | M1–M4 | ~23 | Explain qubits, superposition, entanglement, measurement. Build and run circuits in Qiskit, Cirq, PennyLane |
| 2 Intermediate | Intermediate | M5–M9 | ~33 | Implement and analyze protocols, Deutsch–Jozsa, Bernstein–Vazirani, Simon, Grover, QFT, QPE, Shor |
| 3 Advanced | Advanced | M10–M15 | ~48 | Build hybrid algorithms, handle noise, compile for hardware, judge real-world advantage |
| 4 Specialization | Advanced | E1–E5, capstone | ~40–60 | Domain project or research-grade capstone |

## 2. Lesson template (every lesson)

| Block | Content | Time |
|---|---|---|
| Objectives | 2–3 measurable goals, prerequisite chips | 1 min |
| Theory | MDX + KaTeX, with "Key idea" and "Common mistake" callouts | 10–15 min |
| Interactive demo | Embedded live circuit, Bloch sphere, or plot | 5 min |
| Guided lab | Step-by-step build, runnable on any backend | 10–15 min |
| Checkpoint quiz | 3–5 questions, tagged by concept | 5 min |
| AI tutor hooks | Suggested questions, context-aware hints | n/a |
| Recap | Cheat sheet, further reading | 2 min |

Each module adds one auto-graded coding challenge. Source texts for authors: Nielsen & Chuang; Mermin, *Quantum Computer Science*; Preskill's lecture notes; Cerezo et al., *Variational quantum algorithms* (2021); Bharti et al., *Noisy intermediate-scale quantum algorithms* (2022).

---

## Level 0: Foundations

### M0. Math and Python primer · ~9 h · needs: none

**Outcome:** Work fluently with complex numbers, vectors, matrices, tensor products, probability, NumPy.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 0.1 | **Complex numbers**: algebra, polar form, Euler's formula, phase | Complex-plane plotter |
| 0.2 | **Vectors and Dirac notation**: inner product, norm, orthonormal bases, bra-ket | Basis-change explorer |
| 0.3 | **Matrices and unitaries**: multiplication, unitary vs Hermitian, eigenvalues, Kronecker product | Matrix-on-vector visualizer |
| 0.4 | **Probability and sampling**: distributions, expectation, variance, law of large numbers | Dice/coin sampler |
| 0.5 | **Python and NumPy**: arrays, linear algebra, plotting, editor tour | Code sandbox |
| 0.6 | **Classical computing refresher**: logic gates, reversible logic, Big-O | Truth-table builder |

**Assessment:** 20-question diagnostic. A score of 80% or more skips to M1. Lower scores get targeted lessons.

---

## Level 1: Beginner

### M1. Qubits and measurement · ~5 h · needs: M0

**Outcome:** Describe a qubit state, place it on the Bloch sphere, predict measurement statistics.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 1.1 | **Why quantum computing**: classical limits, history, application map, hype vs reality | Timeline and use-case cards |
| 1.2 | **Bits vs qubits**: state vector, superposition, normalization | State builder with sliders |
| 1.3 | **Bloch sphere**: θ, φ, poles, equator, global vs relative phase | 3D Bloch sphere |
| 1.4 | **Measurement**: Born rule, collapse, Z/X/Y bases | Repeated-measurement histogram |
| 1.5 | **Physical qubits**: superconducting, trapped-ion, photonic, neutral-atom, spin; coherence time | Platform comparison cards |

**Assessment:** 10-question quiz. Challenge: predict the histogram for a given state.

### M2. Single-qubit gates · ~6 h · needs: M1

**Outcome:** Compose single-qubit gates and track the state on the Bloch sphere.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 2.1 | **Gates as unitaries**: matrix action, reversibility, Pauli X, Y, Z | Gate-matrix viewer |
| 2.2 | **Hadamard and interference**: basis change, H·H = I, constructive vs destructive paths | Circuit + Bloch sphere |
| 2.3 | **Phase gates**: Z, S, T, P(φ), relative-phase effects | Phase wheel |
| 2.4 | **Rotations and universality**: Rx, Ry, Rz, U(θ, φ, λ) | Angle sliders with Bloch trace |
| 2.5 | **Composition and identities**: circuit order vs matrix order, HXH = Z, decomposition | Identity checker |

**Assessment:** Prepare a target state with the fewest gates, graded by fidelity ≥ 0.99.

### M3. Multi-qubit systems and entanglement · ~7 h · needs: M2

**Outcome:** Build and analyze entangled states, and explain why they cannot be described qubit by qubit.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 3.1 | **Composite systems**: tensor products, 2-qubit basis, qubit ordering (Qiskit little-endian vs textbook) | 2-qubit state table |
| 3.2 | **Controlled gates**: CNOT, CZ, SWAP, controlled-U | Drag-and-drop with live state |
| 3.3 | **Entanglement**: Bell, GHZ, W states; separable vs entangled | Bell-state builder |
| 3.4 | **Multi-qubit measurement**: partial measurement, marginals, correlations | Histogram with marginal toggle |
| 3.5 | **Reversible logic**: Toffoli, Fredkin, AND/OR/XOR from quantum gates | Truth-table verifier |
| 3.6 | **Nonlocality**: Bell inequalities, CHSH game (classical 75% vs quantum ≈ 85%) | CHSH simulator |

**Assessment:** Build Bell and n-qubit GHZ states, graded on output distribution.

### M4. Circuit model and SDK literacy · ~5 h · needs: M3

**Outcome:** Express the same circuit in three SDKs and OpenQASM, and read simulation output correctly.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 4.1 | **Circuit model**: registers, width, depth, gate count, classical control | Circuit metrics panel |
| 4.2 | **Qiskit**: QuantumCircuit, Aer, Sampler/Estimator primitives | Code template |
| 4.3 | **Cirq**: Circuit, Moment, simulators | Code template |
| 4.4 | **PennyLane**: devices, QNode, measurements | Code template |
| 4.5 | **OpenQASM 3 and portability**: export/import, cross-framework conversion, qBraid | Side-by-side converter |
| 4.6 | **Simulation and statistics**: statevector vs shot-based, sampling error, seeds | Shots-vs-error plot |

**Assessment:** The same Bell circuit in all three frameworks.

**Level 1 project:** Quantum random-number generator with chi-square tests, plus a CHSH test report.

---

## Level 2: Intermediate

### M5. Quantum protocols · ~5 h · needs: M3

**Outcome:** Implement teleportation, superdense coding, and BB84.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 5.1 | **No-cloning**: statement, proof sketch, consequences | Cloning-attempt demo |
| 5.2 | **Teleportation**: circuit, classical correction, deferred measurement | Step-through circuit |
| 5.3 | **Superdense coding**: 2 classical bits over 1 qubit | Encode/decode simulator |
| 5.4 | **Quantum key distribution**: BB84, sifting, eavesdropper detection (QBER), E91 intro | BB84 with adjustable Eve |
| 5.5 | **Quantum networking overview**: entanglement swapping, repeaters | Network diagram |

**Assessment:** Teleport an arbitrary state (fidelity check). BB84 eavesdropper-detection challenge.

### M6. Oracle-based algorithms · ~8 h · needs: M3, M4

**Outcome:** Build oracles and explain query-complexity speedups.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 6.1 | **Oracles and phase kickback**: bit vs phase oracles, query model | Oracle builder |
| 6.2 | **Deutsch**: 1 query vs 2 | Function table to circuit |
| 6.3 | **Deutsch–Jozsa**: constant vs balanced, 1 vs 2^(n−1)+1 queries | Oracle picker with result |
| 6.4 | **Bernstein–Vazirani**: hidden bit string in one query | Hidden-string challenge |
| 6.5 | **Simon's algorithm**: hidden XOR mask, exponential separation, GF(2) post-processing | Linear-system solver on samples |
| 6.6 | **Complexity primer**: P, BPP, BQP, query vs time complexity, oracle separations | Complexity-class map |

**Assessment:** Build oracles from function tables. The grader checks outputs.

### M7. Grover's search and amplitude amplification · ~7 h · needs: M6

**Outcome:** Implement Grover, tune iteration count, construct oracles for real problems.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 7.1 | **Unstructured search**: classical Ω(N) bound, problem framing | Query counter, classical vs quantum |
| 7.2 | **Oracle and diffuser**: phase oracle, inversion about the mean | Step-through Grover circuit |
| 7.3 | **Geometry of Grover**: 2D rotation picture, optimal iterations ≈ (π/4)√(N/M), overshoot | Amplitude plot with iteration slider |
| 7.4 | **Multiple and unknown solutions**: M > 1, quantum counting | Solution-count tuner |
| 7.5 | **Amplitude amplification**: generalization, amplitude estimation intro | Amplification demo |
| 7.6 | **Applications**: SAT, Sudoku, graph coloring, oracle construction, practical caveats | Puzzle-to-oracle view |

**Assessment:** Grover on 3–4 qubits, graded by success probability. Mini-project: 2×2 Sudoku or 3-coloring solver.

### M8. QFT and phase estimation · ~7 h · needs: M6

**Outcome:** Build the QFT and use QPE to extract eigenphases.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 8.1 | **Fourier refresher**: DFT, frequency vs period | Signal/DFT plotter |
| 8.2 | **Quantum Fourier Transform**: math, circuit (H, controlled-phase, SWAP), O(n²) gates, inverse QFT, approximate QFT | QFT circuit builder |
| 8.3 | **Phase estimation**: eigenvalues, circuit, precision vs ancilla count | Phase-bit histogram |
| 8.4 | **QPE in practice**: non-eigenstate input, success probability, iterative QPE | Precision/ancilla slider |
| 8.5 | **Period finding**: modular arithmetic, periodic functions, QFT peaks | Period-peak visualizer |

**Assessment:** Estimate the phase of T, S, or Rz to n bits and compare to the exact value.

### M9. Shor's algorithm · ~6 h · needs: M8

**Outcome:** Explain and run the full factoring pipeline, and state its cryptographic implications.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 9.1 | **Factoring as order finding**: reduction, gcd, required number theory | Reduction calculator |
| 9.2 | **Modular exponentiation**: controlled modular multipliers, circuit cost | Gate-count estimator |
| 9.3 | **Full algorithm**: QPE on U_a, continued fractions, failure cases | Continued-fraction solver |
| 9.4 | **Toy runs**: factor 15 (21 as stretch) on simulators | Run and inspect histogram |
| 9.5 | **Implications**: RSA/ECC exposure, logical-qubit estimates, harvest-now-decrypt-later, PQC pointers | Timeline/resource chart |

**Assessment:** Factor 15 with several choices of *a* and interpret the histograms.

**Level 2 project:** "Algorithm showdown": classical vs quantum query and time comparison for DJ, Simon, Grover, and Shor, with plots and a write-up.

---

## Level 3: Advanced

### M10. Variational and hybrid algorithms · ~9 h · needs: M3, M4

**Outcome:** Build, train, and debug parameterized circuits.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 10.1 | **NISQ and the hybrid loop**: parameterized circuits, cost function, classical optimizer | Live optimization loop |
| 10.2 | **Observables and expectation values**: Pauli strings, Hamiltonians as Pauli sums, measurement grouping, shot noise | Pauli-decomposition tool |
| 10.3 | **Ansatz design**: hardware-efficient, problem-inspired, UCC; expressibility vs trainability | Ansatz gallery (depth, params) |
| 10.4 | **Optimizers and gradients**: COBYLA, SPSA, Adam, parameter-shift rule, autodiff | Optimizer race plot |
| 10.5 | **VQE**: H₂ and small molecules, energy vs exact diagonalization | Energy-convergence plot |
| 10.6 | **Training pitfalls**: barren plateaus, local minima, initialization, debugging | Landscape slice viewer |

**Assessment:** VQE for the 2-qubit H₂ Hamiltonian within chemical accuracy (1.6 mHa) of exact. Compare two ansätze and two optimizers.

### M11. Quantum optimization · ~8 h · needs: M10

**Outcome:** Map problems to Hamiltonians and solve them with QAOA.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 11.1 | **Problems as Hamiltonians**: MaxCut, QUBO, Ising mapping | Graph-to-Hamiltonian converter |
| 11.2 | **QAOA**: cost and mixer unitaries, depth p, circuit construction | QAOA circuit generator |
| 11.3 | **Parameter landscapes**: initialization, layerwise training, parameter transfer | (γ, β) heatmap |
| 11.4 | **Quantum annealing**: adiabatic theorem, annealing vs gate model | Anneal-schedule animation |
| 11.5 | **Benchmarking against classical**: approximation ratio, greedy and Goemans–Williamson baselines, honest claims | Benchmark table builder |
| 11.6 | **Extensions**: constrained problems, warm starts, Grover-based minimum finding (Dürr–Høyer) | Variant comparison |

**Assessment:** QAOA MaxCut on 4–6-node graphs, graded by approximation ratio.

### M12. Quantum machine learning · ~8 h · needs: M10

**Outcome:** Build quantum classifiers and kernels, and evaluate them against classical baselines.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 12.1 | **Data encoding**: basis, angle, amplitude, IQP-style feature maps | Encoding visualizer |
| 12.2 | **Quantum kernels**: kernel estimation, QSVM, kernel alignment | Kernel-matrix heatmap |
| 12.3 | **Variational classifiers and QNNs**: circuit as model, loss, training loop | Decision-boundary plot |
| 12.4 | **Hybrid training**: PennyLane with PyTorch/JAX, batching, gradients | Training dashboard |
| 12.5 | **Generalization and trainability**: expressibility, barren plateaus, overfitting | Expressibility gauge |
| 12.6 | **Reality check**: dequantization, data-loading bottleneck, where advantage may exist | Claims-vs-evidence table |

**Assessment:** Classify a 2D dataset (moons or circles) and compare against a classical SVM.

### M13. Advanced algorithms · ~8 h · needs: M8, M10

**Outcome:** Understand simulation, walks, estimation, and linear-algebra algorithms, and their assumptions.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 13.1 | **Hamiltonian simulation**: Trotter–Suzuki, error scaling, time-evolution circuits | Trotter error vs steps |
| 13.2 | **Quantum walks**: discrete and continuous, spreading, graph search | Walk vs random-walk plot |
| 13.3 | **Amplitude estimation**: QAE, Monte Carlo quadratic speedup, finance example | Precision plot |
| 13.4 | **HHL and linear systems**: algorithm, conditioning, input/output caveats | Condition-number explorer |
| 13.5 | **Block-encoding, QSP, QSVT (survey)**: unifying framework | Concept map |
| 13.6 | **Choosing an algorithm**: exponential vs quadratic vs heuristic speedup, assumptions, resources | Decision matrix |

**Assessment:** Trotterize a transverse-field Ising chain and plot error vs steps. Compare a quantum walk to a classical random walk on a cycle.

### M14. Noise, mitigation, and error correction · ~9 h · needs: M3, M4

**Outcome:** Simulate noise, mitigate it, and explain how error correction works.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 14.1 | **Noise sources**: T1/T2, gate error, readout error, crosstalk, calibration data | Calibration viewer |
| 14.2 | **Density matrices and channels**: mixed states, purity, Kraus operators, depolarizing, amplitude damping | Bloch-ball shrinkage demo |
| 14.3 | **Noisy simulation**: noise models in Aer/Cirq/PennyLane, fidelity metrics | Noise-level slider |
| 14.4 | **Error mitigation**: readout correction, ZNE, PEC, dynamical decoupling | Before/after plot |
| 14.5 | **Error-correcting codes**: bit-flip, phase-flip, Shor 9-qubit code, syndrome extraction | Inject-and-correct simulator |
| 14.6 | **Stabilizers and surface code**: stabilizer formalism, logical qubits, thresholds, fault tolerance, magic states | Surface-code lattice viewer |

**Assessment:** Bell-state fidelity vs noise level. 3-qubit repetition code with injected errors. ZNE on a small expectation value.

### M15. Compilation, hardware, and scaling · ~6 h · needs: M8, M14

**Outcome:** Optimize circuits for devices, run on hardware, and know the limits of simulation.

| # | Lesson and key topics | Interactive |
|---|---|---|
| 15.1 | **Transpilation**: native gates, connectivity, routing, SWAP overhead | Coupling-map viewer |
| 15.2 | **Circuit optimization**: gate cancellation, commutation, depth and two-qubit-gate reduction, T-count | Before/after circuit diff |
| 15.3 | **Hardware access**: IBM Quantum, AWS Braket, Azure Quantum, qBraid; queues, job lifecycle | Job-status timeline |
| 15.4 | **Benchmarking**: quantum volume, randomized benchmarking, circuit-fidelity estimation | RB decay curve |
| 15.5 | **Classical simulation limits**: 2ⁿ memory, MPS/tensor networks, stabilizer simulation (Gottesman–Knill) | Memory-vs-qubits chart |
| 15.6 | **Resource estimation**: logical qubits, T-count, runtime for fault-tolerant algorithms | Estimator calculator |

**Assessment:** Transpile a QFT circuit for linear and grid coupling maps and report depth and two-qubit-gate changes. Hardware run optional.

**Level 3 project:** Pick a problem, implement it in two frameworks, run noiseless and noisy, compare to a classical baseline, and write a report.

---

## Level 4: Electives and capstone

| Elective | Needs | Lessons |
|---|---|---|
| E1 Quantum chemistry and materials | M10 | Second quantization; Jordan–Wigner and Bravyi–Kitaev mappings; active spaces; UCCSD and ADAPT-VQE; LiH and beyond |
| E2 Finance and industrial optimization | M11, M13 | Portfolio optimization as QUBO; option pricing with QAE; risk analysis; logistics and scheduling case studies |
| E3 Quantum cryptography and post-quantum security | M9 | QKD (BB84, E91, device-independent overview); Shor and Grover impact on RSA, ECC, symmetric keys; NIST PQC standards (ML-KEM, ML-DSA, SLH-DSA); migration and crypto-agility |
| E4 Fault-tolerant algorithm design | M14 | Surface-code lattice surgery; magic-state distillation; Clifford+T compilation; end-to-end resource estimation |
| E5 Information theory and complexity | M14 | Entropy, entanglement measures, tomography; channel capacities; BQP, QMA, local Hamiltonian problem |

**Capstone (~20 h):** Pick one: (a) reproduce a published result under noise, (b) benchmark two algorithms across backends, (c) a domain project from an elective, (d) author a new lesson with widgets for the platform. Deliverables: repo, report, 5-minute demo, peer review. Graded by rubric (AI pre-grade, instructor sign-off).

---

## 3. Prerequisite graph

```
M0 → M1 → M2 → M3 → M4
M3 → M5
M3 + M4 → M6 → M7
M6 → M8 → M9
M3 + M4 → M10 → M11
M10 → M12
M8 + M10 → M13
M3 + M4 → M14
M8 + M14 → M15
Electives: E1 ← M10 | E2 ← M11 + M13 | E3 ← M9 | E4, E5 ← M14
Capstone ← Levels 1–2 + any 3 Level 3 modules + 1 elective
```

## 4. Assessment and progression rules

- **Lesson unlock:** checkpoint quiz ≥ 70%.
- **Module unlock:** module test (15–20 questions) ≥ 75% and the module challenge passed.
- **Auto-grading:** state fidelity, total variation distance between distributions, or energy and approximation-ratio thresholds, with hidden test cases.
- **AI hints in three tiers:** concept nudge, guided step, solution. Each tier reduces XP. No full solution before an attempt.
- **Adaptive routing:** every question carries a concept tag (`entanglement`, `phase-kickback`, …). Tags below 60% mastery trigger remedial micro-lessons.
- **Projects:** graded on correctness, analysis, and clarity.
- **Badges and streaks:** per module and per level.

## 5. Learning paths

| Path | Modules | Hours |
|---|---|---|
| Full track | M0–M15 + capstone | ~113 + capstone |
| Fast intro | M1–M3, 6.3, 7.2–7.3 | ~20 |
| Algorithms focus | M1–M9, M13 | ~64 |
| Applied / NISQ | M1–M4, M10–M12, M14–M15 | ~63 |
| Security focus | M1–M6, M8–M9, E3 | ~57 |

**14-week semester:** W1–2 M0–M1, W3 M2, W4 M3, W5 M4–M5, W6 M6, W7 M7, W8 M8, W9 M9, W10 M10, W11 M11, W12 M12, W13 M14, W14 capstone. M13 and M15 run as self-paced extensions.

## 6. Content schema

Folder layout: `/content/m07-grover/03-geometry.mdx`, plus quiz and challenge JSON.

```yaml
---
id: m7-l3-grover-geometry
module: M7
title: Geometry of Grover's algorithm
level: intermediate
duration_min: 45
prerequisites: [m7-l2-oracle-diffuser]
objectives:
  - Explain a Grover iteration as a rotation in a 2D subspace
  - Compute the optimal iteration count for N items and M solutions
widgets: [LiveCircuit, AmplitudePlot, IterationSlider]
backends: [aer, cirq, pennylane]
quiz_id: q-m7-l3
challenge_id: c-m7-grover-3q
concept_tags: [grover, amplitude-amplification, search]
---
```

**MVP seed set** (matches Phase 7 of the Antigravity build prompt): M1, M2, M3, 4.2, 6.3, 7.2–7.3, 10.5, 11.2.
