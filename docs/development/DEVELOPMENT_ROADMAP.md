# Development Roadmap

**Project:** Pythagoras Triples Inradius Classification Laboratory  
**Milestone:** `M1–M4` Frozen Baseline + `M5` (**`ACCEPTED & FROZEN BASELINE`** — see [`docs/architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md`](../architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md))

## Milestone Plan

- **Phase 1, 1.1, 1.2:** Completed — Lab shell, UI refinement, navigation, and initial architectural audit.
- **M1 (Exact Computation Core):** Completed & Audited (Frozen) — Autonomous `BigInt` arithmetic, `ExactRational` numbers, radius primitives.
- **M2 (Number Theory Engine):** Completed & Stabilized (Frozen) — Prime factorization, primality certification, divisor generation, hyperbola pairs, arithmetic counters.
- **M3 (Classification Engine):** Completed & Verified (Frozen) — Triangle class $C(r)$ and sub-class $C_k(r)$ builder, Euclidean parameter recovery.
- **M4 (Structural Facets):** Completed & Accepted (Frozen) —
  - `M4-S1 SpornFacet` (Accepted): Sporn coordinates, 4-zone integer classifier, exact rational geometry (`normP = 2 * normS`, `asymQ = (b - a)/(a + b)`).
  - `M4-S2 BerggrenFacet` (Accepted): Ternary tree transitions, `stepParent`, bidirectional `canonWord`/`rawWord` addressing, primitive-ancestor inheritance.
  - `M4-S3 ClassProfileFacet` (Accepted): Separated `allTriples`/`primitiveTriples` aggregates, zone histograms, pairwise `ExactRational` means, `CPF-INV-01..12`.
- **M5 (Passports & Matrices):** **ACCEPTED & FROZEN BASELINE** ([`M5_FINAL_ACCEPTANCE_AND_FREEZE.md`](../architecture/M5_FINAL_ACCEPTANCE_AND_FREEZE.md); `Q1 = CLOSED` — inherits `asymQ` from `M4-S1`) —
  - `M5-S1 ClassPassport + EuclidAdapter`: **Accepted** (`src/core/passports/types.ts`, `errors.ts`, `euclidAdapter.ts`, `classPassport.ts`, `src/tests/core/classPassportM5S1.test.ts`). Consumes ready M2, M3, and M4-S3 outputs without recomputing classification or profile; implements `CP-INV-01..08` (including `CP-INV-07` hardening on `isSortedByX`), `{x0, y0} = {v², 2u²}` verification, strict ascending `x` ordering check, partial M2 preservation on `INCOMPLETE`, and separation of `status`/`isComplete` vs. `certificationStatus`.
  - `M5-S2 ClassMatrix` (`Full` & `Lazy`): **Accepted** (`src/core/passports/classMatrix.ts`, `src/tests/core/classMatrixM5S2.test.ts`). Eager `CORE`/`INDEX` backbone (deterministic shallow-copy `x` sort without mutating input, `rowIdx = 0n..N-1n`) + 5 lazy cached groups (`ARITH`, `EUCLID`, `GEOM`, `SPORN`, `BERGGREN`), `CM-INV-01..08`, `Full === Lazy` parity, `verifyPassportMatrixAlignment`, Golden $r = 1..420$, and $r = 1..50$ sweep.
  - `M5-S3 RangeCatalog`: **Accepted** (`src/core/passports/rangeCatalog.ts`, `index.ts`, `src/tests/core/rangeCatalogM5S3.test.ts`, `docs/architecture/M5_S3_RANGE_CATALOG_DESIGN.md`). Sequential passport aggregation across $[r_{\text{from}}, r_{\text{to}}]$ with `'PRESERVE_AND_CONTINUE'`/`'FAIL_FAST'`, explicit `null` range totals on incomplete ranges, `RC-INV-01..06` deep-freeze checks, Golden `1..30` / `1..120`, `NEG-01..11`, and public barrel export.
  - `TransversalFacet`: **Deferred** — Optional post-Q4 extension (`commonLegPrimA`, `commonHypPrimC`), outside the accepted M5 frozen baseline.
  - *Note:* `Price tree` is not part of the project architecture.
- **M6 (Independent Verifier):** Planned — Independent automated verifier checking `CHK-01..12`.
- **M7 (Geometric Projection):** Planned — SVG projection and visual adapter translating exact integers to screen coordinates.
- **M8 (Export & Analytics):** Planned — JSON/CSV export, advanced reporting, and workspace analytics.
