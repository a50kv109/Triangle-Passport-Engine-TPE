# Triangle Passport Engine (TPE) v1.1.0

**Triangle Passport Engine (TPE)** is an autonomous, deterministic geometric constructor, partial-parameter right-triangle solver, canonical incircle modeler (`CANONICAL_OPPOSITE_SIDE_V1`), and standardized passportization engine (**TGP 1.0 / TPE 1.1**).

Repository: [https://github.com/a50kv109/Triangle-Passport-Engine-TPE](https://github.com/a50kv109/Triangle-Passport-Engine-TPE)

---

## Architecture & Capabilities

- **3-Zone Connected Geometric Constructor (`01. Constructor`)**:
  1. **Interactive Canonical SVG Canvas with Adaptive Coordinate System**: Rendered strictly from `CANONICAL_OPPOSITE_SIDE_V1` (`C=(0,0), A=(0,B), B=(A,0)`), displaying legs `A, B`, hypotenuse `C`, angles $\alpha, \beta, \gamma = 90^\circ$, incenter $I$, incircle $K_i$, inradius $r$, touch points $T_a, T_b, T_c$, optional Thales circumcircle $K_o$, and incenter partition $S = S_A + S_B + S_C = pr$. Uses `AutoFit` + `AdaptiveGridScale` (`{1,2,5} × 10^k` nice steps, `Auto`/`Manual` grid step, zero-drift cursor zoom, pan, scale-proportional vertex dragging along axes, and length unit labels without altering geometry).
  2. **Interactive Parameter Table & Sliders**: Enter any subset of `A, B, C, alpha, beta, r, S, P` (in `deg` or `rad`, including rational strings such as `355/113`) or 2D `vertices`, plus optional provenance `lengthUnit` (`unit`, `mm`, `cm`, `m`). Distinguishes `Given`, `Computed`, `Dragged`, and `Conflict` states with non-mutating contradiction diagnostics and one-click repair suggestions.
  3. **Live Triangle Passport**: Synchronously generates verifiable `TGP 1.0` and `TPE 1.1` passports with deterministic SHA-256 digests (`tgpId`, `deterministicDigest`), strictly invariant under UI zoom, grid step, or viewport changes.
- **7-Section Standalone Workspace**:
  - `01. Constructor` — Connected constructor, parameter table, family explorer, and live passport summary.
  - `02. Canonical Geometry` — Expanded multi-layer canvas with canonical vs. world-frame coordinates and tangency residual telemetry.
  - `03. Passport` — Full `TGP 1.0` / `TPE 1.1` JSON viewer, copy/download `.json`, and passport comparison.
  - `04. M1–M5 Classification` — Strict `APPLICABLE` vs. `NOT_APPLICABLE` guard with Euclid parameters $(m,n,u,v)$ and class metadata for verified integer Pythagorean triples.
  - `05. Radius Search` — Incircle-first exploration ($B = \frac{2r(A - r)}{A - 2r}, A > 2r$ and $xy = 2r^2$) with integer/primitive filters.
  - `06. Verification` — Complete `TPE-VAL-01..10` invariant verification checklist.
  - `07. Documentation` — Embedded reference index for repository specifications.
- **Exact & Approximate Separation**: Pure `BigInt` arithmetic in `EXACT` mode (zero precision loss even beyond $2^{53}$) cleanly isolated from tolerance-controlled `float64` continuous geometry in `APPROXIMATE` mode.
- **Frozen Core Integrity**: Read-only integration with frozen M1–M5 (`src/core/*`) and TGP 1.0 (`src/tgp/*`) modules.

---

## Versioning Summary

| Component / Artifact | Version / Identifier | Notes |
| :--- | :--- | :--- |
| **TPE Package Release** | `1.1.0` (`package.json`) | Standalone Triangle Passport Engine product baseline |
| **TPE Passport Format** | `1.1.0` (`TpeTrianglePassport`) | Wraps `TGP 1.0` + provenance, canonical model, and SHA-256 digest |
| **TGP Passport Standard** | `1.0` (`TgpPassport`) | Frozen interoperable passport schema (`src/tgp/**`) |
| **Canonical Geometry Model** | `CANONICAL_OPPOSITE_SIDE_V1` | Right vertex `C=(0,0)`, `A=(0,B)`, `B=(A,0)` |
| **M1–M5 Core** | Frozen (`src/core/**`) | Discrete Pythagorean triple classification (`36` files) |

---

## Quick Start

Requires **Node.js 20+** and **Bun** (`bun.lock` is the reproducible lockfile used by CI):

```bash
bun install --frozen-lockfile
bun run lint
bun run test
bun run build
bun run dev
```

*(Open `http://localhost:3000` in your browser. `npm run lint`, `npm test`, `npm run build`, and `npm run dev` also run the same scripts once dependencies are installed.)*

---

## Documentation Index

- **Architecture & Specifications**:
  - [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
  - [`docs/architecture/TPE_ARCHITECTURE.md`](docs/architecture/TPE_ARCHITECTURE.md)
  - [`docs/architecture/TRIANGLE_SOLVER_SPEC.md`](docs/architecture/TRIANGLE_SOLVER_SPEC.md)
  - [`docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md`](docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md)
  - [`docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md`](docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md)
- **User Guide & Milestones**:
  - [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)
  - [`docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md`](docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md)
- **Mathematics**:
  - [`docs/mathematics/TRIANGLE_RECONSTRUCTION_MODEL.md`](docs/mathematics/TRIANGLE_RECONSTRUCTION_MODEL.md)
- **API & Passport Standards**:
  - [`docs/api/TPE_API.md`](docs/api/TPE_API.md)
  - [`docs/api/TGP_FORMAT.md`](docs/api/TGP_FORMAT.md)
- **Audit & Testing**:
  - [`docs/audit/REPOSITORY_EXTRACTION_AUDIT.md`](docs/audit/REPOSITORY_EXTRACTION_AUDIT.md)
  - [`docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`](docs/audit/FROZEN_COMPONENTS_INTEGRITY.md)
  - [`docs/audit/TPE_V1_1_0_TECHNICAL_AUDIT.md`](docs/audit/TPE_V1_1_0_TECHNICAL_AUDIT.md)
  - [`docs/development/TPE_TESTING_STRATEGY.md`](docs/development/TPE_TESTING_STRATEGY.md)
  - [`docs/development/TPE_MIGRATION_REPORT.md`](docs/development/TPE_MIGRATION_REPORT.md)
  - [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)
  - [`docs/RELEASE_READINESS.md`](docs/RELEASE_READINESS.md)
  - [`docs/GITHUB_PUBLICATION_CHECKLIST.md`](docs/GITHUB_PUBLICATION_CHECKLIST.md)
