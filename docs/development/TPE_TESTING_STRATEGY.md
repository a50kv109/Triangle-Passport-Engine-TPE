# TPE Testing Strategy

**Test Suite:** `src/tests/tpe/tpe.test.ts`  
**Execution:** `npm run test:tpe` or as part of `npm test`

## 1. Golden Scenarios (26 Automated Tests)

1. **Discrete Reference Triples**: `(3, 4, 5)` (`CL-R1-D2`), `(5, 12, 13)` (`CL-R2-D4`), `(8, 15, 17)` (`r=3`).
2. **Continuous / Non-Integer Triangles**: rational `(2.5, 6, 6.5)`, isosceles `(1, 1, √2)` (`A_EQ_B`), irrational `(1, √2, √3)`.
3. **Partial Parameter Reconstruction**: `A+B`, `A+C`, `A+alpha` (in `deg` and `rad`), `r+A` (`r=2, A=5 -> 5-12-13` and `r=2, A=6 -> 6-8-10`), `r+C`, `r+S`, `r+P`, `S+C`, `P+A`.
4. **Underdetermined & Infinite Family Cases**: `r`-only (`status: 'MULTIPLE'`, `B = 2r(A-r)/(A-2r)`), `findTriangleFamily` with `integerOnly` & `primitiveOnly`, angles-only (`status: 'INSUFFICIENT_DATA'`, `missingDegreesOfFreedom: 1`).
5. **Overdetermined Contradictions & Non-Mutation**: `A=3, B=4, C=6` preserves `originalInput.C === 6` and suggests `C=5`; bound violations (`r=3, A=5 <= 2r`); invalid angles (`alpha=95°`), `gamma != 90°`, `P != 2p`.
6. **Canonical & World-Frame 2D Transformations**: `C=(0,0), A=(0,B), B=(A,0)` exact verification; translated, rotated, and reflected 2D vertices checking `|I - Tx| = r` and perpendicularity residuals (`maxPerpResidual ~ 0`).
7. **Exactness & BigInt Precision Guards**: `(0.3, 0.4, 0.5)` and `(1, 1, √2)` coordinates stay `APPROXIMATE`; `BigInt > 2^53` triples (`3e17`-scale) preserve exact decimal strings without `float64` loss.
8. **Passport Integrity & Serialization**: `A > B` orientation preservation in `TpeTrianglePassport` vs `0 < a < b` normalization in `TGP 1.0`, SHA-256 digest verification, JSON round-trip, deterministic `tgpId`, passport comparison.

## 2. Property-Based Checks

- **Leg-Swap Symmetry (`A <-> B`)**: preserves `C, r, S, P, tgpId` and swaps `alpha <-> beta`.
- **Homogeneous Scaling (`k = 2.5`)**: `r`, `P` scale by `k`; `S` scales by `k^2`; angles remain invariant.
- **Forward-Reverse Consistency**: every metric pair extracted from `buildCanonicalGeometry` reconstructs back to the same `(A, B, C, r)` within `1e-6`.
