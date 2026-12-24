<div align="center">
  <img src="docs/assets/logo.svg" alt="Lemmas — left half dark chalkboard mode, right half light whiteboard mode" width="480" />
  <p><strong>Adaptive mathematics learning platform powered by data, psychometrics, and multi-model AI.</strong></p>
  <p>An applied engineering project exploring Data Engineering, Applied Machine Learning, and Epistemic System Design.</p>
  <p><a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a> &nbsp;|&nbsp; <strong>🇺🇸 English</strong></p>
  <p><a href="https://lemmas.com.br/landing"><strong>🚀 Try Lemmas Live Demo</strong></a></p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/FastAPI-Python%203.12-009688?logo=fastapi" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL%20RLS-3ECF8E?logo=supabase" alt="Supabase / PostgreSQL" />
    <img src="https://img.shields.io/badge/AI%20Gateway-Nemotron%20%7C%20DeepSeek%20%7C%20Gemini-76B900" alt="Multi-Model Gateway" />
    <img src="https://img.shields.io/badge/Psychometrics-SM--2%20(Live)%20%7C%20FSRS--v4%20%26%20IRT%20(Roadmap)-blue" alt="SM-2 & Psychometrics" />
    <img src="https://img.shields.io/badge/Data%20Integrity-SHA--256%20Provenance-orange" alt="SHA-256 Provenance" />
    <img src="https://img.shields.io/badge/Status-Live-success" alt="Live" />
  </p>
</div>

---

## Portfolio case study

**LemmaS is an applied ML and data engineering case study in mathematics education.** I built a learning workflow that captures attempts, offers tiered hints, and supports feedback on written solutions. The research question is whether linking exercises through mathematical lemmas helps students find useful practice.

| Area | Evidence to review |
| --- | --- |
| Data engineering | [Data architecture](data/schemas/README.md) and the [export regression tests](tests/test_data_architecture_pipeline.py) show how attempts, model outputs and human review are tracked. |
| Applied ML and mathematics | The [62-question anchoring experiment](scripts/pipeline/RELATORIO_MUSE_ancoragem_62.md) traces the connection between mathematical lemmas and exercise similarity. The hybrid's pedagogical utility still needs independent relevance judgments. |
| AI engineering | [AI pipeline](docs/architecture/ai-pipeline.md) and [OCR arithmetic verification](docs/architecture/ocr-arithmetic-review.md) describe the tutor's model routing and deterministic checks. |
| Software engineering | [System architecture](docs/architecture/system.md) and [CI](.github/workflows/ci.yml) describe where the code runs and how it is checked. |

The live product provides the interaction. The research artifacts show the experiment design and current limits. Human-validated tutor evaluation and calibrated IRT remain research milestones.

## 📌 Executive Summary

What happens when an adaptive learning platform treats the student's problem-solving process as **structured data** rather than merely logging binary correct/incorrect answers?

Two students can miss the same calculus problem for completely different reasons: one may suffer from an axiomatic misconception (e.g., misapplying the Chain Rule), while the other understands the concept perfectly but made an elementary arithmetic error. 

**Lemmas** was architected from first principles by a Mathematics undergraduate at **Universidade Federal Fluminense (UFF)**. It unites mathematical rigor, modern Data Engineering, and psychometric modeling to evaluate discursive mathematical proofs step-by-step.

<table align="center">
  <tr>
    <td colspan="5" align="center"><strong>CORE EPISTEMIC MANDATE</strong></td>
  </tr>
  <tr>
    <td align="center">
      <strong>RAW OBSERVED DATA</strong><br />
      [Immutable SHA-256]<br />
      Student's verbatim<br />
      handwriting/text
    </td>
    <td align="center">≠</td>
    <td align="center">
      <strong>AI INTERPRETATION</strong><br />
      [Versioned Model]<br />
      Hypothesis with<br />
      prompt provenance
    </td>
    <td align="center">≠</td>
    <td align="center">
      <strong>VALIDATED GROUND TRUTH</strong><br />
      [Human-in-the-Loop]<br />
      Verified label for<br />
      supervised training
    </td>
  </tr>
</table>

---

## Released on November 11, 2026

