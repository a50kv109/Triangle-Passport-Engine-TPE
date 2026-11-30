# M5-S3 Design Document: `RangeCatalog` & Package Barrel Export

**Project:** `pythagorean-Triples-inradius-lab` (Pythagoras Triples Inradius Classification Laboratory)  
**Sub-Phase:** `M5-S3 — RangeCatalog` & `src/core/passports/index.ts`  
**Status:** `IMPLEMENTED — PENDING INDEPENDENT AUDIT` (Normative Specification & Post-Implementation Consistency Alignment)  
**Date:** `2026-11-29`  
**Target Baseline:** `M1–M4` (Frozen), `M5-S1` (Audited), `M5-S2` (Audited)

---

## 1. Repository Audit & Actual API Dependencies

This design is derived directly from inspecting the current source files in `src/core/`, `src/tests/core/`, `docs/architecture/`, and `M5_IMPLEMENTATION_BLUEPRINT.md`.

### 1.1 Verified Existing Modules & Real Signatures

| Layer | Module / File | Actual Exported Signatures & Types Used by `M5-S3` | Baseline Status |
| :--- | :--- | :--- | :---: |
| **M1** | `src/core/exact/index.ts` | `ExactRational`, `RATIONAL_ZERO`, `RATIONAL_ONE`, `createRational`, `rationalFromBigInt`, `addRational`, `ltRational`, `eqRational`, `assertPositiveRadius`, `ExactArithmeticError`, `InvalidBigIntInputError`, `InvalidRadiusError` | `FROZEN` |
| **M2** | `src/core/factorization/index.ts` | `analyzeRadiusNumberTheory(r: bigint, options?: FactorizationOptions): RadiusNumberTheoryResult`; `FactorizationOptions`, `FactorizationCertificationStatus` (`'PROVEN_COMPLETE' \| 'PROBABLE_COMPLETE' \| 'INCOMPLETE'`), `NumberTheoryDiagnostic`, `InvalidFactorizationInputError`, `CombinatorialLimitError`, `IncompleteFactorizationError` | `FROZEN` |
| **M3** | `src/core/classification/index.ts` | `classifyRadius(r: bigint): RadiusClassificationResult`; `RadiusClassificationResult`, `ClassificationError`, `SubclassMismatchError` | `FROZEN` |
| **M4-S1** | `src/core/facets/spornFacet.ts` | `computeSpornFacetsForClass(classification: RadiusClassificationResult): readonly SpornFacetResult[]`; `SpornZone`, `SpornFacetResult` | `FROZEN` |
| **M4-S2** | `src/core/facets/berggrenFacet.ts` | `computeBerggrenFacetsForClass(classification: RadiusClassificationResult): readonly BerggrenFacetResult[]`; `BerggrenFacetResult` | `FROZEN` |
| **M4-S3** | `src/core/facets/classProfileFacet.ts` | `buildClassProfileFacet(classification, spornFacets, berggrenFacets): ClassProfileFacetResult`; `ClassProfileFacetResult`, `ZoneHistogram`, `ClassPopulationMetrics`, `PrimitivePopulationMetrics`, `ClassProfileFacetError` | `FROZEN` |
| **M5-S1** | `src/core/passports/classPassport.ts`, `euclidAdapter.ts`, `types.ts`, `errors.ts` | `buildClassPassport(input: BuildClassPassportInput): ClassPassportResult`, `verifyClassPassportInvariants(passport: ClassPassportResult): void`, `PassportSpecVersion` (`'0.1'`), `ClassPassportResult`, `ClassPassportError`, `InvalidRadiusError`, `PassportMismatchError`, `MissingProfileError`, `PassportInvariantError` | `AUDITED` |
| **M5-S2** | `src/core/passports/classMatrix.ts`, `types.ts`, `errors.ts` | `createLazyClassMatrix`, `buildFullClassMatrix`, `verifyPassportMatrixAlignment`, `FullClassMatrixResult`, `LazyClassMatrix`, `ClassMatrixError`, `IncompleteClassificationError`, `MatrixInvariantError` | `AUDITED` |

### 1.2 Critical Audit Findings Affecting `M5-S3` Design

1. **M3 `classifyRadius(r)` does not accept `FactorizationOptions` & invokes M2 internally:**
   - Inspection of `src/core/classification/classifyRadius.ts` and `src/core/classification/buildSubclasses.ts` confirms `classifyRadius(r: bigint)` delegates to `buildSubclasses(r)`, which calls `analyzeRadiusNumberTheory(r)` with default options (`{}`) at line 16 and then calls `analyzeRadiusNumberTheory(r / k)` with default options (`{}`) at line 57 for every divisor subclass `k | r` (including `k = 1n`, where `r / k === r`).
   - **Consequence:** Including the external `RangeCatalog` call to `analyzeRadiusNumberTheory(r, factorizationOptions)`, a complete radius undergoes **`2 + τ(r)`** M2 invocations (`1` external + `1` M3 top-level + `τ(r)` subclass-loop calls including `k = 1`). Moreover, restrictive `factorizationOptions` applied to the external M2 call would be bypassed if `classifyRadius(r)` were invoked unconditionally.
   - **Design Mitigation:** `RangeCatalog` invokes M2 first with `factorizationOptions`. Only when the external M2 result is complete (`certificationStatus !== 'INCOMPLETE' && isFactorizationComplete && isDivisorEnumerationComplete && counters !== null && divisorsOfR !== null && hyperbolaPairs !== null`) does `RangeCatalog` invoke `classifyRadius(r)` and M4-S1/S2/S3. When external M2 is incomplete, `RangeCatalog` constructs an incomplete M3 shell (`{ r, totalTriplesCount: 0n, expectedTotalCount: 0n, isComplete: false, subclasses: [], allTriples: [], warnings: numberTheory.warnings }`) directly for `buildClassPassport`, without invoking `classifyRadius(r)`. M5-S3 preserves frozen M3 unchanged and does not eliminate M3's internal M2 repetitions.

2. **Existing M5-S1/S2 test files contain a directory-wide regex guard on `rangeCatalog`:**
   - `src/tests/core/classPassportM5S1.test.ts` (line 62) and `src/tests/core/classMatrixM5S2.test.ts` (line 54) scan all `*.ts` files in `src/core/passports/` and assert `!/rangeCatalog/i.test(codeOnly)`.
   - **Design Mitigation:** Adding `rangeCatalog.ts` and `index.ts` during the implementation phase requires narrowing those two test-file directory filters so they assert isolation of S1/S2 files (`classPassport.ts`, `euclidAdapter.ts`, `classMatrix.ts`, `types.ts`, `errors.ts`) from `rangeCatalog`, while allowing `rangeCatalog.ts` and `index.ts` to coexist. Zero production logic of `M5-S1` or `M5-S2` is modified.

3. **Approved Decision `D1` — Localized M5-S3 Types/Errors & Barrel Safety:**
   - `src/core/passports/errors.ts` already exports `InvalidRadiusError` (`ClassPassportError`) and `IncompleteClassificationError` (`ClassMatrixError`, `"Cannot build ClassMatrix for r=..."`).
   - **Approved Decision `D1`:** All `M5-S3`-specific types and error classes are defined locally in `src/core/passports/rangeCatalog.ts` and exposed publicly via `src/core/passports/index.ts`. Shared `src/core/passports/types.ts` and `src/core/passports/errors.ts` are **not** modified or extended solely for `M5-S3`, preserving byte-identity of audited `M5-S1` and `M5-S2` files and guaranteeing zero symbol collisions in `export *` barrel re-exports.

4. **Strict Zero-`Number` / Zero-`float64` Isolation:**
   - All `src/core/passports/*.ts` files must pass static scans forbidding `Math.*`, `Number()`, `parseFloat`, `parseInt`, `Float64`, and `React`. All length checks in invariants (e.g., `RC-INV-01`, `RC-INV-03`) must use `BigInt(array.length) === expectedCount` rather than `Number(...)`.

---

## 2. Architectural Diagram

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                   FROZEN COMPUTATIONAL CORE (M1 – M4)                       │
│                                                                             │
│  M1 Exact ──▶ M2 Factorization ──▶ M3 Classification ──▶ M4 Facets (S1,S2,S3)│
│  (BigInt,     analyzeRadius-       classifyRadius(r)    Sporn, Berggren,    │
│   ExactRat)   NumberTheory(r,opts)  └─ buildSubclasses  ClassProfileFacet   │
│                                        (calls M2(r) &                       │
│                                         M2(r/k) w/ defaults)                │
└────────────────────────┬───────────────────────┬───────────────┬────────────┘
                         │                       │               │
                         ▼                       ▼               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│               M5-S1 ClassPassport & EuclidAdapter (AUDITED)                 │
