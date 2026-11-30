# TGP 1.0 & TPE 1.1 Passport JSON Format Specification

## 1. TGP 1.0 Standard (`tgp.triangle-geometry-passport@1.0.0`)

`TgpPassport` is the canonical interoperable JSON passport format defined in `src/tgp/types.ts` and `docs/tgp/TGP_SPECIFICATION.md`.

- **Domains**:
  - `DISCRETE` (`EXACT_INTEGER_STRING`): Pure lossless decimal integer strings (`TgpExactIntString`) and reduced rationals (`{ num, den }`). Enforces canonical leg ordering `0 < a < b < c`. Optional `classification` block (`M1_M5_PYTHAGOREAN_INRADIUS`).
  - `CONTINUOUS` (`APPROXIMATE_FLOAT64`): IEEE-754 `float64` values with explicit `tolerance: { absTol, relTol }`. `classification` is strictly `null`.
- **Deterministic ID**: `TGP1-D-<16-hex>` (discrete) or `TGP1-C-<16-hex>` (continuous), derived via SHA-256 over canonicalized JSON payload (`TGP-INV-10`).

## 2. Extended TPE Passport (`TpeTrianglePassport`, `tpeVersion: "1.1.0"`)

`TpeTrianglePassport` wraps `TgpPassport` while preserving full reconstruction provenance, user leg orientation (`A_LT_B | A_EQ_B | A_GT_B`), arbitrary 2D world coordinates, and canonical `CANONICAL_OPPOSITE_SIDE_V1` metrics:

| Section | Contents |
|---|---|
| `tpeVersion` / `tgpVersion` | `"1.1.0"` / `"1.0.0"` |
| `identification` | `tgpId`, SHA-256 `deterministicDigest`, `domain`, `mode` (`EXACT` \| `APPROXIMATE`), `modelVersion` |
| `inputProvenance` | Untouched `rawInput`, `knownParameters[]`, `reconstructedParameters[]`, `units.angleUnit`, `origin` |
| `reconstruction` | Full `TriangleSolution` (`A, B, C, alphaDeg, alphaRad, betaDeg, betaRad, gammaDeg, r, S, P, p`, `exactValues`, `worldVertices`) |
| `canonicalGeometry` | `CanonicalGeometryModel` (`CANONICAL_OPPOSITE_SIDE_V1`, `incircle` with `Ta, Tb, Tc` & `tangencyResiduals`, `incenterPartition`, `legacyOabMapping`) |
| `classification` | `{ status: 'APPLICABLE' | 'NOT_APPLICABLE', reason, classification }` |
| `verification` | `isValid`, `mode`, `checksPassed`, `totalChecks`, `errors`, `warnings` |
| `reproducibility` | `algorithmId`, `mathModelVersion`, `deterministicDigest` |
| `tgpPassport` | Embedded verified `TgpPassport` (`TGP 1.0`) |
