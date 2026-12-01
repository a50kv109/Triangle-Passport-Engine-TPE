# Release Notes — Triangle Passport Engine (TPE) v1.1.0

**Release Date:** 2026-12-01  
**Version:** 1.1.0  
**Repository:** `https://github.com/a50kv109/Triangle-Passport-Engine-TPE`  
**Status:** Open-Source Release Candidate

## Highlights

- **Standalone 7-Section TPE Workspace & 3-Zone Connected Constructor**: Direct mounting of `TpeWorkspace` (`01. Constructor`, `02. Canonical Geometry`, `03. Passport`, `04. M1–M5 Classification`, `05. Radius Search`, `06. Verification`, `07. Documentation`) linking interactive SVG board, parameter table/sliders, and live `TGP 1.0 / TPE 1.1` passports.
- **`TriangleSolver`**: Autonomous reconstruction of right-angled triangles from partial parameters (`A, B, C, alpha, beta, r, S, P, p` in `deg`/`rad`, including rational strings such as `"355/113"`) or 2D vertices, with contradiction diagnostics and 1-parameter incircle family search (`findTriangleFamily`).
- **`CanonicalGeometryAdapter`**: Unified integration with `CANONICAL_OPPOSITE_SIDE_V1` and world-frame barycentric incenter $I$ and touch points $T_a, T_b, T_c$.
- **Adaptive Coordinate System (`src/geometry/adaptiveGrid.ts`)**: Strict separation of mathematical geometry from isotropic `AutoFit`, `AdaptiveGridScale` (`{1,2,5} × 10^k`, `Auto`/`Manual` step, anti-crowding label strides), zero-drift zoom/pan, scale-proportional vertex dragging, and provenance `LengthUnit` labels across $10^{-4}$ to $10^{4}$+ scales.
- **Exact & Approximate Dual Arithmetics**: Pure `BigInt` (`EXACT`) strictly isolated from IEEE-754 float64 (`APPROXIMATE`).
- **M1–M5 & TGP 1.0 Read-Only Integrity**: Unmodified M1–M5 (`src/core/**`) and TGP 1.0 (`src/tgp/**`) modules verified by SHA-256 digests (`docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`), issuing `TpeTrianglePassport` with UI-independent deterministic SHA-256 digests.
- **Comprehensive Test Suite**: Full test coverage across `geometry.test.ts`, `incenterPartition.test.ts`, M1–M5 (`src/tests/core/*.test.ts`), `tgp1.test.ts`, `tpe.test.ts` (26 tests), and `adaptiveGrid.test.ts` (12 tests).