│  buildClassPassport({ numberTheory, classification, profile })              │
│  verifyClassPassportInvariants(passport)   [CP-INV-01..08]                  │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 M5-S3 RangeCatalog (PROPOSED NEW LAYER)                     │
│  src/core/passports/rangeCatalog.ts                                         │
│                                                                             │
│  buildRangeCatalog(input: BuildRangeCatalogInput): RangeCatalogResult       │
│  verifyRangeCatalogInvariants(catalog: RangeCatalogResult): void            │
│                                                                             │
│  • Validates [rFrom, rTo] & policy; delegates options validation to M2      │
│  • Iterates r = rFrom..rTo sequentially in ascending bigint order           │
│  • Calls M2 -> (if complete: M3 -> M4-S1/S2/S3) -> M5-S1 buildClassPassport │
│  • Preserves COMPLETE & INCOMPLETE distinction; range totals null if partial│
│  • Deep-freezes & checks RC-INV-01..06; NO eager M5-S2 ClassMatrix          │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│             src/core/passports/index.ts (PUBLIC BARREL EXPORT)              │
│  Re-exports types, errors, euclidAdapter, classPassport, classMatrix,       │
│  rangeCatalog cleanly with zero circular dependencies.                      │
└─────────────────────────────────────────────────────────────────────────────┘
         ▲
         │ optional on-demand alignment / matrix access by caller
┌────────┴────────────────────────────────────────────────────────────────────┐
│               M5-S2 ClassMatrix (AUDITED — NOT EAGERLY CALLED)              │
│  createLazyClassMatrix / buildFullClassMatrix / verifyPassportMatrixAlignment│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Public API & Proposed TypeScript Interfaces

### 3.1 API Shape Evaluation: Object Input vs Positional Arguments

Earlier draft notes sketched `buildRangeCatalog(rFrom, rTo, options?)`, whereas the approved contract specifies `buildRangeCatalog(input: BuildRangeCatalogInput): RangeCatalogResult`:
1. Prevents silent transposition bugs between two adjacent `bigint` parameters (`rFrom`, `rTo`).
2. Aligns with `M5-S1`'s structured input pattern (`buildClassPassport(input: BuildClassPassportInput)`).
3. Allows future non-breaking optional fields without changing positional arity.
4. Supports strict runtime validation (`input === null || typeof input !== 'object'`).

### 3.2 Exact Proposed TypeScript Interfaces (Localized in `rangeCatalog.ts` per `D1`)

```ts
import type { ExactRational } from '../exact/index.ts';
import type {
  FactorizationCertificationStatus,
  FactorizationOptions,
} from '../factorization/index.ts';
import type { ZoneHistogram } from '../facets/index.ts';
import type { ClassPassportResult, PassportSpecVersion } from './types.ts';

/**
 * Policy controlling how RangeCatalog handles mathematically INCOMPLETE passports.
 */
export type RangeIncompletePolicy =
  | 'PRESERVE_AND_CONTINUE'
  | 'FAIL_FAST';

/**
 * Input contract for buildRangeCatalog.
 */
export interface BuildRangeCatalogInput {
  /** Inclusive lower radius bound (bigint >= 1n). */
  readonly rFrom: bigint;
  /** Inclusive upper radius bound (bigint >= rFrom). */
  readonly rTo: bigint;
  /**
   * Optional M2 factorization & divisor enumeration limits applied to the external
   * M2 call (does not propagate into frozen M3's internal M2 calls; see §5.2).
   */
  readonly factorizationOptions?: FactorizationOptions;
  /**
   * Explicit handling of mathematically INCOMPLETE classes.
   * Defaults to 'PRESERVE_AND_CONTINUE' (never masks or skips incomplete radii).
   */
  readonly incompletePolicy?: RangeIncompletePolicy;
}

/**
 * Discriminates completeness and certification status of a processed catalog entry.
 */
export type RangeEntryCompletenessReason =
  | 'COMPLETE_PROVEN'
  | 'COMPLETE_PROBABLE'
  | 'INCOMPLETE_FACTORIZATION'
  | 'INCOMPLETE_DIVISOR_ENUMERATION'
  | 'INCOMPLETE_CLASSIFICATION';

export interface RangeCatalogDiagnostic {
  readonly r: bigint;
  readonly classId: string;
  readonly source: 'M2' | 'M3' | 'M5-S1';
  readonly message: string;
}

/**
 * Immutable per-radius catalog entry wrapping an audited M5-S1 ClassPassportResult.
 */
export interface RangeCatalogEntry {
  readonly index: bigint;
  readonly r: bigint;
  readonly classId: string;
  readonly passport: ClassPassportResult;
  readonly isComplete: boolean;
  readonly certificationStatus: FactorizationCertificationStatus;
  readonly completenessReason: RangeEntryCompletenessReason;
}

/**
 * Exact group aggregates computed strictly across COMPLETE classes for a given omega*(r).
 */
export interface RangeOmegaStarGroupSummary {
  readonly omegaStar: bigint;
  readonly classCount: bigint;
  readonly totalTriplesCount: bigint;
  readonly primitiveTriplesCount: bigint;
  readonly sub5rCompressionCount: bigint;
  readonly minCMinRatio: {
    readonly r: bigint;
    readonly ratio: ExactRational;
  } | null;
  readonly zoneHistogramAll: ZoneHistogram;
  readonly zoneHistogramPrim: ZoneHistogram;
}

/**
 * Exact sub-aggregates over the subset of COMPLETE passports in the processed range.
 * Derived solely from COMPLETE entries (never extrapolated over INCOMPLETE entries).
 */
export interface RangeCompleteSubsetMetrics {
  readonly classCount: bigint;
  readonly totalTriplesCount: bigint;
  readonly totalPrimitiveTriplesCount: bigint;
  readonly sub5rCompressionClassesCount: bigint;
  readonly minCMinRatio: {
    readonly r: bigint;
    readonly ratio: ExactRational;
  } | null;
  readonly omegaStarDistribution: readonly RangeOmegaStarGroupSummary[];
}

/**
 * Range-level summary distinguishing strictly between:
 *  - fully known counts across [rFrom, rTo],
 *  - exact partial metrics over COMPLETE entries only, and
 *  - range-wide totals that MUST be null whenever any radius is INCOMPLETE.
 * (Note: `terminatedEarly` is omitted because FAIL_FAST throws instead of returning.)
 */
export interface RangeCatalogSummary {
  readonly rFrom: bigint;
  readonly rTo: bigint;
  readonly requestedCount: bigint;
  readonly processedCount: bigint;
  readonly completeCount: bigint;
  readonly incompleteCount: bigint;
  readonly provenCompleteCount: bigint;
  readonly probableCompleteCount: bigint;
  readonly isRangeComplete: boolean;
  readonly incompleteRadii: readonly bigint[];

  /**
   * Exact range-wide total triples N(r) across [rFrom, rTo].
   * Strictly null when isRangeComplete === false (never invented from partial data).
   */
  readonly rangeTotalTriplesCount: bigint | null;

  /**
   * Exact range-wide total primitive triples T(r) across [rFrom, rTo].
   * Strictly null when isRangeComplete === false.
   */
  readonly rangeTotalPrimitiveTriplesCount: bigint | null;

  /**
   * Exact metrics summed strictly across the completeCount >= 1n COMPLETE classes;
   * null when completeCount === 0n.
   */
  readonly completeSubsetMetrics: RangeCompleteSubsetMetrics | null;

  /**
   * Deduplicated diagnostic messages aggregated from processed entries.
   */
  readonly diagnostics: readonly RangeCatalogDiagnostic[];
  readonly diagnosticCount: bigint;
}

/**
 * Top-level immutable RangeCatalog output.
 */
export interface RangeCatalogResult {
  readonly specVersion: PassportSpecVersion;
  readonly incompletePolicy: RangeIncompletePolicy;
  readonly summary: RangeCatalogSummary;
  readonly entries: readonly RangeCatalogEntry[];
}
```

### 3.3 Dedicated `RangeCatalog` Error Types (`D1`: Defined Locally in `rangeCatalog.ts`)

Consistent with **Issue 3** (delegating M2 option errors and M3/M4/M5-S1 contract exceptions directly to their native error classes rather than inventing wrapper error codes), `RangeCatalogErrorCode` contains strictly the three native `RangeCatalog` error conditions:

```ts
export type RangeCatalogErrorCode =
  | 'INVALID_RANGE'
  | 'INCOMPLETE_RANGE_CLASS'
  | 'INVARIANT_VIOLATION';

export class RangeCatalogError extends Error {
  readonly code: RangeCatalogErrorCode;
  constructor(code: RangeCatalogErrorCode, message: string) {
    super(message);
    this.name = 'RangeCatalogError';
    this.code = code;
  }
}

export class InvalidRangeError extends RangeCatalogError {
  constructor(rFrom: unknown, rTo: unknown, reason: string) {
    super('INVALID_RANGE', `Invalid range [${String(rFrom)}, ${String(rTo)}]: ${reason}`);
    this.name = 'InvalidRangeError';
  }
}

export class IncompleteRangeClassError extends RangeCatalogError {
  readonly r: bigint;
  readonly classId: string;
  readonly completenessReason: RangeEntryCompletenessReason;
  constructor(
    r: bigint,
    classId: string,
    completenessReason: RangeEntryCompletenessReason,
    detail: string
  ) {
    super(
      'INCOMPLETE_RANGE_CLASS',
      `Incomplete class for r=${r.toString()} (${classId}) [${completenessReason}]: ${detail}`
    );
    this.name = 'IncompleteRangeClassError';
    this.r = r;
    this.classId = classId;
    this.completenessReason = completenessReason;
  }
}

export class RangeInvariantError extends RangeCatalogError {
  constructor(invariantId: string, message: string) {
    super('INVARIANT_VIOLATION', `${invariantId} violated: ${message}`);
    this.name = 'RangeInvariantError';
  }
}
```

