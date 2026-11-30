# Implementation Status

**Project:** Pythagoras Triples Inradius Classification Laboratory  
**Milestone:** `M1–M4` Frozen Baseline + `M5` (**`ACCEPTED & FROZEN BASELINE`** — see [`docs/architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md`](../architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md))

## Truthful Milestone Status Table

| Milestone / Component | Status | Verified Artifacts |
| :--- | :--- | :--- |
| **Phase 1 — Workspace & Shell** | Completed | `src/App.tsx`, `src/components/`, `src/i18n/` |
| **Phase 1.1 / 1.2 — Refinement & Audit** | Completed | `PHASE_1_1_REFINEMENT_REPORT.md`, `PHASE_1_2_AUDIT_REPORT.md` |
| **M1 — Exact Computation Core** | Completed & Audited (Frozen) | `src/core/exact/`, `src/tests/core/exactM1.test.ts`, `M1_IMPLEMENTATION_REPORT.md`, `M1_POST_IMPLEMENTATION_AUDIT.md` |
| **M2 — Number Theory Engine** | Completed & Stabilized (Frozen) | `src/core/factorization/`, `src/tests/core/factorizationM2.test.ts`, `M2_IMPLEMENTATION_REPORT.md`, `M2_STABILIZATION_REPORT.md` |
| **M3 — Classification Engine** | Completed & Verified (Frozen) | `src/core/classification/`, `src/tests/core/classificationM3.test.ts`, `M3_IMPLEMENTATION_REPORT.md` |
| **M4-S1 — SpornFacet** | **Accepted (Frozen)** | `src/core/facets/spornFacet.ts`, `src/tests/core/spornFacetM4S1.test.ts` |
| **M4-S2 — BerggrenFacet** | **Accepted (Frozen)** | `src/core/facets/berggrenFacet.ts`, `src/tests/core/berggrenFacetM4S2.test.ts` |
| **M4-S3 — ClassProfileFacet** | **Accepted (Frozen)** | `src/core/facets/classProfileFacet.ts`, `src/tests/core/classProfileFacetM4S3.test.ts` |
| **M4 — Structural Facets (Aggregate)** | **COMPLETED (Frozen Baseline)** | `src/core/facets/index.ts`, `M4_STRUCTURAL_FACETS_FINAL.md` |
| **M5-S1 — ClassPassport & EuclidAdapter** | **Accepted (Frozen Baseline)** | `src/core/passports/types.ts`, `errors.ts`, `euclidAdapter.ts`, `classPassport.ts`, `src/tests/core/classPassportM5S1.test.ts`, `package.json` |
| **M5-S2 — ClassMatrix (`Full` & `Lazy`)** | **Accepted (Frozen Baseline)** | `src/core/passports/classMatrix.ts`, `types.ts`, `errors.ts`, `src/tests/core/classMatrixM5S2.test.ts`, `package.json` |
| **M5-S3 — RangeCatalog & Barrel Export** | **Accepted (Frozen Baseline)** | `src/core/passports/rangeCatalog.ts`, `index.ts`, `src/tests/core/rangeCatalogM5S3.test.ts`, `docs/architecture/M5_S3_RANGE_CATALOG_DESIGN.md`, `package.json` |
| **M5 — Passports & Matrices (Aggregate)** | **ACCEPTED & FROZEN BASELINE** | `src/core/passports/index.ts`, `docs/architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md` |
| **TransversalFacet (`M5-S4` / post-M5)** | Deferred | Optional post-Q4 extension (`commonLegPrimA`, `commonHypPrimC`) |
| **M6 — Independent Verifier (`CHK-01..12`)** | Not Implemented | — |
| **M7 — Geometric Projection** | Not Implemented | — |
| **M8 — Export & Analytics** | Not Implemented | — |

> **Architectural & Design Notes:**
> - `Q1 = CLOSED` — M5 inherits `asymQ = (b - a) / (a + b)` from frozen `M4-S1` without redefining it.
> - `Price tree` is **not** part of the project architecture.