**LEMMAS**, powered by the **MathAI Engine**, is live at [lemmas.com.br](https://lemmas.com.br). Current features include the release in [PR #83](https://github.com/StylishGH/LemmaS/pull/83) and [background loading from PR #87](https://github.com/StylishGH/LemmaS/pull/87):

- **Immersive Focus Mode:** a digital canvas or our own geometry board, a draggable question panel, answer choices, and resolution evaluation.
- **Socratic hints inside Focus Mode:** the same history and five levels as the regular workbench. Level 5 requires confirmation, reveals the solution, and records surrender with an SM-2 penalty. Hints remain disabled during active mock exams.
- **Personalized ordering:** profile preferences rank the full catalog without selecting filters. Choosing Escola Naval puts its questions first while other banks remain available. Manual and URL filters restrict results.
- **Background loading:** after showing the current 15 questions, the catalog prefetches the next page in the same personalized order and reuses visited pages in memory. Storage is bounded and reset when filters, preferences, or the user change.
- **Learning profile:** primary and secondary goals, selected content separated from recommendations, daily availability, and preserved learning preferences.
- **Student landing:** guidance for setting a goal, a three-step study cycle, a short FAQ about accounts, tools, and hints, and worked teaching examples. Professional contact stays in the technical portfolio.

| Production catalog | Observed on November 11, 2026 |
|---|---:|
| Questions | 21,578 |
| Lemmas | 3,000 |

Source: [statistics API](https://lemmas.com.br/api/stats). Counts change with curation. The landing queries the API and displays “—” when counts are unavailable. Record counts do not establish individual validation of every item.

![Production Focus Mode with the Socratic hints panel](docs/assets/modo_foco_dicas.png)

## 📸 Product Visual Showcase

<table align="center">
  <tr>
    <td align="center" width="50%">
      <strong>Discursive Workbench &amp; KaTeX Rendering</strong><br />
      <img src="docs/assets/bancada.png" alt="Bancada Discursiva" width="100%" /><br />
      <em>Step-by-step proof workbench with canvas scratchpad, compass, and multimodal OCR.</em>
    </td>
    <td align="center" width="50%">
      <strong>Multi-Model Second Opinion</strong><br />
      <img src="docs/assets/segunda_opiniao.png" alt="Segunda Opinião" width="100%" /><br />
      <em>Side-by-side comparative debate: Axiomatic Rigor (Nemotron) vs Heuristics.</em>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Metacognitive Dashboard &amp; Mastery Radar</strong><br />
      <img src="docs/assets/dashboard.png" alt="Dashboard" width="100%" /><br />
      <em>Retention cycles, domain mastery metrics, and error pattern telemetry.</em>
    </td>
    <td align="center" width="50%">
      <strong>Question &amp; Lemma Repository</strong><br />
      <img src="docs/assets/banco_questoes.png" alt="Banco de Questões" width="100%" /><br />
      <em>Classified Olympiad &amp; military exam questions rendered in native KaTeX.</em>
    </td>
  </tr>
</table>

---

## 🏗️ System Architecture

The platform separates user interaction, API contracts, model routing, and persistent storage into isolated layers:

<table align="center">
  <tr>
    <td align="center">
      <strong>Client Layer · Next.js 16 (App Router + Turbopack + KaTeX)</strong><br />
      Discursive Workbench (Canvas / OCR / Text) · Metacognition Dashboard &amp; Radar · Question and lemma repository
    </td>
  </tr>
  <tr><td align="center">⬇</td></tr>
  <tr>
    <td align="center">
      <strong>Engine Layer · FastAPI (Python 3.12)</strong><br />
      Security Guard (Token &amp; Anon Key Validator) · Integrity Engine (Deterministic SHA-256 Hash) · MathAI Multi-Model Gateway Strategy · SM-2 Review · FSRS-inspired scheduling (experimental) · IRT 3PL (research)
    </td>
  </tr>
  <tr><td align="center">⬇</td></tr>
  <tr>
    <td align="center">
      <strong>Inference Layer (LLM &amp; Vision Providers)</strong><br />
      NVIDIA Nemotron (Axiomatic Proofs &amp; Formal Logic) · DeepSeek (Intuitive Heuristics &amp; Alternative Paths) · Google Gemini Flash-Lite (Multimodal OCR &amp; Vision)
    </td>
  </tr>
  <tr><td align="center">⬇</td></tr>
  <tr>
    <td align="center">
      <strong>Data Platform · Supabase PostgreSQL</strong><br />
      Raw Submissions (Observed, Immutable) · AI Evaluations (Hypotheses &amp; Logs) · Validated Feedback (Ground Truth) · Student Metacognition &amp; Flashcards
    </td>
  </tr>
</table>

---

## 🔬 Mathematical & Psychometric Foundations

Lemmas approaches learning through formal mathematical modeling rather than opaque heuristic guessing, strictly distinguishing between **what runs in production today** and **exploratory research**:

### 1. Spaced Repetition in Production: SuperMemo-2 (SM-2)
In the current live deployment, retention schedules for questions and lemmata are actively computed and persisted using the deterministic **SuperMemo-2 (SM-2)** algorithm:
- Every evaluated submission updates the student's Ease Factor ($EF \in [1.3, 2.5]$) and interval $I(n)$:
  $$EF' = \max\left(1.3, \; EF + (0.1 - (5 - q) \cdot (0.08 + (5 - q) \cdot 0.02))\right)$$
  Where $q \in [0, 5]$ is the performance grade mapped from the four qualitative verdicts.
- Persistent state is written immediately to `public.revisao_espacada` on Supabase PostgreSQL.

### 2. Experimental FSRS-inspired scheduler
For flashcard and lemmata decay modeling, the backend provides an initial implementation inspired by the modern FSRS formulation:
$$R(t) = \left(1 + F \cdot \frac{t}{S}\right)^{-1}$$
- Memory stability ($S$) and difficulty ($D$) data contracts are implemented in `backend/app/services/mathai/flashcards.py`.
- *Status:* Prototype with approximate constants. Consolidating the scheduling source of truth and validating persistence and regressions must precede replacing SM-2. Empirical calibration is planned; this is not a complete, calibrated FSRS-v4 implementation.

### 3. Scientific Research Target: Item Response Theory (IRT / TRI 3PL)
To evolve beyond ordinal difficulty tags (1 to 5) into continuous psychometrics, future offline data science experiments will calibrate items using the Three-Parameter Logistic Model:
$$P(\theta) = c + \frac{1 - c}{1 + e^{-a(\theta - b)}}$$
- $\theta$: Latent mathematical proficiency of the student.
- $a$: Item discrimination power.
- $b$: Item intrinsic difficulty parameter.
- $c$: Pseudo-guessing parameter for multiple-choice questions.
- *Status:* Formal research roadmap. No custom latent trait estimator is claimed as deployed today.

---

## 🛠️ Data Engineering & MLOps Highlights

- **Data Integrity & Traceability:** The tutor records hashes for available inputs to support provenance. A digest can verify matching bytes when the underlying data is available.
- **Strict Data Contracts:** Clean Pydantic schemas (DTOs) enforce input/output contracts across all FastAPI routes.
- **Relational Integrity with Row Level Security (RLS):** 20 PostgreSQL tables hosted on Supabase enforce multi-tenant isolation so no student data can ever leak across sessions.
- **Multi-Model Strategy Pattern:** A dynamic routing gateway decouples application code from concrete AI providers:
  - **NVIDIA Nemotron 70B/120B:** Formal derivation and rigorous verification.
  - **Google Gemini Flash-Lite:** OCR of handwritten student notebook pages; latency depends on the model, input, and provider availability.
  - **DeepSeek:** Conceptual suggestions and creative heuristic shortcuts.

---

## 💻 Tech Stack

| Domain | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, KaTeX |
| **Backend** | Python 3.12, FastAPI, Pydantic V2, Uvicorn |
| **Database & Auth** | Supabase (PostgreSQL with RLS), deterministic SHA-256 hashing |
| **Applied AI & Vision** | Google Gemini (OCR), NVIDIA NIM / Nemotron, DeepSeek |
| **Psychometrics & Memory**| SM-2 Engine (Active in production), FSRS-inspired scheduler (Experimental), IRT 3PL (Research Roadmap) |
| **Testing & Quality** | pytest (Backend & Core architecture), TypeScript, Next.js builds, Node.js API integration tests, and browser checks |

---

## 🎯 Current Status & Deliberate Engineering Roadmap

- [x] **Monorepo Architecture:** Next.js 16 frontend + FastAPI backend.
- [x] **Epistemic Data Pipeline:** SHA-256 hashing and raw submission isolation.
- [x] **Discursive Workbench & Multimodal OCR:** KaTeX parsing of handwritten drafts.
- [x] **Searchable catalog:** Current counts from `/api/stats`, manual filters, and ordering based on profile preferences.
- [x] **Multi-Model Gateway:** Rerouting between Nemotron, Gemini, and DeepSeek.
- [ ] **Full Database Migration:** Replacing remaining prototype in-memory stores with durable PostgreSQL tables.
- [ ] **Empirical Calibration:** Fine-tuning FSRS parameters with real student interaction logs.
- [ ] **Model Evals Harness:** Systematic latency, cost, and hallucination benchmark suite across mathematical task types.

---

## Release verification

- Production build and TypeScript passed CI alongside backend tests.
- 14 pedagogical engine tests and four ordering regressions passed. API regressions also passed against the production domain.
- Browser checks covered hints in training, level-5 confirmation above Focus Mode, tablet layout, and the mock-exam restriction. They did not call live AI providers or measure stylus refresh rate.
- Next: validate authenticated hints and persistence after reload, measure provider latency/cost, and consolidate review scheduling. See the [master roadmap](docs/roadmap.md).

To repeat ordering regressions with the local frontend running:

```bash
cd frontend
node --test scripts/test-question-personalization.mjs
```

## 👨‍💻 About the Author

**Guilherme Henrique Mendes**  
*Undergraduate in Mathematics at Universidade Federal Fluminense (UFF)*  
Passionate about Data Science, Machine Learning, Psychometrics, and Software Engineering.

- 💼 **LinkedIn:** [linkedin.com/in/ghmendes02](https://linkedin.com/in/ghmendes02)
- 🐙 **GitHub:** [github.com/StylishGH](https://github.com/StylishGH)
- 📧 **Email:** [ghmendes@id.uff.br](mailto:ghmendes@id.uff.br)

---

*Lemmas is the learning platform. MathAI is the specialized intelligence layer powering it.*