*(Removed unused `'INVALID_FACTORIZATION_OPTIONS'` and `'PROCESSING_FAILURE'` codes: invalid options throw native M2 errors directly, and internal contract failures propagate native M2/M3/M4/M5-S1 errors without re-wrapping.)*

---

## 4. Aggregation Architecture & Processing Pipeline

### 4.1 Per-Radius Processing Pipeline

```text
Input: { rFrom, rTo, factorizationOptions, incompletePolicy = 'PRESERVE_AND_CONTINUE' }
  │
  ├─[Step 1] Validate input object, typeof rFrom/rTo === 'bigint', rFrom >= 1n, rTo >= rFrom,
  │          and valid incompletePolicy ('PRESERVE_AND_CONTINUE' | 'FAIL_FAST').
  │          (Invalid range/policy -> throw InvalidRangeError immediately before loop.)
  │          Note: factorizationOptions validation is delegated to M2 (see §5.3).
  │
  └─[Loop] For r = rFrom; r <= rTo; r += 1n:
       │
       ├─[Step 2] M2 External: numberTheory = analyzeRadiusNumberTheory(r, factorizationOptions)
       │          Check m2Complete:
       │            numberTheory.certificationStatus !== 'INCOMPLETE'
       │            && numberTheory.isFactorizationComplete
       │            && numberTheory.isDivisorEnumerationComplete
       │            && numberTheory.counters !== null
       │            && numberTheory.divisorsOfR !== null
       │            && numberTheory.hyperbolaPairs !== null
       │
       ├─[Step 3] M3 Classification:
       │   ├─ if !m2Complete:
       │   │     construct incomplete M3 shell { r, totalTriplesCount: 0n, expectedTotalCount: 0n,
       │   │       isComplete: false, subclasses: [], allTriples: [], warnings: numberTheory.warnings }
       │   │     without calling classifyRadius(r) (avoids bypassing factorizationOptions).
       │   └─ if m2Complete:
       │         classification = classifyRadius(r)
       │         // Calls buildSubclasses(r), which internally runs analyzeRadiusNumberTheory(r)
       │         // and analyzeRadiusNumberTheory(r/k) for each k|r with default options.
       │
       ├─[Step 4] M4 Facets: If m2Complete && classification.isComplete:
       │   ├─ spornFacets    = computeSpornFacetsForClass(classification)
       │   ├─ berggrenFacets = computeBerggrenFacetsForClass(classification)
       │   └─ profile        = buildClassProfileFacet(classification, spornFacets, berggrenFacets)
       │   Else:
       │   └─ profile = null
       │
       ├─[Step 5] M5-S1 Passport: passport = buildClassPassport({ numberTheory, classification, profile })
       │   (Zero re-implementation of passport completeness or CP-INV-01..08.)
       │   (Transient classification/spornFacets/berggrenFacets go out of scope after this step.)
       │
       ├─[Step 6] Completeness Classification & Policy Gate:
       │   ├─ If passport.status === 'INCOMPLETE':
       │   │     Determine completenessReason:
       │   │       !numberTheory.isFactorizationComplete || numberTheory.certificationStatus === 'INCOMPLETE'
       │   │         ? 'INCOMPLETE_FACTORIZATION'
       │   │         : !numberTheory.isDivisorEnumerationComplete
       │   │           ? 'INCOMPLETE_DIVISOR_ENUMERATION'
       │   │           : 'INCOMPLETE_CLASSIFICATION'
       │   │     If incompletePolicy === 'FAIL_FAST':
       │   │       throw IncompleteRangeClassError(r, passport.classId, completenessReason, ...)
       │   │     Else ('PRESERVE_AND_CONTINUE'):
       │   │       emit frozen RangeCatalogEntry with isComplete = false
       │   └─ If passport.status === 'COMPLETE':
       │         completenessReason = passport.certificationStatus === 'PROBABLE_COMPLETE'
       │           ? 'COMPLETE_PROBABLE' : 'COMPLETE_PROVEN'
       │         emit frozen RangeCatalogEntry with isComplete = true
       │
       └─[Step 7] Update deterministic summary accumulators (completeCount, incompleteCount,
                  provenCompleteCount, probableCompleteCount, incompleteRadii,
                  completeSubsetMetrics accumulators if passport.isComplete, diagnostics).
  │
  ├─[Step 8] Finalize immutable RangeCatalogResult (freeze all newly constructed objects/arrays
  │          recursively alongside already-frozen M5-S1 passports).
  │
  └─[Step 9] Run verifyRangeCatalogInvariants(result) (including deep recursive freeze check)
             before returning.
```

### 4.2 State Transition Table

| Stage | Condition | State Transition | Outcome / Control Flow |
| :--- | :--- | :--- | :--- |
| **Input Check** | Null/non-object input, non-`bigint`, `rFrom < 1n`, `rFrom > rTo`, or unknown `incompletePolicy` | `INIT -> FATAL_INPUT_ERROR` | Throws `InvalidRangeError` synchronously before any M2 call. |
| **M2 Per-Call Options** | Invalid `trialDivisionLimit`, `maxPollardIterations`, or `maxDurationMs` | `M2 -> FATAL_OPTION_ERROR` | M2 `factorizeBigInt` throws `InvalidFactorizationInputError` on `rFrom`. |
| **M2 Divisor Limit Option** | Invalid `maxDivisorEnumerationCount` (`<= 0n` or non-bigint) when factorization completes | `M2 -> FATAL_OPTION_ERROR` | M2 `generateDivisorsFromFactorization` throws `InvalidBigIntInputError` on `rFrom`. |
| **M2 Primality Option** | Invalid `deterministicMillerRabinMax`, `trialDivisionProofMaxN`, or `probablePrimeRounds` | `M2 -> FATAL_OPTION_ERROR` (conditional on `certifyPrimality()` entry) | Throws `InvalidBigIntInputError` on the first radius whose post-trial-division non-square remainder reaches `certifyPrimality()` (see §5.3). |
| **External M2 Incomplete (Fact.)** | `!isFactorizationComplete` or `certificationStatus === 'INCOMPLETE'` | `M2 -> SHELL_M3 -> INCOMPLETE_PASSPORT` | M3 skipped; `completenessReason = 'INCOMPLETE_FACTORIZATION'`. |
| **External M2 Incomplete (Div.)** | `isFactorizationComplete && !isDivisorEnumerationComplete` | `M2 -> SHELL_M3 -> INCOMPLETE_PASSPORT` | M3 skipped; `completenessReason = 'INCOMPLETE_DIVISOR_ENUMERATION'`. |
| **M3 Top-Level Incomplete** | External M2 complete, but `classifyRadius(r)` returns `classification.isComplete === false` | `M3 -> INCOMPLETE_PASSPORT` | `profile = null`; `buildClassPassport` yields `INCOMPLETE`; `completenessReason = 'INCOMPLETE_CLASSIFICATION'`. |
| **M3 Subclass Failure** | Subclass `r/k` M2 fails to produce counters inside `buildSubclasses(r)` | `M3 -> FATAL_CONTRACT_ERROR` | `buildSubclasses` throws `SubclassMismatchError`; propagates immediately (never masked as `INCOMPLETE`). |
| **Full Pipeline Complete** | `m2Complete && classification.isComplete` with `PROVEN_COMPLETE` | `M4 -> M5-S1 -> COMPLETE_ENTRY` | `completenessReason = 'COMPLETE_PROVEN'`, `provenCompleteCount += 1n`. |
| **Full Pipeline Complete (Prob.)** | `m2Complete && classification.isComplete` with `PROBABLE_COMPLETE` | `M4 -> M5-S1 -> COMPLETE_ENTRY` | `completenessReason = 'COMPLETE_PROBABLE'`, `probableCompleteCount += 1n`. |
| **Policy Gate (`FAIL_FAST`)** | `passport.status === 'INCOMPLETE'` and `incompletePolicy === 'FAIL_FAST'` | `GATE -> ABORT_INCOMPLETE` | Throws `IncompleteRangeClassError`; no partial `RangeCatalogResult` returned. |
| **Policy Gate (`PRESERVE`)** | `passport.status === 'INCOMPLETE'` and `incompletePolicy === 'PRESERVE_AND_CONTINUE'` | `GATE -> RECORD_INCOMPLETE` | Entry kept in `entries`; `r` pushed to `incompleteRadii`; `isRangeComplete = false`; range totals stay `null`. |
| **Internal Invariant Bug** | Unexpected exception in M3/M4/M5-S1 (`MissingProfileError`, `PassportMismatchError`, etc.) | `ANY -> FATAL_INTERNAL_ERROR` | Native exception propagates immediately; never converted into `INCOMPLETE`. |

### 4.3 Actual M2 Invocation Graph & Frozen M3 Limitations (Issue 1)

1. `RangeCatalog` calls `analyzeRadiusNumberTheory(r, factorizationOptions)`. *(External call with user options.)*
2. If external M2 is complete, `RangeCatalog` calls `classifyRadius(r)`.
3. `classifyRadius(r)` (`src/core/classification/classifyRadius.ts` line 13) calls `buildSubclasses(r)`.
4. `buildSubclasses(r)` (`src/core/classification/buildSubclasses.ts` line 16) calls `analyzeRadiusNumberTheory(r)` with **default options `{}`**.
5. For every divisor $k \mid r$ present in `subclassMap`, `buildSubclasses(r)` (`src/core/classification/buildSubclasses.ts` line 57) calls `analyzeRadiusNumberTheory(r / k)` with **default options `{}`** — including $k = 1$, where $r / k = r$.

