# Triangle Passport Engine (TPE) — Architecture Overview

**Version:** 1.1.0  
**Math Model:** `CANONICAL_OPPOSITE_SIDE_V1`  
**Passport Standards:** `TGP 1.0` & `TPE 1.1`

## 1. System Overview

Triangle Passport Engine (TPE) is a modular TypeScript library, deterministic computation engine, and interactive workspace for reconstructing, verifying, canonically visualizing, and issuing tamper-evident geometry passports for right-angled triangles.

## 2. Engine Modules (`src/tpe/`)

- **`solver.ts` (`TriangleSolver`)**: Reconstructs triangles from partial geometric evidence (`A, B, C, alpha, beta, r, S, P, p`, vertices), detecting `UNIQUE`, `MULTIPLE`, `INSUFFICIENT_DATA`, `NO_SOLUTION`, and `INVALID_INPUT` without mutating contradictory inputs.
- **`exactHelpers.ts`**: Pure `BigInt` helpers (`exactSqrtBigInt`, `solvePositiveBigIntQuadratic`) and lossless exact rational string parsing (`tryParseExactRationalString`, e.g., `"355/113"`).
- **`canonicalAdapter.ts` (`CanonicalGeometryAdapter`)**: Bridges solver solutions to `CANONICAL_OPPOSITE_SIDE_V1` (`calculateCanonicalFourCircles`), computing world-frame barycentric incenter $I$ and touch points $T_a, T_b, T_c$.
- **`validation.ts` (`validateTriangleGeometry`)**: Executes 10 invariant checks (`TPE-VAL-01..10`) covering positivity, Pythagorean identity, triangle inequality, hypotenuse dominance, inradius identity, area consistency, tangent summation, and active-frame tangency distance.
- **`classification.ts` (`classifyTriangle`)**: Integrates frozen M1–M5 discrete Pythagorean classification (`src/core/*`) strictly when exact `BigInt` conditions hold, returning `APPLICABLE` or `NOT_APPLICABLE`.
- **`passport.ts` (`createTrianglePassport`, `verifyTrianglePassport`)**: Issues unified `TpeTrianglePassport` (`1.1.0`) and `TgpPassport` (`1.0`) instances with deterministic SHA-256 content digests (`tgpId`, `deterministicDigest`), strictly independent of UI projection or scale state.
- **`api.ts`**: Unified public interface including serialization, deserialization, and passport comparison.

## 3. Adaptive Visualization & Workspace Layer (`src/geometry/`, `src/components/`)

- **`src/geometry/adaptiveGrid.ts` & `src/geometry/transforms.ts`**: Implements `AutoFit` (`computeCanonicalBoundingBox`, `computeAutoFitTransform`), `AdaptiveGridScale` (`computeAdaptiveGridScale`), zero-drift cursor zoom (`zoomAroundPoint`), and scale-aware formatting (`formatGridNumber`, `formatMathDisplayValue`). Strictly isolated from mathematical coordinates and passport digests.
- **`src/components/geometry/CoordinateGrid.tsx`**: Integer-indexed drift-free SVG grid supporting `'auto'` and `'manual'` step modes, anti-overlap `lineStride`/`labelStride`, and unit labels.
- **`src/components/geometry/TpeCanonicalBoard.tsx`**: Interactive SVG constructor canvas with `AutoFit`, zoom/pan, scale-proportional axis dragging (`A` along $+Oy$, `B` along $+Ox$), `K_o` Thales circumcircle toggle, incenter partition overlay, and coordinate inspection HUD.
- **`src/components/workspace/TpeWorkspace.tsx`**: Standalone 7-section workspace uniting the 3-zone geometric constructor, passport inspector, M1–M5 classification view, incircle-first family search, verification log, and documentation index.

For detailed specifications, see [`docs/architecture/TPE_ARCHITECTURE.md`](architecture/TPE_ARCHITECTURE.md) and [`docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md`](architecture/ADAPTIVE_COORDINATE_SYSTEM.md).