## M5-S1, M5-S2 & M5-S3 Verification Scope & Acceptance Checkpoint
All checks below passed prior to the freeze checkpoint (`docs/architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md`), and independent archive review confirmed 34/34 byte-identical frozen M1–M4/M5-S1/M5-S2 production files plus clean alignment of M5-S3:
- `M5-S1` suite (`src/tests/core/classPassportM5S1.test.ts`): **PASS** (covers `CP-INV-01..08`, negative `CP-INV-07` test, `{x0, y0} = {v², 2u²}` in `EuclidAdapter`, strict ascending `x` enforcement on `COMPLETE` passports, partial M2 preservation on `INCOMPLETE`, `status`/`isComplete` vs. `certificationStatus`, and narrowed S1 file-isolation guard).
- `M5-S2` suite (`src/tests/core/classMatrixM5S2.test.ts`): **PASS** (covers `CM-INV-01..08`, Golden matrices $r = 1, 2, 3, 6, 15, 30, 35, 105, 420$, `Full === Lazy` parity across materialization orders, $O(1)$ cache identity, `GEOM` reusing cached `SPORN` without recomputation, shallow-copy sorting without mutating source `allTriples`, negative guards including `isComplete === false`, `totalTriplesCount !== expectedTotalCount`, duplicate `tripleId`/`x`, `verifyPassportMatrixAlignment`, $r = 1..50$ sweep, and narrowed S2 file-isolation guard).
- `M5-S3` suite (`src/tests/core/rangeCatalogM5S3.test.ts`): **PASS** (covers `RC-INV-01..06`, Golden intervals `1..30` -> `174 / 61`, `1..120` -> `1098 / 311` with `omegaStarDistribution` sum assertions, `105..105` -> `27 / 8`, `31..35`; `NEG-01..11` including split M2 `FactorizationOptions` validation, `NEG-05` `r = 10402..10404` factorization limit, `FAIL_FAST`, `PROBABLE_COMPLETE` `r = 100..103`, all-incomplete `2..3`, deep-freeze mutation tests, determinism, barrel export `S1+S2+S3` parity, and static isolation). *(Note: the per-`ω*` `r = 1..120` breakdown is logged diagnostically as an Experimental Verification Target, not asserted as a normative invariant.)*
- Full `npm test` (all 11 suites): **PASS**.
- TypeScript type check (`npx tsc --noEmit`): **PASS** (0 errors).
- Production build (`npm run build`): **PASS**.
- Static isolation scan on `src/core/passports/`: **`SCAN_CLEAN`** (zero `float64`/`Number()`/`Math.*`/`React`).

## Known Limitations & Non-Blocking Notes
1. Factorization of extremely large hard semiprimes ($> 30\text{--}40$ digits) without small prime factors may time out or exhaust iteration budgets, resulting in an explicit `INCOMPLETE` (`UNFACTORED_COMPOSITE`) status.
2. High-composite radii with $\tau(2r^2) > 500{,}000$ trigger combinatorial enumeration limits to prevent memory exhaustion; M4 batch functions and `M5-S2` `ClassMatrix` (`buildFullClassMatrix`, `createLazyClassMatrix`) reject incomplete M3 inputs with `INCOMPLETE_CLASSIFICATION_RESULT`, while `M5-S1` `ClassPassport` and `M5-S3` `RangeCatalog` preserve partial M2 data and emit explicit `INCOMPLETE` passports (`profile = null`, `subclassSpectrum = []`, `expectedMatrixSummary = { rowCount: null, isSortedByX: false, firstTripleId: null, lastTripleId: null }`; range-wide totals in `RangeCatalogSummary` stay `null`).
3. `computeBerggrenFacetForTriple` recovers `canonWord` via `stepParent` in $O(d)$ and `verifyBerggrenFacetInvariants` independently re-evaluates `canonWord` and `rawWord` in $O(d)$, where $d = \text{treeDepth} \le r_0 - 1$ (attaining $d = r_0 - 1$ on the $x_0 = 1$ boundary series). This is an intentional trade-off of extra work for independent path reconstruction verifiability, without artificial depth or radius limits.
4. Frozen `M3` (`classifyRadius` / `buildSubclasses`) does not accept `FactorizationOptions` and internally calls `analyzeRadiusNumberTheory` `1 + τ(r)` times with default options (`2 + τ(r)` total M2 calls per complete radius in `RangeCatalog`). Consequently, `RangeCatalog` `factorizationOptions` govern only the external M2 call (skipping M3 via an incomplete shell when external M2 is incomplete), and an internal M3 subclass failure (`subM2.counters === null`) throws `SubclassMismatchError`.
