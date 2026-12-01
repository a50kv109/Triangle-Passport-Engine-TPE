# Repository Extraction & Reuse Audit — Triangle Passport Engine (TPE) v1.1.0

## 1. Executive Summary

This document records the architectural extraction of **Triangle Passport Engine (TPE) v1.1.0** from the parent *Pythagoras — Circles Canonical Geometry Laboratory* into an autonomous, reproducible open-source product (`Triangle-Passport-Engine-TPE`), following the principle **REUSE BEFORE REBUILD**.

---

## 2. Stage A — Reuse Map from Parent Canonical Geometry Laboratory

| Parent Lab Component | File / Function | Purpose | Reuse Strategy in TPE v1.1.0 |
| :--- | :--- | :--- | :--- |
| Canonical Four/Five-Circles Core | `src/canonical/canonicalFourCircles.ts` (`calculateCanonicalFourCircles`) | Computes `CANONICAL_OPPOSITE_SIDE_V1` vertices `C=(0,0), A=(0,B), B=(A,0)`, incenter $I$, incircle $K_i$, touch points $T_a, T_b, T_c$, circumcircle $K_o$, and incenter partition | **Direct import via adapter** (`src/tpe/canonicalAdapter.ts`) with extension to world-frame 2D rigid transforms |
| Canonical Type Contracts | `src/canonical/types.ts` | Formal `CanonicalFourCirclesModel` & `CANONICAL_OPPOSITE_SIDE_V1` definitions | **Direct dependency** of `src/canonical/canonicalFourCircles.ts` |
| Coordinate Transforms | `src/geometry/transforms.ts` (`toScreen`, `toMath`) | Notation-agnostic Cartesian $\leftrightarrow$ SVG screen coordinate mapping | **Direct import** in `src/components/geometry/TpeCanonicalBoard.tsx` |
| Adaptive Scale & Grid Management | `src/geometry/adaptiveGrid.ts` (`computeAutoFitTransform`, `computeAdaptiveGridScale`, `zoomAroundPoint`) | Decouples mathematical coordinates from isotropic `ViewScale`, `GridStep`, and `DisplayPrecision` across micro ($10^{-4}$) to macro ($10^{4}$) scales | **Added cleanly** in `src/geometry/` without touching mathematical cores or passport digests |
| Coordinate Grid SVG | `src/components/geometry/CoordinateGrid.tsx` | Drift-free integer-indexed SVG grid supporting `Auto`/`Manual` step modes and anti-overlap label strides | **Direct reuse & enhancement** in `src/components/geometry/TpeCanonicalBoard.tsx` |
| Interactive Drag Pattern | `src/components/geometry/InteractivePoint.tsx` | Axis-constrained draggable vertex handle pattern (`+Oy` / `+Ox`) | **Adapted to canonical notation** (`A=(0,B)` on `+Oy`, `B=(A,0)` on `+Ox`, fixed `C=(0,0)`) with scale-proportional snapping inside `TpeCanonicalBoard.tsx` |
| Legacy OAB Drawing Views | `src/components/geometry/RightTriangleView.tsx`, `FourCirclesView.tsx` | Legacy `O=(0,0), a=|OA|, b=|OB|` drawing layers | **Not imported into TPE UI** (legacy `OAB` naming conflicts with `CANONICAL_OPPOSITE_SIDE_V1`; replaced by clean canonical board) |
| M1–M5 Number Theory & Classification | `src/core/**` | Exact BigInt Pythagorean triple classification & class passports | **Frozen read-only** via `src/tpe/classification.ts` |
| TGP 1.0 Passport Standard | `src/tgp/**` | Canonical `TgpPassport` creation, validation, and SHA-256 serialization | **Frozen read-only** via `src/tpe/passport.ts` & `src/tpe/api.ts` |

---

## 3. Source vs. Target Architecture

| Layer | Parent Lab State | Standalone TPE v1.1.0 State |
| :--- | :--- | :--- |
| **Application Root** | `src/App.tsx` defaulted to `'classification'` shell with 7 research tabs and `"Return to Classification Lab"` links. | `src/App.tsx` mounts `TpeWorkspace` directly as the autonomous TPE product. |
| **Geometric Constructor** | Separate static `GeometryDiagram` without zoom/pan or vertex dragging. | Connected 3-Zone Workspace (`TpeCanonicalBoard` $\leftrightarrow$ `Parameter Table & Sliders` $\leftrightarrow$ `Live Passport`) with `AutoFit`, `AdaptiveGridScale`, and axis vertex dragging. |
| **Package, Lockfile & CI** | `pythagoras-circles-lab` / parent lab v1.2.0–1.3.1 | `triangle-passport-engine` v1.1.0, aligned `bun.lock`, `CITATION.cff`, `CHANGELOG.md`, `README.md`, `README_RU.md`, and `.github/workflows/ci.yml` (`bun install --frozen-lockfile`). |

---

## 4. Core Component Inventory (L0–L6)

- **L0 — Core Types & Contracts**: `src/tpe/types.ts`, `src/tpe/errors.ts`, `src/tpe/exactHelpers.ts`
- **L1 — Triangle Solver**: `src/tpe/solver.ts` (`solveTriangle`, `reconstructTriangle`, `validateTriangleConstraints`, `findTriangleFamily`)
- **L2 — Canonical Geometry**: `src/tpe/canonicalAdapter.ts`, `src/tpe/geometry.ts`, `src/canonical/canonicalFourCircles.ts`
- **L3 — Validation**: `src/tpe/validation.ts` (`TPE-VAL-01..10`)
- **L4 — Classification Integration**: `src/tpe/classification.ts` + frozen `src/core/**`
- **L5 — Passport & TGP**: `src/tpe/passport.ts` + frozen `src/tgp/**`
- **L6 — API, Adaptive Visualization & Workspace**: `src/tpe/api.ts`, `src/tpe/index.ts`, `src/geometry/adaptiveGrid.ts`, `src/components/geometry/CoordinateGrid.tsx`, `src/components/geometry/TpeCanonicalBoard.tsx`, `src/components/workspace/TpeWorkspace.tsx`, `src/App.tsx`

---

## 5. License & Provenance Notes

- All TPE (`src/tpe/**`), Adaptive Coordinate System (`src/geometry/adaptiveGrid.ts`), canonical stand (`src/canonical/**`), M1–M5 (`src/core/**`), and TGP 1.0 (`src/tgp/**`) source files carry `SPDX-License-Identifier: MIT` authored by **Andrey Artsybashev**.
- `LICENSE` at repository root specifies MIT License.
- Archival research literature and parent-lab audit documents (`docs/archive/`, `docs/experiments/`, `public/assets/aistudio/`, root `M*_IMPLEMENTATION_REPORT.md` files) remain preserved for mathematical provenance.