**Key Distinctions & Implications:**
- **Original radius vs. primitive subclass radii:** The original radius $r$ is evaluated once externally (with `factorizationOptions`) and up to twice internally inside `buildSubclasses(r)` (top-level line 16, plus $k = 1$ at line 57). Every proper divisor $k > 1$ triggers an additional M2 call on primitive subclass radius $r / k$. Total M2 calls per complete radius equal **`2 + τ(r)`** (including $r = 1$, where $\tau(1) = 1$ with $k = 1$ gives $1 + 1 + 1 = 3 = 2 + \tau(1)$ total calls).
- **Architectural cause:** Frozen M3 (`classifyRadius` / `buildSubclasses`) is a self-contained engine that manages its own M2 lookups and cannot accept external M2 results or options without breaking the frozen `M1–M4` baseline.
- **Computational implication:** For highly composite $r$ with large $\tau(r)$, M3 multiplies M2 work by $\approx \tau(r)$. **`M5-S3` intentionally does not eliminate or duplicate this M3 behavior.**

---

## 5. `INCOMPLETE` Policy, `FactorizationOptions` Semantics & Validation

### 5.1 Policy Options Analysis (`PRESERVE_AND_CONTINUE` vs `FAIL_FAST`)

1. **`'PRESERVE_AND_CONTINUE'` (Default):**
   - Preserves mathematically incomplete passports returned by `buildClassPassport` (`profile = null`, `subclassSpectrum = []`, `expectedMatrixSummary = { rowCount: null, isSortedByX: false, firstTripleId: null, lastTripleId: null }`, available partial M2 data retained in `numberTheory`).
   - Records the `RangeCatalogEntry`, appends `r` to `incompleteRadii`, sets `isRangeComplete = false`, keeps `rangeTotalTriplesCount = null` and `rangeTotalPrimitiveTriplesCount = null`, and continues up to `rTo`.
2. **`'FAIL_FAST'`:**
   - Throws `IncompleteRangeClassError` on the first `passport.status === 'INCOMPLETE'` radius and never returns a partial `RangeCatalogResult`. Because no partial result is ever returned, `terminatedEarly` is unreachable and **removed** from `RangeCatalogSummary` (Issue 4).
3. **Why no third exception-swallowing policy is included:**
   - Silently skipping failed/incomplete radii violates `RC-INV-01` and `RC-INV-03`.
   - Unexpected internal exceptions (such as `SubclassMismatchError`, `MissingProfileError`, `PassportMismatchError`, or `PassportInvariantError`) indicate contract defects rather than mathematical incompleteness and **must propagate immediately** rather than being disguised as `INCOMPLETE` entries.

### 5.2 `FactorizationOptions` Semantics & M3 Default Options (Issue 2)

`FactorizationOptions` passed to `buildRangeCatalog` govern **only the external `analyzeRadiusNumberTheory(r, factorizationOptions)` call**. Frozen M3 (`classifyRadius`) does **not** accept `FactorizationOptions`, so its `1 + τ(r)` internal M2 calls always execute with M2 defaults (`trialDivisionLimit: 100_000n`, `maxPollardIterations: 300_000n`, `maxDurationMs: 2_500n`, `maxDivisorEnumerationCount: 500_000n`).

Verified behavior across all four scenarios (grounded in `analyzeRadius.ts`, `primeFactorization.ts`, `buildSubclasses.ts`, and `classPassport.ts`):

| Scenario | Actual Execution Path in Frozen Code | Passport Produced? | Classification of Result | Determinism / Budget Dependency |
| :--- | :--- | :---: | :--- | :--- |
| **A. External M2 is `INCOMPLETE`** | External `analyzeRadiusNumberTheory` hits iteration/time/divisor limit and returns `{ certificationStatus: 'INCOMPLETE' }` or `{ isDivisorEnumerationComplete: false }`. `RangeCatalog` skips `classifyRadius(r)`, passes an incomplete M3 shell to `buildClassPassport`, and receives an `INCOMPLETE` passport. | **Yes** (`status: 'INCOMPLETE'`) | **Mathematically INCOMPLETE** (`INCOMPLETE_FACTORIZATION` or `INCOMPLETE_DIVISOR_ENUMERATION`) | Deterministic for iteration/divisor limits; wall-clock dependent only if triggered by `maxDurationMs`. |
| **B. External M2 is `PROVEN_COMPLETE` or `PROBABLE_COMPLETE`** | External M2 succeeds. `RangeCatalog` invokes frozen `classifyRadius(r)`, whose internal M2 calls run with default options and complete. M4-S1/S2/S3 and `buildClassPassport` complete. | **Yes** (`status: 'COMPLETE'`) | **Complete** (`COMPLETE_PROVEN` or `COMPLETE_PROBABLE` via external M2 certification) | Deterministic. |
| **C. External M2 completes with custom `maxDurationMs > 2500n`, while M3 internal M2 reaches default `2500n` ms** | Neither `analyzeRadiusNumberTheory` nor `buildSubclasses` throws `IncompleteFactorizationError` on timeouts:<br/>• If **top-level** M3 `analyzeRadiusNumberTheory(r)` (`buildSubclasses.ts` line 16) times out, `m2Result.isFactorizationComplete === false`, so `buildSubclasses` returns `{ isComplete: false, ... }` **without throwing**; `buildClassPassport` produces an `INCOMPLETE` passport (`INCOMPLETE_CLASSIFICATION`).<br/>• If a **subclass** `analyzeRadiusNumberTheory(r/k)` (`buildSubclasses.ts` line 57) times out, `subM2.counters === null`, so `expectedCount = 0n !== actualCount` and `buildSubclasses` **throws `SubclassMismatchError`**. | **Case-dependent:**<br/>Top-level M3 timeout $\implies$ **Yes (`INCOMPLETE`)**<br/>Subclass M2 timeout $\implies$ **No (throws)** | Top-level M3 timeout $\implies$ **Mathematically INCOMPLETE**<br/>Subclass M2 timeout $\implies$ **Fatal contract failure (`SubclassMismatchError`)** | **Time-budget-dependent** on default `2500n` ms inside frozen M3. |
| **D. M3 internal M2 call for primitive subclass `r/k` fails to produce counters** | Inside `buildSubclasses.ts` lines 57–64, `subM2.counters` is `null`, setting `expectedCount = 0n` against `actualCount >= 1n`. `buildSubclasses` unconditionally **throws `SubclassMismatchError`**. | **No** | **Fatal contract failure** (`SubclassMismatchError`; propagates immediately, never masked as `INCOMPLETE`). | Deterministic contract failure whenever `subM2.counters === null`. |

**Explicit Limitation:** `FactorizationOptions` cannot control internal M3 factorization or override M3's default time/iteration/divisor limits without modifying frozen M3.

### 5.3 `FactorizationOptions` Validation Paths (Issue 3)

Inspection of `src/core/factorization/primeFactorization.ts`, `primality.ts`, `divisors.ts`, and `analyzeRadius.ts` establishes that M2 has **no single exported options validator** and validates different fields at two distinct execution stages:

1. **Per-Call Validation (triggered on every `analyzeRadiusNumberTheory(r, options)` call, including `r = 1n`):**
   - `trialDivisionLimit` (`bigint >= 1n`), `maxPollardIterations` (`bigint >= 0n`), `maxDurationMs` (`bigint >= 0n`) $\implies$ checked at entry to `factorizeBigInt()` (`primeFactorization.ts` lines 198–218); throws **`InvalidFactorizationInputError`**.
   - `maxDivisorEnumerationCount` (`bigint > 0n`) $\implies$ checked inside `generateDivisorsFromFactorization()` via `assertPositiveBigInt` (`divisors.ts` line 48); whenever factorization completes (always true on `r = 1n`), invalid values throw **`InvalidBigIntInputError`**.

2. **Primality-Stage Validation (triggered ONLY when `certifyPrimality()` is reached):**
   - `deterministicMillerRabinMax`, `trialDivisionProofMaxN`, `probablePrimeRounds` $\implies$ checked inside `certifyPrimality()` via `assertPositiveBigInt` (`primality.ts` lines 229–252); invalid values throw **`InvalidBigIntInputError`** (note: `probablePrimeRounds: 0n` hits `assertPositiveBigInt` at line 247 before the `< 1n` check at line 250).
   - **Critical Timing Fact:** `factorizeBigInt()` invokes `certifyPrimality()` only in Step 3 (`primeFactorization.ts` lines 332–343) when an odd, non-perfect-square remainder $> 1\text{n}$ survives trial division up to `trialDivisionLimit`! Consequently, on `rFrom = 1n` (or any small smooth/square radius with default `trialDivisionLimit = 100_000n`), invalid primality-stage options are **not** detected on `r = 1n`.

