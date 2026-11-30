# Repository Extraction Audit — Triangle Passport Engine (TPE) v1.1.0

## 1. Executive Summary

This document formalizes the architectural extraction of the **Triangle Passport Engine (TPE) v1.1.0** from the parent Pythagorean Circles & Canonical Geometry Laboratory into an autonomous, self-contained, open-source repository (`Triangle-Passport-Engine-TPE`).

TPE is a deterministic geometric reconstruction, verification, canonical construction, and passportization engine for right-angled triangles with inscribed circles.

---

## 2. Source Architecture vs. Target Autonomous Architecture

| Architectural Layer | Source State (Parent Lab) | Target State (Autonomous TPE v1.1.0) |
| :--- | :--- | :--- |
| **Repository Scope** | Monolithic lab containing 7 classification sections, research notes, and legacy M1–M5 modules. | Focused core library and interactive TPE Workspace (`src/tpe/`, `src/components/workspace/TpeWorkspace.tsx`, `src/tests/tpe/`). |
| **Package Identity** | `pythagoras-circles-canon-geometry-lab` (v1.2.0) | `triangle-passport-engine` (v1.1.0) |
| **Primary Engine** | Embedded in multi-applet router (`App.tsx`). | Standalone autonomous package with dedicated TPE runner and CLI test suites. |
| **Dependencies** | Shared global utils and heavy exploratory research scripts. | Minimized pure TypeScript math and geometric reconstruction core with zero extraneous research bloat. |

---

## 3. Core Component Inventory

The autonomous TPE v1.1.0 distribution comprises the following isolated layers:

- **L0 — Core Types & Contracts (`src/tpe/types.ts`, `errors.ts`, `exactHelpers.ts`)**: Strict TypeScript types for triangle inputs, partial parameters, vertices, solutions, validation diagnostics, and passport records.
- **L1 — Triangle Solver (`src/tpe/solver.ts`)**: Deterministic algebraic solver supporting partial parameters (`A, B, C, alpha, beta, gamma, r, S, P, p`), angle unit conversions (`deg`/`rad`), contradiction diagnostics, and 1-parameter incircle family searches (`findTriangleFamily`).
- **L2 — Canonical Geometry (`src/tpe/canonicalAdapter.ts`, `geometry.ts`)**: Implementation of `CANONICAL_OPPOSITE_SIDE_V1`, barycentric incenter $I$, touch points $T_a, T_b, T_c$, and arbitrary 2D world-frame rigid transformations.
- **L3 — Validation (`src/tpe/validation.ts`)**: Continuous and discrete invariant checks, incircle tangency tolerances scaled with radius magnitude (`tolR = 1e-7 * max(1, r)`).
- **L4 — Classification Integration (`src/tpe/classification.ts`)**: Read-only wrapper around frozen M1–M5 modules (`src/core/*`) ensuring proper `APPLICABLE` vs `NOT_APPLICABLE` guards.
- **L5 — Passport & TGP (`src/tpe/passport.ts`)**: Generation of `TpeTrianglePassport` and semantic integration with TGP 1.0 (`src/tgp/*`) including SHA-256 fingerprinting and deterministic serialization.
- **L6 — API & Workspace (`src/tpe/api.ts`, `src/components/workspace/TpeWorkspace.tsx`)**: Clean public programmatic API and 7-section interactive GUI workspace.

---

## 4. Frozen Components Integrity & M1–M5 / TGP 1.0 Preservation

- **M1–M5 (`src/core/*`)**: Preserved byte-for-byte in read-only mode. Integrated via adapter layer without modifying internal mathematical algorithms.
- **TGP 1.0 (`src/tgp/*`)**: Maintained as the canonical passport and serialization standard. Provenance note hashing normalized to maintain deterministic SHA-256 digests.

---

## 5. Build and Test Verification

- **TypeScript Compilation**: `tsc --noEmit` exits with code 0 (zero errors).
- **Test Suite**: 26 comprehensive golden tests (`src/tests/tpe/tpe.test.ts`) covering algebraic solvers, canonical geometry, transformations, and passport comparisons pass successfully.
- **Production Bundle**: Vite production build completes cleanly.
