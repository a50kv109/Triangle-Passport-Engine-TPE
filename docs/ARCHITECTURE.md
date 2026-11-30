# Triangle Passport Engine (TPE) — Architecture Overview

**Version:** 1.1.0  
**Math Model:** `CANONICAL_OPPOSITE_SIDE_V1`  
**Passport Standards:** `TGP 1.0` & `TPE 1.1`

## 1. System Overview

Triangle Passport Engine (TPE) is a modular TypeScript library and computation engine for reconstructing, verifying, and issuing tamper-evident geometry passports for right-angled triangles.

## 2. Core Modules (`src/tpe/`)

- **`solver.ts` (`TriangleSolver`)**: Reconstructs triangles from partial geometric evidence (`A, B, C, alpha, beta, r, S, P, p`, vertices), detecting `UNIQUE`, `MULTIPLE`, `INSUFFICIENT_DATA`, `NO_SOLUTION`, and `INVALID_INPUT`.
- **`canonicalAdapter.ts` (`CanonicalGeometryAdapter`)**: Bridges solver solutions to `CANONICAL_OPPOSITE_SIDE_V1` (`calculateCanonicalFourCircles`), computing world-frame barycentric incenter $I$ and touch points $T_a, T_b, T_c$.
- **`validation.ts` (`validateTriangleGeometry`)**: Executes 10 invariant checks (`TPE-VAL-01..10`) covering positivity, Pythagorean identity, triangle inequality, hypotenuse dominance, inradius identity, area consistency, tangent summation, and active-frame tangency distance.
- **`classification.ts` (`classifyTriangle`)**: Integrates M1–M5 discrete Pythagorean classification (`src/core/*`) strictly when exact BigInt conditions hold, returning `APPLICABLE` or `NOT_APPLICABLE`.
- **`passport.ts` (`createTrianglePassport`, `verifyTrianglePassport`)**: Issues unified `TpeTrianglePassport` and `TgpPassport` instances with deterministic SHA-256 content digests.
- **`api.ts`**: Unified public interface including serialization, deserialization, and passport comparison.