**Design Decision:**
- `RangeCatalog` **does not** duplicate M2's internal validation logic or invent a unified error wrapper class. It delegates `factorizationOptions` validation directly to `analyzeRadiusNumberTheory(r, factorizationOptions)`.
- Invalid per-call options throw on the very first radius (`rFrom`), before any catalog result can be returned. Invalid primality-stage options throw synchronously on the first radius in `[rFrom, rTo]` whose factorization enters `certifyPrimality()` (still preventing any misleading partial `RangeCatalogResult` from being returned). If `[rFrom, rTo]` never enters `certifyPrimality()`, those unused primality thresholds do not fail the range.

---

## 6. Formal `RangeCatalog` Invariants (`RC-INV-01..06`)

All six invariants are verified by `verifyRangeCatalogInvariants(catalog: RangeCatalogResult): void`. Violations throw `RangeInvariantError(invariantId, message)`.

### `RC-INV-01` — Complete Interval Coverage & Sequential Index Alignment
- **Mathematical / Structural Meaning:** For $[r_{\min}, r_{\max}]$ with $1 \le r_{\min} \le r_{\max}$, every integer $r \in [r_{\min}, r_{\max}]$ has exactly one entry in `entries` at index $r - r_{\min}$.
- **Verification Procedure:**
  1. Assert `typeof summary.rFrom === 'bigint'`, `typeof summary.rTo === 'bigint'`, `1n <= summary.rFrom`, `summary.rFrom <= summary.rTo`.
  2. Assert `summary.requestedCount === summary.rTo - summary.rFrom + 1n`.
  3. Assert `summary.processedCount === BigInt(entries.length)` and `summary.processedCount === summary.requestedCount`.
  4. For each `i = 0 .. entries.length - 1`: assert `entries[i].index === BigInt(i)` and `entries[i].r === summary.rFrom + BigInt(i)`.
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-01', ...)`.
- **Negative Tests:** Drop a middle entry (coverage gap), alter `summary.requestedCount`, or shift `entries[i].index`; assert `RangeInvariantError` mentioning `'RC-INV-01'`.

### `RC-INV-02` — Count & Certification Consistency
- **Mathematical / Structural Meaning:** Every entry is partitioned exclusively into complete or incomplete, and complete entries are partitioned exclusively into proven or probable certification:
  $$\text{completeCount} + \text{incompleteCount} = \text{processedCount}, \quad \text{provenCompleteCount} + \text{probableCompleteCount} = \text{completeCount},$$
  $$\text{isRangeComplete} \iff (\text{incompleteCount} = 0\text{n} \land \text{processedCount} = \text{requestedCount}).$$
- **Verification Procedure:** Iterate `entries` to recount `actualComplete`, `actualIncomplete`, `actualProven`, `actualProbable` directly from `entry.isComplete` and `entry.certificationStatus`, verify equality with all `summary` counters, and assert both partition equations and `isRangeComplete`.
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-02', ...)`.
- **Negative Tests:** Mutate `summary.completeCount`, `summary.probableCompleteCount`, or set `summary.isRangeComplete = true` when `incompleteCount > 0n`; assert `RangeInvariantError` (`RC-INV-02`).

### `RC-INV-03` — No Hidden `INCOMPLETE` Results
- **Mathematical / Structural Meaning:** Every mathematically incomplete passport remains explicitly identifiable in `entries` and listed in `summary.incompleteRadii`.
- **Verification Procedure:**
  1. Collect `actualIncompleteRadii: bigint[]` across `entries` where `entry.passport.status === 'INCOMPLETE'` or `!entry.isComplete` or `!entry.passport.isComplete`.
  2. For every entry: verify `entry.isComplete === entry.passport.isComplete === (entry.passport.status === 'COMPLETE')`, `entry.r === entry.passport.r`, `entry.classId === entry.passport.classId`, and run `verifyClassPassportInvariants(entry.passport)`.
  3. For every incomplete entry: verify `entry.passport.profile === null` and `entry.completenessReason` is `'INCOMPLETE_FACTORIZATION' | 'INCOMPLETE_DIVISOR_ENUMERATION' | 'INCOMPLETE_CLASSIFICATION'`.
  4. Assert **`BigInt(summary.incompleteRadii.length) === summary.incompleteCount`** (pure `BigInt`, never `Number(...)`) and exact element-by-element equality `summary.incompleteRadii[j] === actualIncompleteRadii[j]`.
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-03', ...)`.
- **Negative Tests:** Remove an incomplete radius from `summary.incompleteRadii`, flip an incomplete entry's `isComplete` to `true`, or insert a complete radius into `incompleteRadii`; assert `RangeInvariantError` (`RC-INV-03`).

### `RC-INV-04` — Deterministic Strictly Ascending Ordering
- **Mathematical / Structural Meaning:** Both `entries` and `summary.incompleteRadii` satisfy strict monotonic order $r_0 < r_1 < \dots < r_{n-1}$ with zero duplicates.
- **Verification Procedure:** Assert `entries[i].r > entries[i - 1].r` for all `i >= 1`, and `summary.incompleteRadii[j] > summary.incompleteRadii[j - 1]` for all `j >= 1`.
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-04', ...)`.
- **Negative Tests:** Swap two adjacent entries (`r=3n, r=2n`), duplicate a radius in `entries` or `incompleteRadii`; assert `RangeInvariantError` (`RC-INV-04`).

### `RC-INV-05` — Summary Nullability & Aggregate Consistency
- **Mathematical / Structural Meaning:** Range-wide totals are strictly `null` when any class is incomplete, and `completeSubsetMetrics` exactly equals the direct sums over all `COMPLETE` entries (never extrapolated over `INCOMPLETE` entries).
- **Verification Procedure:**
  1. If `!summary.isRangeComplete`: assert `summary.rangeTotalTriplesCount === null && summary.rangeTotalPrimitiveTriplesCount === null`.
  2. If `summary.completeCount === 0n`: assert `summary.completeSubsetMetrics === null`.
  3. If `summary.completeCount > 0n`: assert `summary.completeSubsetMetrics !== null`; recompute `sumN`, `sumT`, `compressionCount`, `minCMinRatio` (first-achieved minimum), and per-`omegaStar` sums/histograms from `COMPLETE` entries (`entry.passport.numberTheory` and `entry.passport.profile!`), verifying exact equality (using `eqRational` for `ExactRational`); if `summary.isRangeComplete`, verify `rangeTotalTriplesCount === sumN` and `rangeTotalPrimitiveTriplesCount === sumT`.
  4. Assert `BigInt(summary.diagnostics.length) === summary.diagnosticCount`.
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-05', ...)`.
- **Negative Tests:** Populate non-null `rangeTotalTriplesCount` when `incompleteCount > 0n`, tamper with `completeSubsetMetrics.totalTriplesCount`, or alter an `omegaStarDistribution` zone count; assert `RangeInvariantError` (`RC-INV-05`).

### `RC-INV-06` — Deep Recursive Immutability
- **Mathematical / Structural Meaning:** Every container and nested value across the entire catalog object graph is frozen (`Object.isFrozen`):
  - `RangeCatalogResult`, `entries` array, every `RangeCatalogEntry`;
  - `summary`, `incompleteRadii`, `diagnostics` array, every `RangeCatalogDiagnostic`;
  - `completeSubsetMetrics`, `omegaStarDistribution` array, every `RangeOmegaStarGroupSummary`, both `ZoneHistogram` objects (`zoneHistogramAll`, `zoneHistogramPrim`), every `minCMinRatio` object (`{ r, ratio }`) and its `ExactRational`;
  - Every `entry.passport` (`ClassPassportResult`), including `warnings`, `numberTheory`, `oddPrimeFactors` array and items, `divisorsOfR`, `subclassSpectrum` array and items, `expectedMatrixSummary`, and embedded M4-S3 `profile` (`ClassProfileFacetResult`, including `cMinRatio`, `spornXMin`, `spornXMax`, `allTriples: ClassPopulationMetrics`, `primitiveTriples: PrimitivePopulationMetrics`, their `ExactRational` fields and `zoneHistogram` objects).
- **Verification Procedure (`verifyDeeplyFrozen(node, visited)`):**
  ```ts
  // Conceptual verification procedure:
  // If typeof node !== 'object' || node === null -> return (primitives are immutable).
  // If visited.has(node) -> return.
  // If !Object.isFrozen(node) -> throw RangeInvariantError('RC-INV-06', ...).
  // visited.add(node).
  // If Array.isArray(node): recurse on every element.
  // Else: recurse on Object.values(node).
  ```
- **Failure Behavior:** Throws `RangeInvariantError('RC-INV-06', ...)`.
- **Negative Tests:** Clone a valid catalog leaving one deeply nested object unfrozen (e.g., `summary.completeSubsetMetrics.omegaStarDistribution[0].zoneHistogramAll`, `summary.diagnostics[0]`, or `summary.completeSubsetMetrics.minCMinRatio`); assert `RangeInvariantError` (`RC-INV-06`).

---

## 7. Summary Statistics & Nullability Semantics

