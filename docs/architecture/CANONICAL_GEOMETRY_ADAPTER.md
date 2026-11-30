# Canonical Geometry Adapter Specification

**Module:** `src/tpe/canonicalAdapter.ts`  
**Upstream Core:** `calculateCanonicalFourCircles` from `src/canonical/canonicalFourCircles.ts`

## 1. Canonical Opposite-Side Mapping (`CANONICAL_OPPOSITE_SIDE_V1`)

The canonical coordinate frame places the right triangle in the first quadrant with right-angle vertex at the origin:
- `C = (0, 0)` (right angle $\gamma = 90^\circ$)
- `A = (0, B)` on $+Oy$ (acute angle $\alpha = \operatorname{atan2}(A, B)$)
- `B = (A, 0)` on $+Ox$ (acute angle $\beta = \operatorname{atan2}(B, A)$)
- Side opposite `A`: `sideA = |BC| = A`
- Side opposite `B`: `sideB = |AC| = B`
- Hypotenuse opposite `C`: `sideC = |AB| = C`

## 2. Arbitrary 2D World Frame Support (`WORLD_TRANSFORMED`)

When triangles are supplied via arbitrary 2D coordinates (translated, rotated, or reflected), `buildCanonicalGeometry` preserves **both**:
1. `canonicalVertices`: standard `(0,B), (A,0), (0,0)` from `calculateCanonicalFourCircles(A, B)`.
2. `vertices`: actual transformed world-frame vertices `{ A: V_A, B: V_B, C: V_C }`.

In `WORLD_TRANSFORMED` mode, the adapter **never** assumes `center = (r, r)` or axis-aligned touch points. Instead it computes:

### Barycentric Incenter
$$I = \frac{A \cdot V_A + B \cdot V_B + C \cdot V_C}{A + B + C}$$

### True Side Touch Points
- On side $A = BC$: $T_a = V_C + \frac{r}{A}(V_B - V_C)$
- On side $B = AC$: $T_b = V_C + \frac{r}{B}(V_A - V_C)$
- On hypotenuse $C = AB$: $T_c = V_A + \frac{p - A}{C}(V_B - V_A)$, where $p - A = B - r$

### Residual Diagnostics (`tangencyResiduals`)
- `distA = ||I - T_a| - r|`
- `distB = ||I - T_b| - r|`
- `distC = ||I - T_c| - r|`
- `maxPerpResidual = max(|(I - T_a) \cdot \hat{u}_{CB}|, |(I - T_b) \cdot \hat{u}_{CA}|, |(I - T_c) \cdot \hat{u}_{AB}|)`
- `isInsideTriangle`: verified via non-zero triangle cross product and scaled tangency tolerance `<= 1e-7 * max(1, r)`.

## 3. Legacy `OAB` Mapping

For traceability with the historical `src/math/` stand (`OAB`), `CanonicalGeometryModel.legacyOabMapping` explicitly emits:
- `O = canonicalVertices.C = (0, 0)`
- `A_legacy = canonicalVertices.A = (0, B)` (`legOA = sideB`)
- `B_legacy = canonicalVertices.B = (A, 0)` (`legOB = sideA`)
