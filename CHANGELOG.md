# Changelog

## [1.3.1] - 2026-11-30
- **TPE `1.1.0` Evolution**:
  - Added `TriangleSolver` (`solveTriangle`, `reconstructTriangle`, `validateTriangleConstraints`, `findTriangleFamily`) supporting full and partial parameters (`A, B, C, alpha, beta, gamma, r, S, P, p` in `deg` / `rad`, plus arbitrary 2D `vertices`).
  - Added `CanonicalGeometryAdapter` (`buildCanonicalGeometry`, `buildIncircle`) bridging `CANONICAL_OPPOSITE_SIDE_V1` (`calculateCanonicalFourCircles`) and arbitrary world-frame 2D transformations with barycentric incenter $I$ and exact side touch points $T_a, T_b, T_c$.
  - Fixed Incircle-Leg formula to $B = \frac{2r(A - r)}{A - 2r}$ ($A > 2r$) in both exact `BigInt` and continuous paths.
  - Added non-mutating overdetermined contradiction diagnostics with explicit suggested corrections, and explicit M1–M5 `APPLICABLE` / `NOT_APPLICABLE` status reporting.
  - Added `TpeTrianglePassport` (`tpeVersion: 1.1.0`) alongside `TGP 1.0`, `verifyTrianglePassport`, `serializePassport`, and `deserializePassport`.
  - Upgraded `TpeWorkspace` UI into 2 interactive modes ("Build / Reconstruct" & "Search by Radius `r`") with canonical/world-frame SVG diagrams, tangency markers $T_a, T_b, T_c$, contradiction repair triggers, and JSON download/comparison.
  - Expanded TPE golden & property test suite (`src/tests/tpe/tpe.test.ts`) to 26 scenarios.

## [1.3.0] - 2026-11-30
- Introduced **Triangle Passport Engine (TPE)**: standalone deterministic right-triangle passportization and incircle geometry engine.
- Added support for both side-length and vertex-coordinate inputs.
- Integrated M1-M5 classification adapter for integer Pythagorean triples.
- Added full TPE interactive workspace in UI with visual SVG diagrams, passport JSON inspector, and passport comparison.

## [1.2.0] - 2026-11-29
- Released TGP 1.0 (Triangle Geometry Passport) standard and M1-M5 → TGP read-only adapter.
