# Milestone Report: Adaptive Coordinate System (TPE v1.1.0)

**Milestone:** Adaptive Coordinate System & Multi-Scale Canonical Visualization  
**Baseline Package Version:** `1.1.0` (`triangle-passport-engine`)  
**Status:** **IMPLEMENTED & ALGORITHM-VERIFIED** *(Visual headless browser E2E: `NOT RUN` — Chromium/Playwright absent in sandbox)*  
**Core Integrity Impact:** **ZERO** (Frozen `src/core/**`, `src/tgp/**`, `src/canonical/**`, `src/tpe/solver.ts`, and `src/tpe/canonicalAdapter.ts` untouched)

---

## 1. Milestone Scope

Implement an adaptive, scale-invariant SVG coordinate projection and grid subsystem for `TpeCanonicalBoard` and `TpeWorkspace` so that right-angled triangles spanning micro-scales ($0.00015$–$0.003$), standard integer triples ($3, 4, 5$), rational inputs (`"355/113"`), extreme aspect ratios ($1:100$), and macro-scales ($3000, 4000$) render cleanly without geometric distortion, viewport clipping, or grid label collisions, while keeping mathematical coordinates and issued `TGP 1.0` / `TPE 1.1` passports strictly independent of display transforms.

---

## 2. Files Added & Modified

| File | Role | Status |
| :--- | :--- | :--- |
| `src/geometry/adaptiveGrid.ts` | `computeAdaptiveGridScale`, `computeCanonicalBoundingBox`, `computeAutoFitTransform`, `zoomAroundPoint`, `computeStepPrecision`, `formatGridNumber`, `formatMathDisplayValue`, `computeDisplayScaleInfo` | **Added** |
| `src/components/geometry/CoordinateGrid.tsx` | Integer-indexed drift-free grid lines, adaptive `Auto`/`Manual` step support, `lineStride`/`labelStride`, unit-aware `+X`/`+Y` axis labels | **Updated** |
| `src/components/geometry/TpeCanonicalBoard.tsx` | Synchronous `AutoFit` initialization, resize/layer-aware refit, `Auto`/`Manual` grid step selector & custom input, zoom/pan/reset controls, scale-proportional vertex drag snapping, rational & `LengthUnit` HUD labels | **Updated** |
| `src/components/workspace/TpeWorkspace.tsx` | Added `LengthUnit` selector (`unit`, `mm`, `cm`, `m`), rational string input parsing (`"355/113"`), and scale-aware numeric formatting | **Updated** |
| `src/tpe/exactHelpers.ts` | Added `tryParseExactRationalString` (`"p/q"`) and integrated rational string evaluation in `tryParseFloatValue` | **Updated** |
| `src/tpe/types.ts` | Added `LengthUnit` and optional `lengthUnit?: LengthUnit` on `PartialTriangleInput` and `TpeTrianglePassport.inputProvenance.units` | **Updated** |
| `src/tpe/passport.ts` | Recorded optional `lengthUnit` inside `TpeTrianglePassport.inputProvenance.units` without modifying `TGP 1.0` geometry or auto-converting units | **Updated** |
| `src/tests/adaptiveGrid.test.ts` | Added dedicated test suite covering multi-scale AutoFit, `AdaptiveGridScale`, extreme aspect ratios, `Ko` toggle, zero-drift zoom, manual step, narrow viewport, rational `"355/113"` + `LengthUnit`, viewport resize, and passport UI-independence | **Added** |
| `package.json` | Wired `tsx src/tests/adaptiveGrid.test.ts` into `npm test` (version kept at `1.1.0`) | **Updated** |

---

## 3. Enforced Invariants

- **ACI-INV-01 (Passport & Math Non-Mutation):** UI projection state (`scale`, `originOffset`, `gridMode`, `manualGridStep`, `viewportWidth`, `viewportHeight`) never modifies `CanonicalGeometryModel`, `TriangleSolution`, or `TGP 1.0` / `TPE 1.1` SHA-256 digests (`tgpId`, `deterministicDigest`).
- **ACI-INV-02 (Isotropic 1:1 Transformation):** `AutoFit` and manual zoom apply equal X/Y pixel scaling so right angles and circles ($K_i$, $K_o$) remain distortion-free.
- **ACI-INV-03 (Readable Label Density):** Grid ticks use `{1, 2, 5} × 10^k` steps and pixel-width spacing guards (`labelStride`, `lineStride`) to prevent label overlap even on `320×320` viewports or large coordinates.

---

## 4. Test Matrix & Automated Verification Summary

Executed via `src/tests/adaptiveGrid.test.ts` (part of `npm test` / `bun run test`):
1. Small `(3, 4)` → `gridStep = 1`
2. Medium `(30, 40)` → `gridStep = 10`
3. Large `(300, 400)` → `gridStep = 100`
4. Very large `(3000, 4000)` → `gridStep = 1000`
5. Micro `(0.003, 0.004)` → `gridStep = 0.001`
6. Rational `('355/113', 4)` + `lengthUnit: 'mm'` → lossless raw string preservation, no auto-conversion
7. Extreme aspect `(1, 100)` → readable step without label collision
8. Sub-millimeter `(0.00015, 0.0002)` → clean fractional precision formatting
9. Narrow viewport `320×320` at `(3000, 4000)` → `stepPx >= 54`
10. Thales circumcircle $K_o$ toggle → bounding box expands and all extrema fit inside padded viewport
11. Zoom in / out around anchor point → zero coordinate drift (`<= 1e-11`)
12. Manual `gridStep` vs `'auto'` mode → fixed manual step preserved under zoom while `'auto'` refines
13. `AutoFit` across viewport resize (`720×520` → `480×360` → `1200×800`) → vertices remain inside padded canvas
14. Passport UI-independence → `tgpId`, `deterministicDigest`, and geometric outputs remain identical across zoom, manual grid step, and viewport resize changes

---

## 5. Known Limitations & Completion Criteria

- **Float64 & SVG Scale Bounds:** View scale is clamped to `[1e-6, 1e8]`; canvas projection uses IEEE-754 `float64` (unlike `exactValues` in `EXACT` passports which preserve arbitrary-precision `BigInt` strings).
- **Browser Visual E2E (`NOT RUN`):** Automated DOM layout screenshots and real mouse/touch drag gestures were not executed in a live Chromium browser (absent in container); verified via TypeScript compilation, `src/tests/adaptiveGrid.test.ts`, and React SSR render checks.
- **Completion Criteria Met:**
  - `tsc --noEmit` (`npm run lint`) passes with 0 errors.
  - All test suites in `npm test` pass (`exit 0`).
  - `vite build` (`npm run build`) builds cleanly.
  - All frozen `src/core/**` and `src/tgp/**` SHA-256 checksums match baseline.