| Field | Type | Value When `isRangeComplete === true` | Value When `isRangeComplete === false` (`incompleteCount > 0n`) |
| :--- | :--- | :--- | :--- |
| `rFrom`, `rTo` | `bigint` | Exact inclusive bounds | Exact inclusive bounds |
| `requestedCount` | `bigint` | `rTo - rFrom + 1n` | `rTo - rFrom + 1n` |
| `processedCount` | `bigint` | Equal to `requestedCount` (`BigInt(entries.length)`) | Equal to `requestedCount` (`BigInt(entries.length)`) |
| `completeCount` | `bigint` | Equal to `processedCount` | Count of `COMPLETE` entries (`>= 0n`) |
| `incompleteCount` | `bigint` | `0n` | Count of `INCOMPLETE` entries (`> 0n`) |
| `provenCompleteCount` | `bigint` | Count of `COMPLETE` with `PROVEN_COMPLETE` | Count of `COMPLETE` entries with `PROVEN_COMPLETE` |
| `probableCompleteCount` | `bigint` | Count of `COMPLETE` with `PROBABLE_COMPLETE` | Count of `COMPLETE` entries with `PROBABLE_COMPLETE` |
| `isRangeComplete` | `boolean` | `true` | `false` |
| `incompleteRadii` | `readonly bigint[]` | `[]` | Strictly ascending list of incomplete `r` values |
| `rangeTotalTriplesCount` | `bigint \| null` | Exact $\sum_{r=r_{\min}}^{r_{\max}} N(r)$ | **`null`** (never invented when any class is incomplete) |
| `rangeTotalPrimitiveTriplesCount` | `bigint \| null` | Exact $\sum_{r=r_{\min}}^{r_{\max}} T(r)$ | **`null`** (never invented when any class is incomplete) |
| `completeSubsetMetrics` | `RangeCompleteSubsetMetrics \| null` | Exact metrics across all `completeCount` entries | Exact metrics **scoped strictly to the `completeCount` COMPLETE entries**; **`null` if `completeCount === 0n`** |
| `diagnostics` | `readonly RangeCatalogDiagnostic[]` | Warnings emitted by entries (e.g. `PROBABLE_PRIME_USED`) | Warnings emitted by entries (incl. `INCOMPLETE_FACTORIZATION`, `COMBINATORIAL_LIMIT_EXCEEDED`) |
| `diagnosticCount` | `bigint` | `BigInt(diagnostics.length)` | `BigInt(diagnostics.length)` |

---

## 8. `ClassMatrix` (`M5-S2`) Integration Decision

| Option | Memory Footprint (`[1..120]`) | Compute Cost | Decision |
| :--- | :--- | :--- | :---: |
| **A. Store `ClassPassportResult` only (No eager `ClassMatrix`)** | $O(\sum \tau(r))$ (~few KB for `1..120`) | Baseline (`M2+M3+M4+M5-S1`) | **APPROVED** |
| **B. Eagerly embed `FullClassMatrixResult` per entry** | Retains all $N(r)$ rows $\times$ 5 groups across entire range | Materializes unused `ARITH`/`EUCLID`/`GEOM`/`SPORN`/`BERGGREN` columns for every radius | **REJECTED** |
| **C. Embed `LazyClassMatrix` per entry** | Retains all $N(r)$ `CORE` rows across entire range | Forces matrix validation on all triples per radius upfront | **REJECTED** |

**Architecture Rule:**
- `RangeCatalog` stores `ClassPassportResult` only and **never calls** `buildFullClassMatrix` or `createLazyClassMatrix`.
- Transient `classification`, `spornFacets`, and `berggrenFacets` arrays are discarded immediately after `buildClassPassport` finishes for radius $r$, keeping catalog memory independent of $N(r)$.
- Callers needing a matrix for a specific `COMPLETE` catalog entry `entry` construct it on demand via the audited `M5-S2` API:
  ```ts
  const classification = classifyRadius(entry.r);
  const matrix = createLazyClassMatrix(classification);
  verifyPassportMatrixAlignment(entry.passport, matrix);
  ```

---

## 9. Performance & Scalability Analysis

Let $L = r_{\max} - r_{\min} + 1$. For each complete radius $r \in [r_{\min}, r_{\max}]$:

| Step | Layer | Complexity per Radius $r$ | Notes |
| :--- | :--- | :--- | :--- |
| 1 | `M2` (External) | $O(\min(\sqrt{r}, \text{trialLimit}) + \text{Pollard} + \tau(2r^2))$ | Runs once with caller `factorizationOptions`. |
| 2 | `M3` (`classifyRadius`) | $O(N(r) + (1 + \tau(r)) \cdot \text{M2}_{\text{default}})$ | Re-invokes M2 on $r$ and all $\tau(r)$ divisors $r/k$ with default options (`2 + τ(r)` total M2 calls). |
| 3 | `M4-S1` (`SpornFacet`) | $O(N(r))$ | Pure `ExactRational` per triple. |
| 4 | `M4-S2` (`BerggrenFacet`) | $O(\sum_{t \in C(r)} d_t) \le O(N(r) \cdot r)$ | **Primary CPU bottleneck:** prime $r = p$ has $x=1$ path length $d = p - 1$, plus $O(d)$ self-check. |
| 5 | `M4-S3` (`ClassProfileFacet`) | $O(N(r))$ | Pairwise rational mean summation + bijection checks. |
| 6 | `M5-S1` (`ClassPassport`) | $O(N(r) + \tau(r))$ | Ascending `x` verification + `subclassSpectrum`. |
| 7 | `M5-S3` (`RangeCatalog`) | $O(1)$ per radius + $O(\text{tree size})$ freeze/verify | `BigInt` accumulation + `verifyDeeplyFrozen`. |

- **Interval Time Complexity:** Dominated by M4-S2 Berggren path evaluations: $\Theta(\sum_{r=r_{\min}}^{r_{\max}} \sum_{t \in C(r)} d_t)$, bounded by $O(L \cdot r_{\max} \cdot \overline{N})$. Timing for `r = 1..120` ($1098$ triples, $d \le 119$) must be measured explicitly in `rangeCatalogM5S3.test.ts`.
- **Retained Memory Complexity:** $O\!\left(\sum_{r=r_{\min}}^{r_{\max}} (\omega^*(r) + \tau(r))\right)$ — because `ClassPassportResult` stores factorizations, divisors, `subclassSpectrum`, and fixed-size `profile` without holding `allTriples` or `ClassMatrix` rows.
- **Sequential Determinism:** Synchronous sequential iteration `rFrom .. rTo` guarantees deterministic `entries` order, deterministic earliest `FAIL_FAST` termination, and deterministic first-minimum tie-breaking for `minCMinRatio`. Parallel execution is excluded for v0.1; a bounded-memory generator `iterateRangePassports` can be added later without changing `buildRangeCatalog`.

---

## 10. Golden & Negative Testing Plan (`src/tests/core/rangeCatalogM5S3.test.ts`)

All Golden totals are verified directly from `entry.passport.numberTheory` and `entry.passport.profile` without duplicating M1–M4 formulas.

### 10.1 Golden Interval Tests

1. **Golden Interval `r = 1..30`:**
   - `requestedCount = 30n`, `processedCount = 30n`, `completeCount = 30n`, `incompleteCount = 0n`, `isRangeComplete = true`, `incompleteRadii = []`.
   - `rangeTotalTriplesCount = 174n`, `rangeTotalPrimitiveTriplesCount = 61n`.
   - `completeSubsetMetrics.totalTriplesCount = 174n`, `totalPrimitiveTriplesCount = 61n`.
   - Spot-check entries: `r = 1n` (`N=1n, T=1n`), `r = 6n` (`N=6n, T=2n`), `r = 30n` (`N=18n, T=4n`).

2. **Golden Interval `r = 1..120` (with elapsed timing measurement):**
   - `requestedCount = 120n`, `processedCount = 120n`, `completeCount = 120n`, `incompleteCount = 0n`, `isRangeComplete = true`.
   - `rangeTotalTriplesCount = 1098n`, `rangeTotalPrimitiveTriplesCount = 311n`.
   - Verify `omegaStarDistribution` sums (`120n` classes, `1098n` triples, `311n` primitive triples) and `sub5rCompressionClassesCount` / `minCMinRatio` against direct iteration of `entries`.
   - **Experimental Verification Target (diagnostic check in live run, NOT a normative invariant or mathematical law):** During live test execution in `rangeCatalogM5S3.test.ts`, the `omegaStarDistribution` group breakdown is logged diagnostically (`[DIAGNOSTIC ONLY]`) alongside the experimental vector (`ω*=0`: `7` classes, `28/7`, `0/7`, min `cMin/r = 5`; `ω*=1`: `76` classes, `533/152`, `19/76`, min `cMin/r = 425/88`; `ω*=2`: `36` classes, `510/144`, `21/36`, min `cMin/r = 169/35`; `ω*=3`: `1` class `r=105`, `27/8`, `1/1`, min `cMin/r = 169/35`). *(Unlike the Golden totals `1098 / 311` and the `assert`-enforced sum identities over `entries`, this per-group breakdown stays classified as an **Experimental Verification Target** and is logged diagnostically without claiming test-enforced invariant guarantee.)*

3. **Single-Radius & Offset-Interval Golden Tests:**
   - `rFrom = 105n, rTo = 105n`: `requestedCount = 1n`, `rangeTotalTriplesCount = 27n`, `rangeTotalPrimitiveTriplesCount = 8n`.
   - `rFrom = 31n, rTo = 35n`: `requestedCount = 5n`, `entries[0].r === 31n`, `entries[4].r === 35n`.

### 10.2 Negative & Edge-Case Tests (`NEG-01` through `NEG-11`)

