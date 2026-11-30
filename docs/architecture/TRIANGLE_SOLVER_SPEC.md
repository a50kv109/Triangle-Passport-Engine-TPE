# TriangleSolver Specification

**Module:** `src/tpe/solver.ts`  
**Entry Points:** `solveTriangle`, `reconstructTriangle`, `validateTriangleConstraints`, `findTriangleFamily`

## 1. Supported Input Parameters

`PartialTriangleInput` accepts any subset of:
- **Linear / Area / Perimeter scalars** (`number | string | bigint`, strictly `> 0`):
  - `A`: leg opposite vertex `A` (`|BC|`)
  - `B`: leg opposite vertex `B` (`|AC|`)
  - `C`: hypotenuse opposite right vertex `C` (`|AB|`)
  - `r`: incircle radius `(A + B - C) / 2`
  - `S`: triangle area `(A * B) / 2`
  - `P`: perimeter `A + B + C`
  - `p`: semiperimeter `P / 2`
- **Angles** (`angleUnit: 'deg' | 'rad'`, default `'deg'`):
  - `alpha`: acute angle at `A` (`0 < alpha < 90°` or `π/2`)
  - `beta`: acute angle at `B` (`0 < beta < 90°` or `π/2`)
  - `gamma`: right angle at `C` (must match `90°` or `π/2` within tolerance if supplied)
- **2D Coordinates**:
  - `vertices: { A: [x, y], B: [x, y], C: [x, y] }` (supports any translation, rotation, reflection, and automatic detection of the 90° vertex)
- **Tolerances**:
  - `tolerance: { absTol?: number; relTol?: number }` (defaults: `1e-9`, `1e-9`)

## 2. Solver Status Codes

| Status | Meaning |
|---|---|
| `UNIQUE` | A unique right triangle is determined and consistent with all provided constraints. |
| `MULTIPLE` | Either a symmetric pair `(A,B)` / `(B,A)` (e.g. `r + C`, `r + S`, `S + C`, `P + C`) OR a 1-parameter family (only `r` provided). |
| `INSUFFICIENT_DATA` | Missing scale or degrees of freedom (`0` params, `1` side/area/perimeter, or angles-only). |
| `NO_SOLUTION` | Contradictory overdetermined constraints, violated bounds (`C <= A`, `A <= 2r`, `C < (2+2√2)r`, `S < (3+2√2)r^2`), or non-right 2D vertices. |
| `INVALID_INPUT` | Non-finite, non-positive, out-of-range acute angle, or malformed values. |

## 3. Resolution Priority & Exact BigInt Arithmetic

When inputs are parseable as exact positive integers (`bigint` or decimal integer strings / safe integer numbers), `solveTriangle` routes through pure `BigInt` paths before falling back to `float64`:

1. `A & B` → `C = sqrt(A^2 + B^2)` (`exactSqrtBigInt`)
2. `A & C` → `B = sqrt(C^2 - A^2)` (`C > A`)
3. `B & C` → `A = sqrt(C^2 - B^2)` (`C > B`)
4. `r & A` → `B = 2r(A - r) / (A - 2r)` (`A > 2r`)
5. `r & B` → `A = 2r(B - r) / (B - 2r)` (`B > 2r`)
6. `r & C` → roots of `t^2 - (C + 2r)t + 2r(C + r) = 0` (`C >= (2 + 2√2)r`)
7. `r & S` / `r & P` → `p = S / r`, `C = p - r`, roots of `t^2 - (p + r)t + 2S = 0` (`S >= (3 + 2√2)r^2`)
8. `alpha / beta` + 1 scalar (`A, B, C, r, S, P`)
9. `S` + `A / B / C / P`
10. `P` + `A / B / C`

Every candidate is checked against **all** user-supplied parameters via `checkContradictions` to detect overdetermined inconsistencies without mutating `originalInput`.

## 4. Coordinate Exactness Guard

In `solveFromVertices`, `mode: 'EXACT'` (`isExact: true`) is granted **only** when:
1. All 6 vertex coordinates parse as exact integers (`BigInt`).
2. Squared edge lengths `sqA, sqB, sqC` satisfy `sqA + sqB === sqC` in `BigInt`.
3. `exactSqrtBigInt(sqA)`, `exactSqrtBigInt(sqB)`, `exactSqrtBigInt(sqC)` all yield exact integer roots.
4. `2n * r = A + B - C` is strictly positive and even (`(twoR & 1n) === 0n`).

All non-integer coordinates (e.g. `(0.3, 0.4, 0.5)`) or irrational hypotenuses (e.g. `(1, 1, √2)`) remain strictly `APPROXIMATE` (`CONTINUOUS`).
