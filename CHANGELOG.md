# Changelog

All notable changes to **Triangle Passport Engine (TPE)** are documented in this file.

> **Versioning Policy**: As a standalone extracted product, TPE uses `1.1.0` as its release baseline (`package.json: "version": "1.1.0"`). Embedded standard versions remain distinct: **TGP Standard `1.0`**, **Canonical Model `CANONICAL_OPPOSITE_SIDE_V1`**, and **Frozen M1–M5 Core**. Pre-extraction development milestones recorded under the parent laboratory (`1.2.0`–`1.3.1`, including `docs/RELEASE_NOTES_v1.2.0.md`) are preserved below for historical traceability.

---

## [1.1.0] - 2026-12-01 (Standalone TPE Baseline)

### Adaptive Coordinate System & Release Stabilization
- Added **Adaptive Coordinate System** (`src/geometry/adaptiveGrid.ts`) with strict separation between mathematical coordinates, isotropic `ViewScale`, `AdaptiveGridScale` (`{1,2,5} × 10^k`, anti-overlap spacing, `Auto`/`Manual` modes), and `DisplayPrecision` formatting.
- Updated `CoordinateGrid.tsx` and `TpeCanonicalBoard.tsx` with integer-indexed drift-free grid lines, synchronous `AutoFit` initialization, viewport-resize & `K_o`-layer-aware refit, cursor-anchored zoom, and scale-proportional vertex dragging across micro ($10^{-4}$) to macro ($10^{4}$) regimes.
- Added exact rational string parsing (`"355/113"`) in `src/tpe/exactHelpers.ts` and optional `LengthUnit` (`unit`, `mm`, `cm`, `m`) provenance metadata in `src/tpe/types.ts`, `src/tpe/passport.ts`, and `TpeWorkspace.tsx` without implicit unit conversion.
- Added `src/tests/adaptiveGrid.test.ts` (including Passport UI-Independence and viewport-resize tests) wired into `npm test`.
- Aligned reproducible dependency lockfile (`bun.lock`), GitHub Actions workflow (`.github/workflows/ci.yml`), architectural specifications (`docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md`), milestone records (`docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md`), and frozen SHA-256 audits (`docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`).

### Standalone Extraction & Workspace Restoration
- Separated TPE from the parent classification laboratory shell so `src/App.tsx` mounts the standalone **TPE Workspace** directly.
- Implemented a **7-section interactive TPE workspace** (`01. Constructor`, `02. Canonical Geometry`, `03. Passport`, `04. M1–M5 Classification`, `05. Radius Search`, `06. Verification`, `07. Documentation`).
- Built the connected **3-zone Geometric Constructor** (`Interactive Canonical SVG Canvas` $\leftrightarrow$ `Parameter Table & Sliders` $\leftrightarrow$ `Live Triangle Passport`) powered by `CANONICAL_OPPOSITE_SIDE_V1`.
- Reused `CoordinateGrid` and coordinate transforms (`toScreen` / `toMath`) from the canonical geometry stand (`calculateCanonicalFourCircles`), adding interactive vertex dragging along axes (`A` along $+Oy$, `B` along $+Ox$) while preserving $\gamma = 90^\circ$ at $C=(0,0)$.
- Added live status distinction in the Parameter Table (`Given`, `Computed`, `Dragged`, `Conflict`) and interactive family scrubbing (`B = 2r(A - r) / (A - 2r)`, $A > 2r$) when `status === 'MULTIPLE'`.
- Standardized package metadata (`triangle-passport-engine` v1.1.0), `CITATION.cff`, `README.md`, `README_RU.md`, and `SECURITY.md`.

### Core Engine Capabilities (TPE v1.1.0)
- **`TriangleSolver`** (`src/tpe/solver.ts`): Reconstructs unique or parametric families from full/partial inputs (`A, B, C, alpha, beta, gamma, r, S, P, p` in `deg` / `rad`) or arbitrary 2D `vertices`, with non-mutating contradiction diagnostics and repair suggestions.
- **`CanonicalGeometryAdapter`** (`src/tpe/canonicalAdapter.ts`): Integrates `CANONICAL_OPPOSITE_SIDE_V1` (`calculateCanonicalFourCircles`) and world-frame rigid transforms with barycentric incenter $I$ and exact touch points $T_a, T_b, T_c$.
- **Validation & Classification**: `TPE-VAL-01..10` invariants (`src/tpe/validation.ts`) and strict `APPLICABLE` / `NOT_APPLICABLE` guards around frozen M1–M5 classification (`src/tpe/classification.ts`).
- **Passportization**: `TpeTrianglePassport` (`tpeVersion: "1.1.0"`) wrapping `TGP 1.0` (`src/tgp/*`) with deterministic SHA-256 digests and round-trip serialization.
- **Test Suite**: 26 TPE golden & property tests (`src/tests/tpe/tpe.test.ts`), alongside all geometry, M1–M5, TGP 1.0, and Adaptive Grid test suites.

---

## Pre-Extraction Parent Laboratory Lineage (Historical Archive)

*The entries below reflect internal version numbers from the parent `pythagoras-circles-canon-geometry-lab` repository prior to TPE extraction:*

### [Lab 1.3.1] - 2026-11-30
- Integrated `TriangleSolver`, `CanonicalGeometryAdapter`, corrected Incircle-Leg formula $B = \frac{2r(A - r)}{A - 2r}$ ($A > 2r$), and 26 TPE golden tests into the parent laboratory.

### [Lab 1.3.0] - 2026-11-30
- Initial introduction of the Triangle Passport Engine (TPE) module inside the parent laboratory with side-length and vertex-coordinate reconstruction.

### [Lab 1.2.0] - 2026-11-29
- Released **TGP 1.0** (Triangle Geometry Passport) standard and read-only M1–M5 $\to$ TGP adapter (plus historical parent-lab Two-Parameter Model release notes in `docs/RELEASE_NOTES_v1.2.0.md`).
