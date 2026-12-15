# qFREE — Complete UI & UX Component Inventory

This document catalogs **every user-facing route, layout, component, interactive control, visualization, modal, state transition, design token, and UX gap** currently present in the `qFREE` frontend (`frontend/src/`). It serves as the baseline reference for planning the upcoming UI/UX rework.

---

## 1. Global Shell, Branding & Design System

### 1.1 Root Layout & Assets
- **Root Document ([layout.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/layout.tsx)):**
  - Forces dark theme via `<html lang="en" className="... dark h-full antialiased">`.
  - Loads **Inter** (`--font-inter`) and **JetBrains Mono** (`--font-jetbrains-mono`) via `next/font/google`.
  - Loads **Material Symbols Outlined** icon font from Google Fonts (`<link>` in `<head>`).
  - Imports `katex/dist/katex.min.css` globally for math equations in curriculum lessons.
  - **Page `<title>`:** Currently `"freeQ | Quantum Computing Learning Platform"` (branding mismatch with `"qFREE"` used across pages).
  - **Favicon & Brand Image:** `/logo.png` (`frontend/public/logo.png`, ~941 KB).
- **Public Assets (`frontend/public/`):** `logo.png`, `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`.

### 1.2 QC101 Color Tokens & Theme ([globals.css](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/globals.css), [tailwind.config.ts](file:///c:/Users/Fuad/Desktop/qFREE/frontend/tailwind.config.ts))
Tailwind v4 `@theme` tokens define the active dark palette (note: `tailwind.config.ts` also holds an older legacy token palette `#0B0F1A` / `#7C5CFF` / `#22D3EE` that overlaps with `@theme`):

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas / Surface | `--color-background`, `--color-surface` | `#0f131e` | App background |
| Surface Hierarchy | `container-lowest` → `highest` | `#0a0e19`, `#171b27`, `#1b1f2b`, `#262a36`, `#313441` | Sidebars, cards, nested surfaces |
| Text | `on-surface`, `on-surface-variant`, `outline` | `#dfe2f2`, `#c9c4d8`, `#938ea1` | Primary text, subtitles, muted labels |
| Primary (Violet) | `--color-primary` / `on-primary` | `#cabeff` / `#31009a` | Primary CTAs, active tabs, highlights |
| Secondary (Cyan) | `--color-secondary` / `on-secondary` | `#5de6ff` / `#00363e` | Simulation status, Hadamard/phase badges, Run button |
| Tertiary (Amber) | `--color-tertiary` / `on-tertiary` | `#f9bd22` / `#402d00` | Streaks, CNOT/SWAP/Toffoli gates, XP highlights |
| Error | `--color-error` / `error-container` | `#ffb4ab` / `#93000a` | Error banners, destructive delete/logout actions |

### 1.3 Custom CSS Utility Classes ([globals.css](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/globals.css))
- `.gate-symbol`: Monospace `13px`, weight `600`, uppercase.
- `.label-caps`: Monospace `11px`, weight `600`, uppercase, `letter-spacing: 0.05em`.
- `.code-md` / `.code-lg`: Monospace `12px` / `14px`, weight `500`.
- `.glass-panel`: `rgba(27, 31, 43, 0.7)` with `backdrop-filter: blur(12px)` and `1px solid rgba(147, 142, 161, 0.15)` border.

---

## 2. Site Map & Navigation Architecture

| Route | Auth / Role Behavior | Page Purpose |
| :--- | :--- | :--- |
| `/` | Public; adapts CTA if `localStorage.token` exists | Marketing landing page |
| `/overview` | Public | Platform feature overview |
| `/auth/login` | Public | Student / Instructor sign-in portal |
| `/auth/register` | Public | Student / Instructor account registration |
| `/lab` | Public standalone wrapper | Full-screen `LabView` with "Back to Dashboard" bar |
| `/dashboard` | Guest-accessible; hydrates if token present | Learner overview, curriculum progress, heatmap, recent circuits |
| `/dashboard/learn` | Student/Guest | 16-module curriculum grid |
| `/dashboard/learn/[module]` | Student/Guest | Lesson list for module `m00`–`m15` |
| `/dashboard/learn/[module]/[lesson]` | Student/Guest | Lesson reader (Markdown + KaTeX) + QuizCard + Navigation |
| `/dashboard/lab` | Student/Guest | Primary Quantum Circuit IDE (`LabView`) |
| `/dashboard/challenges` | Student/Guest | 4 coding challenges launching into `/dashboard/lab` |
| `/dashboard/tutor` | Student/Guest | Full-page AI Tutor chat interface |
| `/dashboard/saved` | Student/Guest | Library of saved circuits with load/delete |
| `/dashboard/instructor` | Instructor sidebar tab (URL open directly) | Cohort analytics KPIs, module & challenge stats, student roster |
| `/dashboard/settings` | Both Student & Instructor | Tabbed profile, security, notifications, API key info, logout |