| Test ID | Scenario | Expected Behavior & Exact Assertion |
| :--- | :--- | :--- |
| **NEG-01** | `rFrom <= 0n` (`0n`, `-5n`) or non-`bigint` (`1 as any`) | Throws `InvalidRangeError` (`code: 'INVALID_RANGE'`) before any M2 call. |
| **NEG-02** | `rFrom > rTo` (e.g., `rFrom = 10n, rTo = 5n`) or invalid `incompletePolicy` | Throws `InvalidRangeError` (`code: 'INVALID_RANGE'`) before any M2 call. |
| **NEG-03** | Invalid `FactorizationOptions` split by actual M2 validation paths (Issue 3) | **NEG-03a (per-call on `rFrom = 1n`):** `{ maxPollardIterations: -1n }`, `{ trialDivisionLimit: 0n }`, `{ maxDurationMs: -1n }` throw `InvalidFactorizationInputError` on first radius; `{ maxDivisorEnumerationCount: 0n }` throws `InvalidBigIntInputError` on first radius.<br/>**NEG-03b (primality-stage):** `{ deterministicMillerRabinMax: 0n }`, `{ trialDivisionProofMaxN: 0n }`, `{ probablePrimeRounds: 0n }` on a range reaching `certifyPrimality()` (e.g., `rFrom = 5n, rTo = 7n` with `trialDivisionLimit: 2n`) throw `InvalidBigIntInputError` before returning any catalog; verify `r = 1n..4n` with `trialDivisionLimit: 100_000n` does not enter `certifyPrimality()`. |
| **NEG-04** | Induced `INCOMPLETE` divisor limit (`maxDivisorEnumerationCount: 6n` on `r = 1..6`, where `r = 6` has `tau(72) = 12 > 6`) with default `'PRESERVE_AND_CONTINUE'` | `processedCount = 6n`, `completeCount = 5n`, `incompleteCount = 1n`, `isRangeComplete = false`, `incompleteRadii = [6n]`, `entries[5].passport.status === 'INCOMPLETE'`, `completenessReason === 'INCOMPLETE_DIVISOR_ENUMERATION'`, `rangeTotalTriplesCount === null`, `rangeTotalPrimitiveTriplesCount === null`, `completeSubsetMetrics.classCount === 5n`. |
| **NEG-05** | Induced `INCOMPLETE` factorization (`trialDivisionLimit: 2n, trialDivisionProofMaxN: 100n, maxPollardIterations: 0n` on `r = 10402..10404`, composite `10403 = 101*103`) with `'PRESERVE_AND_CONTINUE'` | In frozen M2, `PROBABLE_PRIME_FIXED_BASES` splits primes `<= 97n` (`TRIAL_DIVISION_DIVISOR`) and `DEFAULT_TRIAL_PROOF_MAX_N` (`10_000_000_000n`) handles small odd remainders before Pollard-Brent runs; therefore `10403 = 101*103` with `trialDivisionProofMaxN: 100n` reaches `MILLER_RABIN_WITNESS` and hits `maxPollardIterations: 0n` (`POLLARD_ITERATION_LIMIT_REACHED`), skipping M3 for `10403n` without propagating external options into M3. Asserts `completeCount === 2n`, `incompleteCount === 1n`, `incompleteRadii = [10403n]`, `completenessReason === 'INCOMPLETE_FACTORIZATION'`, preserved partial M2 (`twoExponent = 0n, N = null`), and `POLLARD_ITERATION_LIMIT_REACHED` / `INCOMPLETE_FACTORIZATION` warnings. |
| **NEG-06** | Induced `INCOMPLETE` with `incompletePolicy: 'FAIL_FAST'` (`maxDivisorEnumerationCount: 6n` on `r = 1..6`) | Throws `IncompleteRangeClassError` with `err.r === 6n` and `err.completenessReason === 'INCOMPLETE_DIVISOR_ENUMERATION'`. |
| **NEG-07** | `PROBABLE_COMPLETE` separation (`trialDivisionLimit: 2n, deterministicMillerRabinMax: 10n, trialDivisionProofMaxN: 10n` on `r = 100..103`, since frozen `primality.ts` `PROBABLE_PRIME_FIXED_BASES` proves primes `<= 97n` via `SMALL_PRIME_EXACT` before checking thresholds) | `r = 101n, 103n` bypass trial division (`trialDivisionLimit: 2n`), reach `certifyPrimality()` past `PROBABLE_PRIME_FIXED_BASES` (`> 97n`), enter `PROBABILISTIC_MILLER_RABIN`, and remain `isComplete = true` (`COMPLETE_PROBABLE`) with `PROBABLE_PRIME_USED` diagnostics; `r = 100n, 102n` yield `COMPLETE_PROVEN`; `probableCompleteCount === 2n`, `provenCompleteCount === 2n`, `provenCompleteCount + probableCompleteCount === completeCount` (`RC-INV-02`, `CP-INV-08`). |
| **NEG-08** | All-incomplete range (`maxDivisorEnumerationCount: 1n` on `r = 2..3`) | `completeCount === 0n`, `incompleteCount === 2n`, `completeSubsetMetrics === null`, `rangeTotalTriplesCount === null`, `rangeTotalPrimitiveTriplesCount === null`. |
| **NEG-09** | `RC-INV-01..06` structural & deep-freeze mutation tests | Gap/extra entry -> `RC-INV-01`; tampered counts -> `RC-INV-02`; hidden incomplete -> `RC-INV-03`; swapped/duplicate order -> `RC-INV-04`; non-null range totals when incomplete or altered `omegaStarDistribution` -> `RC-INV-05`; unfrozen nested `zoneHistogramAll` / `minCMinRatio` / `diagnostics[0]` -> `RC-INV-06`. |
| **NEG-10** | Deterministic repeated execution & barrel export parity | Two runs of `buildRangeCatalog({ rFrom: 1n, rTo: 30n })` produce deeply identical entries, diagnostics, and summary; importing from `src/core/passports/index.ts` exposes S1, S2, and S3 cleanly. |
| **NEG-11** | Static isolation & boundary scan | Zero `Math.*`, `Number()`, `parseFloat`, `parseInt`, `Float64`, `React`, `TRANSVERSAL`, `Price`, or eager `ClassMatrix` calls inside `src/core/passports/rangeCatalog.ts`. |

---

## 11. File Architecture & Change Plan

### 11.1 New Files (Future Coding Phase Only)

1. **`src/core/passports/rangeCatalog.ts`** (NEW):
   - Exports `RangeIncompletePolicy`, `BuildRangeCatalogInput`, `RangeEntryCompletenessReason`, `RangeCatalogDiagnostic`, `RangeCatalogEntry`, `RangeOmegaStarGroupSummary`, `RangeCompleteSubsetMetrics`, `RangeCatalogSummary`, `RangeCatalogResult`, `RangeCatalogErrorCode`, `RangeCatalogError`, `InvalidRangeError`, `IncompleteRangeClassError`, `RangeInvariantError`, `buildRangeCatalog`, `verifyRangeCatalogInvariants`.
   - Imports only from `../exact/index.ts`, `../factorization/index.ts`, `../classification/index.ts`, `../facets/index.ts`, `./classPassport.ts`, and `./types.ts` (zero imports from `./classMatrix.ts`).
2. **`src/core/passports/index.ts`** (NEW):
   - Public barrel export:
     ```ts
     export * from './types.ts';
     export * from './errors.ts';
     export * from './euclidAdapter.ts';
     export * from './classPassport.ts';
     export * from './classMatrix.ts';
     export * from './rangeCatalog.ts';
     ```
   - Symbol collision verified clean across all six modules.
3. **`src/tests/core/rangeCatalogM5S3.test.ts`** (NEW):
   - Golden intervals (`1..30`, `1..120`, `105..105`, `31..35`), `NEG-01..11`, `RC-INV-01..06`, and barrel export checks.

### 11.2 Existing Files Impact (Future Coding Phase Only)

- **`M1–M4` (`src/core/exact/`, `factorization/`, `classification/`, `facets/`):** **0 edits** (`FROZEN`).
- **`M5-S1` & `M5-S2` production files (`types.ts`, `errors.ts`, `euclidAdapter.ts`, `classPassport.ts`, `classMatrix.ts`):** **0 edits** (`D1` approved).
- **Two existing test guards only:** Narrow the directory regex filter in `src/tests/core/classPassportM5S1.test.ts` (line 62) and `src/tests/core/classMatrixM5S2.test.ts` (line 54) so `/rangeCatalog/i` is banned inside S1/S2 source files (`classPassport.ts`, `euclidAdapter.ts`, `classMatrix.ts`, `types.ts`, `errors.ts`) without failing on the existence of `rangeCatalog.ts` or `index.ts`.
- **`package.json`:** Append `&& tsx src/tests/core/rangeCatalogM5S3.test.ts` to `scripts.test`.

---

## 12. Risks & Architectural Decisions (`D1–D5`)

