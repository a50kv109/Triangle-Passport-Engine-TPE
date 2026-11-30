# Triangle Passport Engine (TPE) — Architecture

**Version:** 1.1.0  
**Canonical Math Model:** `CANONICAL_OPPOSITE_SIDE_V1`  
**Passport Standard:** `TGP 1.0` (`tgp.triangle-geometry-passport`) + `TpeTrianglePassport`

## 1. Architectural Role & Layer Separation

TPE is an autonomous, framework-agnostic geometric computation, reconstruction, and verification engine located in `src/tpe/`. It acts as an independent verification & reconstruction engine alongside the frozen M1–M5 discrete Pythagorean classification modules (`src/core/*`) and the Canonical Four-Circles Stand (`src/canonical/*`).

```
User / UI / CLI Input (Full or Partial Parameters / 2D Vertices / Radius Query)
         │
         ▼
  [ TriangleSolver ]          src/tpe/solver.ts
    - Partial parameter reconstruction (A,B,C,alpha,beta,r,S,P,p,vertices)
    - Exact BigInt vs Approximate Float64 branching
    - Contradiction diagnostics & Incircle-First family search
         │
         ▼
  [ CanonicalGeometryAdapter ] src/tpe/canonicalAdapter.ts
    - Delegates canonical stand construction to calculateCanonicalFourCircles(A, B)
    - Computes world-frame barycentric incenter I & touch points Ta, Tb, Tc
    - Emits legacy OAB mapping metadata
         │
         ├──► [ Validator ]              src/tpe/validation.ts (10 invariant checks)
         ├──► [ M1-M5 Classifier ]       src/tpe/classification.ts (APPLICABLE / NOT_APPLICABLE)
         └──► [ Passport Builder ]       src/tpe/passport.ts (TGP 1.0 + TPE 1.1 + SHA-256)
```

## 2. Module Inventory (`src/tpe/`)

| Module | Responsibility | Pure BigInt / Float64 Discipline |
|---|---|---|
| `types.ts` | Contracts for `PartialTriangleInput`, `TriangleSolution`, `SolveTriangleResult`, `CanonicalGeometryModel`, `TpeTrianglePassport`, legacy `TriangleGeometryModel` | Type-only |
| `errors.ts` | `TpeError`, `TpeValidationError`, `TpeGeometricError` | Type-only |
| `exactHelpers.ts` | `tryParseExactBigInt`, `exactSqrtBigInt` (Newton integer root), `solvePositiveBigIntQuadratic` | Pure `BigInt` |
| `solver.ts` | `solveTriangle`, `validateTriangleConstraints`, `reconstructTriangle`, `findTriangleFamily` | Exact `BigInt` for integer Pythagorean cases; `float64` (`hypot`, `atan2`, trig) for continuous |
| `canonicalAdapter.ts` | `buildCanonicalGeometry`, `buildIncircle` integrating `src/canonical/canonicalFourCircles.ts` + world-frame rigid/reflection transforms | `float64` coordinate frame + tangency residuals |
| `geometry.ts` | Backward-compatible `buildTriangleGeometry` & `buildGeometryModelFromSolution` delegating to Solver + Canonical Adapter | Preserves `exactValues` strings |
| `validation.ts` | `validateTriangleGeometry` running `TPE-VAL-01..10` | Pure `BigInt` arithmetic checks when `isExact`; active-frame `|I - Tx| == r` check |
| `classification.ts` | `classifyTriangle` wrapping M1–M5 (`src/core/*`) and `tgpFromM3Triple` | Strict `BigInt` exact integer Pythagorean precondition; explicit `NOT_APPLICABLE` otherwise |
| `passport.ts` | `createTrianglePassport`, `verifyTrianglePassport`, SHA-256 digesting | Bridges `TGP 1.0` (`createDiscreteTgpPassport` / `createContinuousTgpPassport`) & `TpeTrianglePassport` |
| `api.ts` | Unified public exports, `serializePassport`, `deserializePassport`, `compareTrianglePassports` | Strict validation on serialize/deserialize |

## 3. Architectural Boundaries & Non-Mutation Guarantees

1. **Frozen Core Protection**: `src/core/*` (M1–M5) and `src/tgp/*` (TGP 1.0) are never modified. TPE consumes them strictly as read-only dependencies.
2. **Zero React/UI Coupling**: `src/tpe/*` contains zero React, DOM, or browser-only dependencies (`sha256Hex` from `src/tgp/digest.ts` is pure TypeScript).
3. **No Silent Input Mutation**: Contradictory inputs (e.g., `A=3, B=4, C=6`) never get silently rewritten into `(3, 4, 5)`. `SolveTriangleResult` returns `status: 'NO_SOLUTION'` with `originalInput` preserved and explicit `suggestedCorrections`.
4. **Canonical Opposite-Side Standard**: `C` is the right vertex `(0,0)`, `A=(0,B)` lies on `+Oy`, `B=(A,0)` lies on `+Ox`, with `A = |BC|` opposite vertex `A` and `B = |AC|` opposite vertex `B`.