> **Note:** There is no Next.js route guard / middleware redirecting unauthenticated users away from `/dashboard/*`; unauthenticated visitors operate in a local browser-persisted guest mode.

---

## 3. Public & Authentication Pages

### 3.1 Landing Page (`/`, [page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/page.tsx))
- **Fixed Top Navbar (`h-16`, blurred backdrop):**
  - Left: `/logo.png` + `"qFREE"` brand link (`/`), vertical divider, nav links: **Platform Overview** (`/overview`), **Curriculum** (`/dashboard/learn`).
  - Right:
    - If signed out: **Sign In** (`/auth/login`) + **Initialize Lab** button (`/auth/register`).
    - If signed in (`localStorage.getItem("token")`): **Go to Dashboard** button (`/dashboard`).
- **Hero Section (`framer-motion` fade/slide-in):**
  - Background: blurred radial primary/secondary glows, giant watermark `/logo.png` (`opacity-15 blur-[120px]`), subtle grid overlay with radial mask.
  - Headline: `"Master the Quantum Realm"` (gradient on `"Quantum Realm"`).
  - Subtitle: `"An AI-powered interactive learning platform for designing, simulating, and visualizing quantum algorithms directly in your browser."`
  - Primary/Secondary CTAs: **Initialize Lab** + **Sign In** (or **Go to Dashboard** if signed in).
- **3 Feature Cards (`grid-cols-1 md:grid-cols-3`, hover `-translate-y-1` + glow):**
  1. **Multi-Backend Simulation** (`memory` icon) — Qiskit Aer, Cirq, PennyLane, qBraid.
  2. **Interactive IDE** (`alt_route` icon) — Drag-and-drop gates, OpenQASM 3.0 editor, statevector, histogram, Bloch sphere.
  3. **AI-Powered Tutoring** (`psychology` icon) — Context-aware hints and explanations.

### 3.2 Platform Overview (`/overview`, [overview/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/overview/page.tsx))
- **Navbar:** Brand + **Platform Overview** link + **Sign In** / **Initialize Lab**.
- **Header:** Pulsing `"PLATFORM OVERVIEW"` pill badge, headline `"Empowering the Next Generation of Quantum Innovators"`, summary paragraph.
- **2×2 Feature Grid** with large faint corner watermark icons (`opacity-10` scaling on hover):
  1. **Interactive Circuit Lab**
  2. **Structured Curriculum** (16 modules)
  3. **AI Tutor Integration**
  4. **3D Bloch Sphere Visualizer**
- **Bottom CTA:** **Start Learning Now** (`/auth/register`).