| ID | Decision / Risk | Status | Resolution / Mitigation |
| :--- | :--- | :---: | :--- |
| **D1** | **Location of `M5-S3` types & errors (`rangeCatalog.ts` vs `types.ts`/`errors.ts`)** | **`APPROVED`** | Define M5-S3 types and error classes locally in `src/core/passports/rangeCatalog.ts` and expose publicly through `src/core/passports/index.ts`; do not extend shared `types.ts` or `errors.ts` solely for M5-S3. |
| **D2** | **`M3 classifyRadius(r)` ignores `FactorizationOptions` and re-runs M2 (`2 + τ(r)` calls)** | **`MITIGATED (LIMITATION FIXED)`** | Gate M3 behind `m2Complete` using an incomplete M3 shell when external M2 is incomplete. Accept that frozen M3 runs default options internally (`1 + τ(r)` calls) and throws `SubclassMismatchError` if a subclass M2 fails. |
| **D3** | **API signature (`buildRangeCatalog(input: BuildRangeCatalogInput)`)** | **`APPROVED`** | Structured object input prevents `rFrom`/`rTo` transposition and matches `buildClassPassport`. |
| **D4** | **S1/S2 test-file `/rangeCatalog/i` directory scan** | **`PLANNED IN §11.2`** | Scope S1/S2 test isolation filters to S1/S2 production modules during M5-S3 implementation without altering S1/S2 logic. |
| **D5** | **`M4-S2` $O(d)$ scaling on large primes** | **`MITIGATED`** | Isolate `ClassMatrix` out of `RangeCatalog`, release transient facet arrays per radius, and measure `r = 1..120` runtime in `rangeCatalogM5S3.test.ts`. |

---

## 13. Implementation Checklist for Next Coding Phase

- [ ] Confirm `D1` (`APPROVED`: M5-S3 types & errors localized in `src/core/passports/rangeCatalog.ts`, exposed via `src/core/passports/index.ts`; zero edits to `types.ts`, `errors.ts`, `euclidAdapter.ts`, `classPassport.ts`, `classMatrix.ts`, or `M1–M4`).
- [ ] Implement `src/core/passports/rangeCatalog.ts` matching §3–§9 (`buildRangeCatalog`, `verifyRangeCatalogInvariants` for `RC-INV-01..06` with `verifyDeeplyFrozen`, `BigInt(incompleteRadii.length) === incompleteCount`, no `terminatedEarly`, delegated M2 option validation).
- [ ] Verify zero `Number()`, `Math.*`, `parseFloat`, `parseInt`, `Float64`, `React`, eager `ClassMatrix` calls, or duplicated M1–M4 math in `rangeCatalog.ts`.
- [ ] Create `src/core/passports/index.ts` re-exporting all six `src/core/passports/` modules cleanly.
- [ ] Narrow the `/rangeCatalog/i` directory filter in `src/tests/core/classPassportM5S1.test.ts` and `src/tests/core/classMatrixM5S2.test.ts` to S1/S2 production files.
- [ ] Create `src/tests/core/rangeCatalogM5S3.test.ts` covering Golden intervals (`1..30` -> `174 / 61`, `1..120` -> `1098 / 311`, `105..105`, `31..35`), `NEG-01..11`, `RC-INV-01..06`, and barrel imports.
- [ ] Register `rangeCatalogM5S3.test.ts` in `package.json` `scripts.test` and verify `npm test`, `npx tsc --noEmit`, `npm run build`, and byte-identity of frozen `M1–M4`, `M5-S1`, and `M5-S2` production files.

---

## 14. Independent Review Resolution

### 14.1 Audit Issues 1–6 Resolution Matrix

| Issue | Resolution | Remaining Limitation | Implementation Consequence |
| :--- | :--- | :--- | :--- |
| **1. M2 Invocation Graph** | Documented exact `2 + τ(r)` call graph (`1` external M2 + `1` M3 top-level + `τ(r)` subclass calls including `k = 1`) in §1.2 and §4.3, separating original-radius vs subclass-radius `r/k` calls. | Frozen M3 repeats M2 internally with default options; M5-S3 does not eliminate this duplication. | Higher CPU cost for composite radii with large $\tau(r)$; accepted frozen-baseline trade-off. |
| **2. `FactorizationOptions` Semantics** | Documented Scenarios A–D in §5.2 accurately against frozen `analyzeRadius.ts` / `buildSubclasses.ts`: external options govern only external M2; top-level M3 timeout returns `isComplete: false` (`INCOMPLETE` passport); subclass `r/k` timeout (`counters === null`) throws `SubclassMismatchError` (never masked; `IncompleteFactorizationError` is not thrown here). | Custom `FactorizationOptions` cannot propagate into frozen M3's internal M2 calls. | Callers must treat `factorizationOptions` as top-level catalog control only; subclass errors propagate as fatal contract violations. |
| **3. `FactorizationOptions` Validation** | Separated per-call options (`trialDivisionLimit`, `maxPollardIterations`, `maxDurationMs`, `maxDivisorEnumerationCount`) from primality-stage options (`deterministicMillerRabinMax`, `trialDivisionProofMaxN`, `probablePrimeRounds`) in §5.3; delegated validation to native M2 errors (`InvalidFactorizationInputError`, `InvalidBigIntInputError`); removed unused `'INVALID_FACTORIZATION_OPTIONS'` and `'PROCESSING_FAILURE'`; corrected `NEG-03` (`NEG-03a` / `NEG-03b`). | No unified M2 validation function exists; primality-stage options are validated only when `certifyPrimality()` is reached (not on `r = 1n`). | `NEG-03` asserts exact native M2 error types on the appropriate radii/stages without building duplicate validators. |
| **4. Summary & Termination Semantics** | Removed `terminatedEarly` from `RangeCatalogSummary` (§3.2, §5.1, §7) because `FAIL_FAST` throws `IncompleteRangeClassError` and never returns a partial catalog; enforced `null` range totals when `!isRangeComplete`. | `FAIL_FAST` does not return partial results. | Simpler summary contract with zero unreachable state. |
| **5. Deep Immutability (`RC-INV-06`)** | Specified recursive immutability across all `RangeCatalogResult`, `summary`, `completeSubsetMetrics`, `omegaStarDistribution`, `ZoneHistogram`, `minCMinRatio`, `diagnostics`, `entries`, and nested `ClassPassportResult`/`profile` trees, verified via cycle-safe `verifyDeeplyFrozen` (§6). | None. | Every newly constructed object/array in `rangeCatalog.ts` must be frozen before `verifyRangeCatalogInvariants`. |
| **6. Final Design Decision (`D1` & Scope Boundaries)** | Restored §§4.2, 6, 7–12; approved **`D1`** (localizing M5-S3 types/errors in `rangeCatalog.ts` and exporting via `index.ts` without modifying `types.ts` or `errors.ts`); kept M1–M4, M5-S1, M5-S2 production files untouched and M5-S2 `ClassMatrix` non-eager. | Requires narrowing `/rangeCatalog/i` file filters in S1/S2 tests during coding; `r = 1..120` timing & `omegaStar` group numbers await test execution confirmation. | Self-contained `rangeCatalog.ts` + `index.ts` implementation cleanly layered above audited M5-S1/S2. |

### 14.2 Categorization of Decisions, Frozen Constraints & Pending Verification

- **Accepted Architectural Decisions:**
  - `buildRangeCatalog(input: BuildRangeCatalogInput): RangeCatalogResult` structured API (`D3`).
  - **`D1` Approved:** M5-S3 types and errors localized in `src/core/passports/rangeCatalog.ts` and re-exported from `src/core/passports/index.ts`; zero edits to `types.ts` or `errors.ts`.
  - Default `'PRESERVE_AND_CONTINUE'` + strict `'FAIL_FAST'` (no `terminatedEarly`, no silent skipping, no masking unexpected bugs as `INCOMPLETE`).
  - `rangeTotalTriplesCount` / `rangeTotalPrimitiveTriplesCount` strictly `null` when `!isRangeComplete`, paired with `completeSubsetMetrics`.
  - Passport-only `RangeCatalogEntry` (zero eager `ClassMatrix` instantiation).
  - Direct delegation of `FactorizationOptions` validation to M2 (`InvalidFactorizationInputError` / `InvalidBigIntInputError`), `RC-INV-03` using `BigInt(incompleteRadii.length) === incompleteCount`, and recursive `RC-INV-06` (`verifyDeeplyFrozen`).

- **Constraints Inherited from Frozen Baseline (`M1–M4` & Audited `M5-S1`/`M5-S2`):**
  - Frozen M3 `classifyRadius(r)` does not accept `FactorizationOptions` and triggers `1 + τ(r)` internal M2 calls with default options (`2 + τ(r)` total calls per complete radius).
  - Internal M3 subclass M2 failures (`subM2.counters === null`) throw `SubclassMismatchError`; top-level M3 failures return `{ isComplete: false }`.
  - Primality-stage `FactorizationOptions` are only checked when `factorizeBigInt()` enters `certifyPrimality()`.
  - `M4-S2` has $O(d) \le O(r_0 - 1)$ per-triple complexity; `S1/S2` tests currently scan all `src/core/passports/*.ts` files for `/rangeCatalog/i` (requires test-filter narrowing in §11.2).

- **Items Recorded During Implementation / Verification:**
  - Wall-clock runtime of Golden range `r = 1..120` measured in `rangeCatalogM5S3.test.ts` under `M2 -> M3 -> M4 -> M5-S1`.
  - Live diagnostic check (`[DIAGNOSTIC ONLY]`) comparing `r = 1..120` `omegaStar` group sub-metrics (`ω*=0..3`) against the Experimental Verification Target recorded as `countsMatch=true, minMatch=true` without elevating those experimental sub-metrics into normative `RC-INV-01..06` invariants.
