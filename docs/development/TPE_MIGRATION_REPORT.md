# TPE Evolution & Migration Report

**Date:** 2026-11-30  
**Scope:** Refactoring & enhancement of `src/tpe/*`, `src/components/workspace/TpeWorkspace.tsx`, `src/tests/tpe/tpe.test.ts`, and architectural documentation.

## 1. Key Defects Resolved in Prior TPE (`1.0.0`)

| Defect | Prior Behavior | Resolution in TPE `1.1.0` |
|---|---|---|
| Hardcoded canonical incircle in `VERTICES` mode | `center = (r, r)` and hypotenuse touch point `[a-r, b-r]` regardless of vertex positions | `canonicalAdapter.ts` computes barycentric $I = \frac{A V_A + B V_B + C V_C}{A+B+C}$ and true side touch points $T_a, T_b, T_c$ in active world frame |
| Legacy vertex frame contradiction | Placed `B=(0,0), A=(a,0), C=(0,b)` contradicting canonical stand | Uses `CANONICAL_OPPOSITE_SIDE_V1` (`C=(0,0), A=(0,B), B=(A,0)`) via `calculateCanonicalFourCircles`, plus explicit `legacyOabMapping` |
| Unsafe `Number()` on large `BigInt` | Validation & classification parsed `Number(model.a)` | `validation.ts` and `classification.ts` run pure `BigInt` checks on `exactValues` / decimal strings |
| False `isExact` on `VERTICES` floats | Tested `Number.isInteger(aFloat)` after `Math.sqrt` | `solveFromVertices` requires all 6 integer `BigInt` coords, exact `exactSqrtBigInt` edge roots, and positive even `A+B-C` |
| Incomplete `r + A` leg formula | Used `(A*r)/(A-2r)` instead of `2r(A-r)/(A-2r)` | Fixed to exact identity `B = 2r(A - r) / (A - 2r)` in both `BigInt` and `float64` paths |
| Limited input model | Only `SIDES` (`a,b,c`) and `VERTICES` | Full `TriangleSolver` supporting partial parameters (`A,B,C,alpha,beta,gamma,r,S,P,p`), `deg/rad`, contradiction diagnostics, and `findTriangleFamily` |

## 2. Canonical Stand <-> TPE Mapping Table

| Canonical Stand (`src/canonical/`) | TPE (`src/tpe/`) | Notes |
|---|---|---|
| `sideA` (`\|BC\|` opposite `A`) | `TriangleSolution.A`, `CanonicalGeometryModel.A` | Opposite acute angle `alpha` |
| `sideB` (`\|AC\|` opposite `B`) | `TriangleSolution.B`, `CanonicalGeometryModel.B` | Opposite acute angle `beta` |
| `sideC` (`\|AB\|` opposite `C`) | `TriangleSolution.C`, `CanonicalGeometryModel.C` | Hypotenuse opposite `gamma = 90°` |
| `vertexC = (0,0), vertexA = (0,B), vertexB = (A,0)` | `canonicalVertices` | Always matches `CANONICAL_OPPOSITE_SIDE_V1` |
| `incircleKi` | `CanonicalGeometryModel.incircle` (`id: 'Ki'`) | Extended to `WORLD_TRANSFORMED` frames |
| `incenterPartition` | `CanonicalGeometryModel.incenterPartition` | Exact area partition $S = pr = S_A + S_B + S_C$ |
| Legacy `OAB` (`O=(0,0), OA=sideB, OB=sideA`) | `CanonicalGeometryModel.legacyOabMapping` | Read-only backward mapping |

## 3. Verification Status & Frozen Module Integrity

- **Frozen M1–M5 (`src/core/*`)**: Untouched; consumed read-only by `src/tpe/classification.ts` and `src/tpe/solver.ts` (`classifyRadius`, `buildClassPassport`, `tgpFromM3Triple`).
- **TGP 1.0 (`src/tgp/*`)**: Untouched; consumed via `createDiscreteTgpPassport`, `createContinuousTgpPassport`, `verifyTgpPassport`, `sha256Hex`, `serializeTgpPassport`, `deserializeTgpPassport`.
- **Atlas**: Inspected as architectural reference only; zero runtime or compile-time dependencies added to TPE.