### 3.3 Login Page (`/auth/login`, [login/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/auth/login/page.tsx))
- **Container:** Centered `max-w-lg` card over blurred `/logo.png` backdrop.
- **Role Portal Tabs:** **Student Portal** vs **Instructor Portal** (changes heading/placeholder copy; actual redirect after login uses the authenticated user's `role` from `/api/auth/me`).
- **OAuth Buttons:** **Google** and **GitHub** (currently show an informational error banner stating OAuth is not configured on this server).
- **Dirac Delimiter:** `⟨ or sign in with email ⟩`.
- **Dismissible Error Banner:** Displays server authentication or validation errors (`errorMsg`).
- **Form Fields & Controls:**
  - Email input (`id="email"`, `type="email"`, `required`, `alternate_email` icon, `@edx / @mit / @qiskit` hint label).
  - Password input (`id="password"`, `type="password|text"`, `required`, `lock` icon, show/hide visibility toggle button).
  - **Forgot password?** button (shows inline message that reset emails are not enabled).
  - `"Keep active quantum session"` checkbox (visual only; JWT expiry is controlled by backend `ACCESS_TOKEN_EXPIRE_MINUTES`).
  - Submit button: `"Sign in to Lab"` → loading state `"Initializing QPU Session..."` with spinning `sync` icon.
- **Footer:** Link to `/auth/register` (`"Create free research account"`).

### 3.4 Register Page (`/auth/register`, [register/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/auth/register/page.tsx))
- **Account Type Tabs:** **Student Account** vs **Instructor Account** (sent as `role` to `POST /api/auth/register`).
- **OAuth Buttons:** **Google** / **GitHub** (informational notice that OAuth is not configured).
- **Dismissible Error Banner:** Shows API registration errors (e.g., duplicate email, short password).
- **Form Fields & Controls:**
  - **First Name** + **Last Name** (2-column grid, required, combined into `display_name`).
  - **Institutional or Personal Email** (`type="email"`, required).
  - **Create Master Key / Passphrase** (`type="password"`, `minLength={8}`, required).
  - **Primary Research Focus** `<select>` with 5 options:
    - `Quantum Algorithms & Complexity`
    - `Quantum Error Correction`
    - `Quantum Machine Learning`
    - `Quantum Chemistry & VQE`
    - `General Exploration / Student`
  - Terms acceptance checkbox (required; static text links, not clickable routes).
  - Submit button: `"Initialize Quantum Lab"` → `"Provisioning Lab Environment..."`.
- **Footer:** Link to `/auth/login` (`"Sign in to Lab"`).

---

## 4. Authenticated Dashboard Shell ([dashboard/layout.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/layout.tsx))

- **Collapsible Fixed Left Sidebar (`w-72`):**
  - **Brand Header:** `/logo.png` + `"qFREE"` link to `/`, pulsing cyan status dot, collapse toggle button (`close_fullscreen`).
  - **Section Label:** `SIMULATION SUITE` (`.label-caps`).
  - **Role-Filtered Navigation Items:**
    - When `role !== "instructor"`:
      1. **Dashboard** (`/dashboard`, `grid_view`)
      2. **Learn** (`/dashboard/learn`, `menu_book`)
      3. **Circuit Lab** (`/dashboard/lab`, `alt_route`)
      4. **Challenges** (`/dashboard/challenges`, `military_tech`)
      5. **AI Tutor** (`/dashboard/tutor`, `psychology`)
      6. **Saved Circuits** (`/dashboard/saved`, `bookmark_added`)
      7. **Settings** (`/dashboard/settings`, `tune`)
    - When `role === "instructor"`:
      1. **Instructor Hub** (`/dashboard/instructor`, `analytics`)
      2. **Settings** (`/dashboard/settings`, `tune`)
  - **Sidebar Footer Card (`Engine Core`):** Displays `v0.2.0`, `16-Qubit Multi-SDK`, static `66%` progress bar.
- **Fixed Top Header (`h-16`, blurred):**
  - Left: Mobile/collapsed sidebar reopen button (`menu`) + search input (`"Search circuits, algorithms, bra-ket syntax..."` — **non-functional UI placeholder**, no search handler wired).
  - Right:
    - Simulator status pill (`Simulators: ONLINE`, hidden below `xl` breakpoint).
    - Streak pill (`{streakDays} Day Streak` with `bolt` icon).
    - Profile avatar button (`person` icon + cyan presence dot) opening a dropdown menu showing `user.displayName` (or `"Guest Explorer"`), `user.email` (or `"Local session"`), and **Log out** button (`logoutUser()` → `/`).
- **Lifecycle Behavior:** On mount, triggers `login()` (updates daily streak/activity), and if a JWT token exists in `localStorage`, hydrates profile/progress (`GET /api/auth/me`, `GET /api/progress`) and saved circuits (`GET /api/circuits`).

---

## 5. Dashboard Subpages

### 5.1 Dashboard Home (`/dashboard`, [dashboard/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/page.tsx))
- **Welcome Header:**
  - Greeting: `"Welcome back, {user?.displayName || 'Quantum Explorer'} 👋"` + `"Quantum Algorithms Specialization"` subtitle.
  - Status Pills: `{streakDays}-Day Streak` pill, `Level {level} | {xp} XP` pill with `(xp % 1000) / 10`% progress bar, and **Daily Dirac Challenge** quick-link button → `/dashboard/challenges`.
- **Main 2-Column Grid:**
  - **Curriculum Progress Card (`max-h-[480px]` scrollable):** Lists all 16 modules (`M0`–`M15`) with completion icon (`check_circle` when complete, pulsing dot when in-progress, `timelapse` when 0%), level badge (`PREP`, `BEGINNER`, `INTERMEDIATE`, `ADVANCED`), and dynamic progress bar (`lessonsDone / module.lessons`). Clicking any module navigates to `/dashboard/learn/{m.id}`.
  - **Activity Heatmap Card:** Renders `<ActivityHeatmap />` ([ActivityHeatmap.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/ui/ActivityHeatmap.tsx)):
    - 7-row × ~20-week CSS grid (`13px × 13px` squares) from Sunday 19 weeks ago through today.
    - 5-step color intensity scale (`Less` → `More`): inactive (`bg-surface-container-highest`), active with 0 modules (`primary/20`), 1 module (`primary/50`), 2 modules (`primary/80`), 3+ modules (`primary`).
    - Native HTML `title` tooltip per cell (`YYYY-MM-DD: N modules completed`).
- **Recent Quantum Circuits Section:**
  - Header with **View All Saved Circuits →** link (`/dashboard/saved`).
  - **Empty State:** Dashed card with `schema` icon (`"No recent circuits"`).
  - **Populated State (up to 3 most recently accessed/created):** Card shows `{qubits} Qubits` badge, date, circuit name, `{gates.length} Gates`, `play_circle` icon; clicking loads the circuit into Zustand and opens `/dashboard/lab`.

### 5.2 Curriculum Catalog (`/dashboard/learn`, [LearnView.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/LearnView.tsx))
- **Header:** `CURRICULUM` badge, `"Quantum Learning Path"` gradient title, summary metrics cards (`16 Modules`, `~100 Hours`).
- **3-Column Responsive Grid (`CURRICULUM_MODULES` from [curriculum-meta.ts](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/lib/curriculum-meta.ts)):**
  - **16 Module Cards (`m00`–`m15`):**
    - `m00`: Math and Python primer (`Level 0`, `~9 h`, `6` lessons)
    - `m01`: Qubits and measurement (`Level 1`, `~5 h`, `5` lessons)
    - `m02`: Single-qubit gates (`Level 1`, `~6 h`, `5` lessons)
    - `m03`: Multi-qubit systems & entanglement (`Level 1`, `~7 h`, `6` lessons)
    - `m04`: Circuit model and SDK literacy (`Level 1`, `~5 h`, `6` lessons)
    - `m05`: Quantum protocols (`Level 2`, `~5 h`, `5` lessons)
    - `m06`: Oracle-based algorithms (`Level 2`, `~8 h`, `6` lessons)
    - `m07`: Grover's search and amplitude amplification (`Level 2`, `~7 h`, `6` lessons)
    - `m08`: QFT and phase estimation (`Level 2`, `~7 h`, `5` lessons)
    - `m09`: Shor's algorithm (`Level 2`, `~6 h`, `5` lessons)
    - `m10`: Variational and hybrid algorithms (`Level 3`, `~9 h`, `6` lessons)
    - `m11`: Quantum optimization (`Level 3`, `~8 h`, `6` lessons)
    - `m12`: Quantum machine learning (`Level 3`, `~8 h`, `6` lessons)
    - `m13`: Advanced algorithms (`Level 3`, `~9 h`, `6` lessons)
    - `m14`: Noise, mitigation, and error correction (`Level 3`, `~8 h`, `6` lessons)
    - `m15`: Compilation, hardware, and scaling (`Level 3`, `~6 h`, `6` lessons)
  - Each card links to `/dashboard/learn/{id}` and shows icon, level + hours pill, title, description, lesson count, and hover arrow animation.

### 5.3 Module Lesson List (`/dashboard/learn/[module]`, [learn/[module]/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/learn/[module]/page.tsx))
- **Server-rendered** via `loadParsedModule(module)` ([curriculum-server.ts](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/lib/curriculum-server.ts)).
- **UI Elements:**
  - **Back to Modules** link (`/dashboard/learn`).
  - Module title (`H1`) + subtitle `"Select a lesson to continue learning."`.
  - Vertical stack of lesson cards (`5` or `6` per module; **91 lessons total** across `m00`–`m15`), each showing lesson title, estimated duration (`XX min`), and circular play arrow button linking to `/dashboard/learn/{module}/{lesson.id}`.
  - Note: Does not currently show per-lesson completion checkmarks or quiz scores on this list view.

### 5.4 Lesson Reader, Quiz & Navigation (`/dashboard/learn/[module]/[lesson]`, [page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/learn/[module]/[lesson]/page.tsx))
- **Top Back Link:** **Back to Module** (`/dashboard/learn/{module}`).
- **Lesson Container (`glass-panel`):**
  - **Markdown + KaTeX Renderer (`MDXRemote` with `format: "md"`, `remark-math`, `rehype-katex`):**
    - Styled via [mdx-components.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/mdx-components.tsx) (`h1`, `h2`, `p`, `code`, `pre`, `blockquote`) inside Tailwind `prose prose-invert prose-slate`.
    - **Important UX Gap:** The 91 lesson markdown files reference **91 interactive widget names** (e.g., `Timeline`, `UseCaseCards`, `ComplexPlane`, `StateBuilder`, `BlochSphere3D`, `DragDropCircuit`, `LiveOptimizationLoop`, `SurfaceCodeLatticeViewer`, etc.) in lesson metadata/text, **none of which are implemented or mounted as interactive components** inside lessons.
  - **Interactive Checkpoint Quiz ([QuizCard.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/QuizCard.tsx)):**
    - Rendered for Modules **M00–M09** (3 multiple-choice questions per lesson extracted from `### Checkpoint quiz`).
    - Modules **M10–M15** use inline free-response `**Checkpoint quiz**` text in markdown and currently render as prose without an interactive `QuizCard`.
    - **UI Elements:** Header (`Interactive Checkpoint Quiz`, `"earn +50 XP"`), question cards (`Q1..Qn`), clickable `(a)/(b)/(c)` option pills, answered counter (`X of Y answered`), **Submit Answers & Check Results** button (disabled until all answered).
    - **Submitted State:** Score pill (`Score: XX%`, cyan if `>= 70%`, amber if `< 70%`), Reset icon button, per-option green check (`CheckCircle2`) / red error (`XCircle`) highlights, italic explanation line, `"Passed! +50 XP Awarded"` badge or **Try Again** button.
  - **Lesson Navigation Footer ([LessonNavigation.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/LessonNavigation.tsx)):**
    - Left button: **Previous** (previous lesson) or **Module Overview** (if first lesson).
    - Right controls:
      - **Mark Complete** (switches to **Completed** with green/cyan check once completed; calls `completeLesson`, and if last lesson in module, calls `completeModule` and routes back to `/dashboard/learn/{module}`).
      - **Next** button (shown when `nextLessonId` exists).

### 5.5 Quantum Circuit Lab (`/dashboard/lab` and `/lab`, [LabView.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/LabView.tsx))
This is the primary interactive workspace (44+ controls across header, toolbar, palette, canvas/editor, right sidebar, and 4 modals).

- **Top Lab Header (`h-14`):**
  - Left: Title `"Circuit Lab"`, **Diagram** button (calls `POST /api/circuit-diagram`, disabled when `gates.length === 0`), **AI Optimize** button (calls `POST /api/circuit/optimize`, disabled when `gates.length === 0`).
  - Right controls:
    - **Qubits Stepper:** `−` / `{qubits}` / `+` (clamped `1`–`10` in UI, though backend supports `1`–`16`).
    - **Backend Dropdown:** `Qiskit Aer` (`qiskit`), `Cirq` (`cirq`), `PennyLane` (`pennylane`), `qBraid` (`qbraid`).
    - **Shots Dropdown:** `100`, `1024`, `4096`, `8192`.
    - **View Mode Toggle:** **Visual** vs **QASM**.
    - **History Controls:** **Undo** (`undo`), **Redo** (`redo`).
    - **Persistence & Reset:** **Save** (opens Save modal, disabled if empty), **Clear** trash icon (`clearCircuit`).
    - **Run CTA:** **Simulate** / **Running...** (calls `POST /api/simulate-sync`).
- **Active Challenge Banner (conditional when launched from `/dashboard/challenges`):**
  - Shows challenge title, `+{xp} XP` badge, monospace objective string, **Verify & Grade Challenge** button (calls `POST /api/challenges/grade`), and close `×` button to exit challenge mode.
- **Left Gate Palette (`w-56`, visible in Visual mode only):**
  - 13 draggable gates (`useDraggable`) in 4 categories:
    - **Single Qubit:** `H`, `X`, `Y`, `Z`, `S`, `T`
    - **Rotation:** `Rx`, `Ry`, `Rz`
    - **Multi-Qubit:** `CNOT` (`CX`), `SWAP` (`SW`), `Toffoli` (`CCX`)
    - **Measurement:** `M`
- **Center Workspace:**
  - **Visual Mode:**
    - Wire rows `q[0] |0⟩` … `q[n-1] |0⟩` with horizontal grid steps (`12+` columns; auto-expands as gates are placed).
    - Drop targets (`useDroppable`) per `(qubit, step)` cell; drag-from-palette adds gate, drag-existing-gate moves gate (`DragOverlay` floating preview).
    - **Placed Gate Interactions:**
      - **Double-click:** removes gate.
      - **Single-click on `CNOT`/`SWAP`:** opens native browser `window.prompt()` to enter 0-based target qubit index.
      - **Single-click on `Rx`/`Ry`/`Rz`:** opens native browser `window.prompt()` to enter rotation angle `theta` in radians.
      - **Multi-qubit target visual indicator:** displays circular target marker (`+` for CNOT, `×` for SWAP, `⊕` for Toffoli) on the target wire at the same step (no vertical connecting wire SVG drawn).
      - **Toffoli Limitation:** Clicking Toffoli has no parameter modal/prompt; second control/target indices are derived automatically in code (`qubit === 0 ? 2 : ...`).
  - **Code Mode (OpenQASM 3.0 Editor):**
    - Top bar: `circuit.qasm (OpenQASM 3.0)` label + **Apply & Switch to Visual →** button.
    - Line-numbered gutter + emerald monospace `<textarea>` (`spellCheck={false}`).
    - Bidirectional OpenQASM parser supports `qubit[N] q;`, `h/x/y/z/s/t`, `rx/ry/rz(angle)` (with `pi` fractions), `cx`, `swap`, `ccx`, and `c[i] = measure q[i];`.
- **Right Telemetry Sidebar (`w-80`):**
  - **State Vector & Bloch Sphere:**
    - When `qubits === 1` and simulation returned a statevector (no measurement gates): renders 3D interactive `<BlochSphere theta={...} phi={...} />` ([BlochSphere.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/visualization/BlochSphere.tsx)) using React Three Fiber (`OrbitControls` with `autoRotate`, wireframe sphere, equator circle, `X`/`Y`/`|0⟩`/`|1⟩` labels, cyan state vector line & tip).
    - Below Bloch sphere: probability bar list for `|0…0⟩` … `|1…1⟩` (`(prob * 100).toFixed(1)%`).
    - **Empty state:** `"Run simulation without measurement gates to visualize quantum statevector and Bloch sphere."`
  - **Measurement Histogram (conditional on `probabilities`):**
    - Shows client-measured round-trip latency (`{executionTime.toFixed(0)}ms`) and progress bars per bitstring (`|state⟩` + percentage). *(Note: the Plotly chart component `ProbabilityHistogram.tsx` is not mounted here.)*
  - **Simulation Error Box (conditional on `simError`):** Red card showing error icon and detail message.
- **4 Lab Modals:**
  1. **Quantum Circuit Diagram Modal:** Displays `qubits`, `depth`, `gate_count`, scrollable monospace ASCII circuit drawing (`<pre>`), **Copy Diagram** button (with `"Copied!"` 2s feedback), and **Close**.
  2. **AI Circuit Audit & Optimization Modal:** Displays 3 KPI cards (`NISQ Readiness /100`, `Circuit Depth`, `Cancellations Found`), optional amber **Redundant Gates Detected** list, scrollable **AI Recommendations** list, and **Done** button.
  3. **Automated Challenge Grading Modal:** Displays pass/fail icon (`Challenge Solved!` vs `Test Cases Failed`), `Score: XX% · XP Awarded: +XX XP`, feedback card, per-test-case pass/fail breakdown list, and **Continue Learning** / **Modify Circuit** button.
  4. **Save Circuit Modal:** Text input (`placeholder="e.g. Bell State Generator"`), `Enter` key submit, **Cancel**, **Save** (persists to DB if authenticated + Zustand store).

### 5.6 Challenges Page (`/dashboard/challenges`, [challenges/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/challenges/page.tsx))
- **Layout:** Responsive 1/2/3-column grid of `glass-panel` cards.
- **4 Challenges:**
  1. **Daily Dirac** (`bell-state`, Beginner, `+100 XP`, 2 qubits, starter gate `H(0)`).
  2. **Daily VQE** (`vqe-h2`, Intermediate, `+150 XP`, 2 qubits, starter gates `Ry(0.2)`, `Ry(0)`, `CNOT(0→1)`).
  3. **Error Code** (`error-code`, Advanced, `+200 XP`, 3 qubits, starter gate `CNOT(0→1)`).
  4. **Weekly Grover** (`grover-101`, Advanced, `+500 XP`, 3 qubits, starter gates `H(0), H(1), H(2)`).
- **Card Anatomy:** Icon + title + status (`Active` / `Challenge` / `Completed` based on `completedChallenges`), `+XP` badge, difficulty pill, description, monospace objective box (`🎯 ...`), italic hint, CTA button (**Start Challenge →** or **Retry Challenge →**) that clears the canvas, loads starter gates, sets `activeChallenge`, and routes to `/dashboard/lab`.
- **Technical UX Note:** Dynamic Tailwind classes (`border-${challenge.color}/20`, `bg-${challenge.color}`) can fail Tailwind v4 static class scanning unless explicitly mapped.

### 5.7 Instructor Cohort Analytics (`/dashboard/instructor`, [instructor/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/instructor/page.tsx))
- **Header:** `"Instructor Portal"` badge + status pill (`"Sample Cohort Preview"` when `is_demo_data: true` vs `"Live Cohort Data"` when real student accounts exist in DB).
- **Error Banner:** Displays message if `GET /api/cohort/analytics` fails.
- **4 KPI Summary Cards:** Total Enrolled (`active_today` sublabel), Course Completion `%` (`Across 16 modules`), Challenges Solved, Needs Assistance (`Below 50% progression`).
- **2-Column Analytics Row:**
  - **Module Progression Rates (`M00 – M15`):** Scrollable 2-column grid showing completion %, progress bar, average quiz score, and level tag (`Level 1/2/3`).
  - **Challenge Accuracy:** Cards for the 4 challenges showing pass rate %, progress bar (cyan `>= 70%`, amber `< 70%`), and submission count.
- **Enrolled Students Roster Table:**
  - Controls: Search input (`Search students...` by name or email) + status `<select>` filter (`All Statuses`, `Excellent (>85%)`, `Good (60-85%)`, `Needs Help`, `At Risk`).
  - Columns: Student (name + email), Curriculum Progress (bar + `%`), Quizzes Passed, Challenges (`X / 4`), Last Active, Status pill, Actions (**Intervene / Advise** button).
  - **Intervene / Advise Action:** Displays a 4-second bouncing bottom-right toast notification (`Study roadmap notification queued...`) — does not send an actual email or backend notification yet.

### 5.8 AI Tutor (`/dashboard/tutor`, [tutor/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/tutor/page.tsx))
- **Full-Page Chat Layout (`max-w-4xl`, `h-[calc(100vh-80px)]`):**
  - Header: `Sparkles` icon, `"Quantum AI Tutor"`, `"Connected to qFREE AI Engine"`, **Clear** button (`clearChat`).
  - Error banner if `POST /api/ai-tutor` fails.
  - Scrollable message stream with User (`User` icon, right-aligned) and Assistant (`Bot` icon, left-aligned) bubbles; inline `**bold**` and `` `code` `` formatting.
  - Bouncing 3-dot loading indicator.
  - Quick-reply suggestion chips (`What is superposition?`, `Explain Bell states`, `How does Grover's algorithm work?`, `What is VQE?`, `Show me how to use the Circuit Lab`, plus dynamic backend `suggestions` after each reply).
  - Pill input box + `Enter` submit + circular Send button + footer caption (`Powered by qFREE AI Engine · Gemini 2.0 Flash / GPT-4o-mini / Local KB`).

### 5.9 Saved Circuits (`/dashboard/saved`, [SavedCircuitsView.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/content/SavedCircuitsView.tsx))
- **Empty State:** Dashed box with `folder_open` icon (`"No circuits saved yet"`).
- **Grid State:** 1/2/3-column cards showing `{qubits} Qubits` badge, creation date, delete icon button (with `e.stopPropagation()`), circuit name, and `{gates.length} Gates` count. Clicking a card loads the circuit and navigates to `/dashboard/lab`.
- **Delete Confirmation Modal:** Backdrop blur modal (`"Delete Circuit"`), warning icon, `"Are you sure..."`, **Cancel**, and **Delete** buttons.

### 5.10 Settings (`/dashboard/settings`, [settings/page.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/app/dashboard/settings/page.tsx))
- **Left Tab Rail (`col-span-1`):**
  1. **Profile** — Avatar initial circle, display name, email, role badge, Level/XP card, Streak card, editable form (**Display Name**, disabled **Email Address**, **Research Focus**, **Save Changes** calling `PATCH /api/auth/me` with status feedback).
  2. **Privacy & Security** — Informational card describing JWT + bcrypt auth.
  3. **Notifications** — Informational card describing streak/challenge tracking.
  4. **API Keys** — Informational card noting `GOOGLE_API_KEY`, `OPENAI_API_KEY`, and `QBRAID_API_KEY` are backend-configured.
- **Persistent Session Controls Card (`Danger Zone` styling):** **Sign Out** button (`logoutUser()` → `/`).

---

## 6. Implemented Components Not Currently Mounted (or Superseded)

| Component | File | Current Status & Details |
| :--- | :--- | :--- |
| `AITutor` (Floating Widget) | [AITutor.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/ai/AITutor.tsx) | Complete bottom-right floating toggle button + `400×540` chat drawer calling `POST /api/ai-tutor`; **not mounted in `dashboard/layout.tsx`**. |
| `ProbabilityHistogram` | [ProbabilityHistogram.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/visualization/ProbabilityHistogram.tsx) | Dynamic client-only Plotly bar chart (`react-plotly.js`, `ssr: false`); **not imported in `LabView.tsx`** (LabView renders custom CSS bar rows instead). |
| `CircuitCanvas` | [CircuitCanvas.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/circuit/CircuitCanvas.tsx) | Earlier read-only wireboard component superseded by `LabView.tsx`. |
| `GatePalette` | [GatePalette.tsx](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/components/circuit/GatePalette.tsx) | Earlier 6-gate palette superseded by `LabView.tsx`. |

---

## 7. Client State, Gamification & Persistence Flows

- **User Progress & Profile ([user.ts](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/store/user.ts), `localStorage` key `qfree-user-storage`):**
  - Tracks `user`, `role`, `streakDays`, `lastLoginDate`, `xp`, `level`, `moduleProgress`, `completedChallenges`, `quizScores`, `activityLog`.
  - **XP Rules:** `+20 XP` per completed lesson; `+200 + score` per completed module; quiz score delta + `+50 XP` when passing (`>= 70%`); challenge XP (`+100/+150/+200/+500` once per challenge); daily login (`+50 XP` consecutive day, `+10 XP` reset).
  - **Level Formula:** `Math.floor(xp / 1000) + 1`.
  - **Backend Sync:** Hydrates from `/api/auth/me` + `/api/progress` and debounces `PUT /api/progress` (`300ms`) whenever authenticated.
- **Circuit Workspace ([circuit.ts](file:///c:/Users/Fuad/Desktop/qFREE/frontend/src/store/circuit.ts), `localStorage` key `qfree-circuit-storage`):**
  - Tracks `qubits`, `steps`, `gates`, `savedCircuits` (persisted), `history`/`historyIndex` (undo/redo), `activeChallenge`.
  - **Backend Sync:** Hydrates from `GET /api/circuits` and syncs `POST /api/circuits`, `PATCH /api/circuits/{id}/touch`, and `DELETE /api/circuits/{id}` when authenticated.

---

## 8. Key UI/UX Gaps to Consider in the Rework

1. **Dead Top Search Bar:** Dashboard header search input (`dashboard/layout.tsx`) has no search handler, results dropdown, or keyboard shortcut (`Ctrl+K`) implementation.
2. **Circuit Lab UX Limitations (`LabView.tsx`):**
   - Uses native `window.prompt()` dialogs to edit gate target qubits and rotation angles (`Rx`/`Ry`/`Rz`).
   - Lacks visual vertical control-to-target wire connectors for `CNOT`/`SWAP`/`Toffoli`, and lacks a dedicated 3-qubit picker for `Toffoli` control/target wires.
   - Caps UI qubit selector at `10` (while backend supports `16`) and limits Bloch sphere visualization strictly to 1-qubit unmeasured circuits.
   - Does not expose async Celery job execution (`/api/simulate`) or Python code execution (only OpenQASM 3.0).
   - No drag-to-reorder/scroll affordances on narrow viewports (`min-w-[700px]` forces horizontal overflow on small screens).
3. **Unimplemented Curriculum Widgets & M10–M15 Quizzes:**
   - **91 interactive widgets** referenced across `m00`–`m15` markdown files are not built as React components.
   - Modules `m10`–`m15` inline checkpoint quizzes render as plain prose with answers visible (`→ *Answer*`) rather than interactive flashcards or `QuizCard`.
   - Module lesson list (`/dashboard/learn/[module]`) does not display lesson completion indicators.
4. **Mobile Responsiveness & Sidebar:** Fixed `w-72` sidebar shifts content via `pl-72` on all screen sizes rather than collapsing into a mobile overlay drawer on `< md` viewports.
5. **Instructor Portal Isolation & Actions:** Instructors are restricted by the sidebar to `Instructor Hub` + `Settings` (cannot browse curriculum or Circuit Lab without changing role/URL), and `"Intervene / Advise"` is a local toast stub.
6. **Challenge Card Styling:** Dynamic Tailwind interpolation (`border-${challenge.color}/20`, `bg-${challenge.color}`) in `challenges/page.tsx` can drop styles in production Tailwind builds and should be replaced with explicit lookup maps.
7. **Unmounted Floating Tutor & Unused Plotly Histogram:** `AITutor.tsx` is not mounted in `dashboard/layout.tsx`, and `ProbabilityHistogram.tsx` is unused in `LabView.tsx`.
8. **Brand Consistency:** Root metadata `<title>` still says `"freeQ"`, whereas pages and backend say `"qFREE"`.
