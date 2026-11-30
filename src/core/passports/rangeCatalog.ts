/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  eqRational,
  ltRational,
  type ExactRational,
} from '../exact/index.ts';
import {
  analyzeRadiusNumberTheory,
  type FactorizationCertificationStatus,
  type FactorizationOptions,
  type NumberTheoryDiagnostic,
} from '../factorization/index.ts';
import {
  classifyRadius,
  type RadiusClassificationResult,
} from '../classification/index.ts';
import {
  buildClassProfileFacet,
  computeBerggrenFacetsForClass,
  computeSpornFacetsForClass,
  type ClassProfileFacetResult,
  type ZoneHistogram,
} from '../facets/index.ts';
import {
  buildClassPassport,
  verifyClassPassportInvariants,
} from './classPassport.ts';
import type {
  ClassPassportResult,
  PassportSpecVersion,
} from './types.ts';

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
   * M2 call (does not propagate into frozen M3's internal M2 calls).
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

interface MutableZoneHistogram {
  Z1_A1: bigint;
  Z3_A3: bigint;
  Z0_ROOT: bigint;
  Z2_A2: bigint;
}

interface MutableOmegaGroupAccumulator {
  readonly omegaStar: bigint;
  classCount: bigint;
  totalTriplesCount: bigint;
  primitiveTriplesCount: bigint;
  sub5rCompressionCount: bigint;
  minCMinRatio: { readonly r: bigint; readonly ratio: ExactRational } | null;
  readonly zoneAll: MutableZoneHistogram;
  readonly zonePrim: MutableZoneHistogram;
}

function createMutableZoneHistogram(): MutableZoneHistogram {
  return {
    Z1_A1: 0n,
    Z3_A3: 0n,
    Z0_ROOT: 0n,
    Z2_A2: 0n,
  };
}

function addToZoneHistogram(target: MutableZoneHistogram, source: ZoneHistogram): void {
  target.Z1_A1 += source.Z1_A1;
  target.Z3_A3 += source.Z3_A3;
  target.Z0_ROOT += source.Z0_ROOT;
  target.Z2_A2 += source.Z2_A2;
}

function freezeZoneHistogram(hist: MutableZoneHistogram): ZoneHistogram {
  return Object.freeze({
    Z1_A1: hist.Z1_A1,
    Z3_A3: hist.Z3_A3,
    Z0_ROOT: hist.Z0_ROOT,
    Z2_A2: hist.Z2_A2,
  });
}

function formatDiagnosticWarning(warning: unknown): string {
  if (typeof warning === 'string') {
    return warning;
  }
  if (typeof warning === 'object' && warning !== null) {
    const diag = warning as Partial<NumberTheoryDiagnostic>;
    if (typeof diag.code === 'string' && typeof diag.message === 'string') {
      return `[${diag.code}] ${diag.message}`;
    }
    if (typeof diag.message === 'string') {
      return diag.message;
    }
  }
  return String(warning);
}

function createIncompleteClassificationShell(
  r: bigint,
  warnings: readonly NumberTheoryDiagnostic[]
): RadiusClassificationResult {
  return Object.freeze({
    r,
    totalTriplesCount: 0n,
    expectedTotalCount: 0n,
    isComplete: false,
    subclasses: Object.freeze([]),
    allTriples: Object.freeze([]),
    warnings: Object.freeze([...warnings]),
  });
}

function computeCompleteSubsetMetrics(
  entries: readonly RangeCatalogEntry[]
): RangeCompleteSubsetMetrics | null {
  let classCount = 0n;
  let totalTriplesCount = 0n;
  let totalPrimitiveTriplesCount = 0n;
  let sub5rCompressionClassesCount = 0n;
  let minCMinRatio: { readonly r: bigint; readonly ratio: ExactRational } | null = null;

  const omegaGroups = new Map<bigint, MutableOmegaGroupAccumulator>();

  for (const entry of entries) {
    if (!entry.isComplete) {
      continue;
    }

    const nt = entry.passport.numberTheory;
    const profile = entry.passport.profile;
    if (
      nt.omegaStar === null ||
      nt.N === null ||
      nt.T === null ||
      profile === null
    ) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `COMPLETE entry r=${entry.r.toString()} is missing required numberTheory counters or profile`
      );
    }

    classCount += 1n;
    totalTriplesCount += nt.N;
    totalPrimitiveTriplesCount += nt.T;

    if (profile.hasSub5rCompression) {
      sub5rCompressionClassesCount += 1n;
    }

    if (minCMinRatio === null || ltRational(profile.cMinRatio, minCMinRatio.ratio)) {
      minCMinRatio = Object.freeze({
        r: entry.r,
        ratio: profile.cMinRatio,
      });
    }

    let group = omegaGroups.get(nt.omegaStar);
    if (!group) {
      group = {
        omegaStar: nt.omegaStar,
        classCount: 0n,
        totalTriplesCount: 0n,
        primitiveTriplesCount: 0n,
        sub5rCompressionCount: 0n,
        minCMinRatio: null,
        zoneAll: createMutableZoneHistogram(),
        zonePrim: createMutableZoneHistogram(),
      };
      omegaGroups.set(nt.omegaStar, group);
    }

    group.classCount += 1n;
    group.totalTriplesCount += nt.N;
    group.primitiveTriplesCount += nt.T;
    if (profile.hasSub5rCompression) {
      group.sub5rCompressionCount += 1n;
    }
    if (group.minCMinRatio === null || ltRational(profile.cMinRatio, group.minCMinRatio.ratio)) {
      group.minCMinRatio = Object.freeze({
        r: entry.r,
        ratio: profile.cMinRatio,
      });
    }
    addToZoneHistogram(group.zoneAll, profile.allTriples.zoneHistogram);
    addToZoneHistogram(group.zonePrim, profile.primitiveTriples.zoneHistogram);
  }

  if (classCount === 0n) {
    return null;
  }

  const sortedGroups: RangeOmegaStarGroupSummary[] = [...omegaGroups.values()]
    .sort((a, b) => (a.omegaStar < b.omegaStar ? -1 : a.omegaStar > b.omegaStar ? 1 : 0))
    .map((group) =>
      Object.freeze({
        omegaStar: group.omegaStar,
        classCount: group.classCount,
        totalTriplesCount: group.totalTriplesCount,
        primitiveTriplesCount: group.primitiveTriplesCount,
        sub5rCompressionCount: group.sub5rCompressionCount,
        minCMinRatio: group.minCMinRatio,
        zoneHistogramAll: freezeZoneHistogram(group.zoneAll),
        zoneHistogramPrim: freezeZoneHistogram(group.zonePrim),
      })
    );

  return Object.freeze({
    classCount,
    totalTriplesCount,
    totalPrimitiveTriplesCount,
    sub5rCompressionClassesCount,
    minCMinRatio,
    omegaStarDistribution: Object.freeze(sortedGroups),
  });
}

function deepFreezeValue(node: unknown, visited: Set<object>): void {
  if (typeof node !== 'object' || node === null) {
    return;
  }
  if (visited.has(node)) {
    return;
  }
  visited.add(node);

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      deepFreezeValue(node[i], visited);
    }
  } else {
    for (const key of Object.keys(node)) {
      deepFreezeValue((node as Record<string, unknown>)[key], visited);
    }
  }

  if (!Object.isFrozen(node)) {
    Object.freeze(node);
  }
}

function verifyDeeplyFrozen(node: unknown, visited: Set<object>, pathLabel: string): void {
  if (typeof node !== 'object' || node === null) {
    return;
  }
  if (visited.has(node)) {
    return;
  }
  if (!Object.isFrozen(node)) {
    throw new RangeInvariantError(
      'RC-INV-06',
      `object at "${pathLabel}" is not frozen`
    );
  }
  visited.add(node);

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      verifyDeeplyFrozen(node[i], visited, `${pathLabel}[${i.toString()}]`);
    }
  } else {
    for (const key of Object.keys(node)) {
      verifyDeeplyFrozen(
        (node as Record<string, unknown>)[key],
        visited,
        `${pathLabel}.${key}`
      );
    }
  }
}

function assertZoneHistogramEqual(
  actual: ZoneHistogram,
  expected: ZoneHistogram,
  context: string
): void {
  if (
    actual.Z1_A1 !== expected.Z1_A1 ||
    actual.Z3_A3 !== expected.Z3_A3 ||
    actual.Z0_ROOT !== expected.Z0_ROOT ||
    actual.Z2_A2 !== expected.Z2_A2
  ) {
    throw new RangeInvariantError(
      'RC-INV-05',
      `zone histogram mismatch in ${context}`
    );
  }
}

function assertMinCMinRatioEqual(
  actual: { readonly r: bigint; readonly ratio: ExactRational } | null,
  expected: { readonly r: bigint; readonly ratio: ExactRational } | null,
  context: string
): void {
  if (actual === null || expected === null) {
    if (actual !== expected) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `minCMinRatio nullability mismatch in ${context}`
      );
    }
    return;
  }
  if (actual.r !== expected.r || !eqRational(actual.ratio, expected.ratio)) {
    throw new RangeInvariantError(
      'RC-INV-05',
      `minCMinRatio value mismatch in ${context}: got r=${actual.r.toString()}, expected r=${expected.r.toString()}`
    );
  }
}

/**
 * Builds an immutable RangeCatalogResult across inclusive radii [rFrom, rTo].
 * Preserves mathematical INCOMPLETE states explicitly by default ('PRESERVE_AND_CONTINUE')
 * or throws IncompleteRangeClassError on first incomplete class ('FAIL_FAST').
 */
export function buildRangeCatalog(
  input: BuildRangeCatalogInput
): RangeCatalogResult {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new InvalidRangeError(undefined, undefined, 'input must be a non-null object');
  }

  const { rFrom, rTo, factorizationOptions } = input;
  if (typeof rFrom !== 'bigint' || typeof rTo !== 'bigint') {
    throw new InvalidRangeError(rFrom, rTo, 'rFrom and rTo must be bigint values');
  }
  if (rFrom < 1n) {
    throw new InvalidRangeError(rFrom, rTo, 'rFrom must be >= 1n');
  }
  if (rTo < rFrom) {
    throw new InvalidRangeError(rFrom, rTo, 'rTo must be >= rFrom');
  }

  const incompletePolicy: RangeIncompletePolicy =
    input.incompletePolicy ?? 'PRESERVE_AND_CONTINUE';
  if (
    incompletePolicy !== 'PRESERVE_AND_CONTINUE' &&
    incompletePolicy !== 'FAIL_FAST'
  ) {
    throw new InvalidRangeError(
      rFrom,
      rTo,
      `invalid incompletePolicy "${String(incompletePolicy)}"`
    );
  }

  const entries: RangeCatalogEntry[] = [];
  const incompleteRadii: bigint[] = [];
  const diagnostics: RangeCatalogDiagnostic[] = [];

  let completeCount = 0n;
  let incompleteCount = 0n;
  let provenCompleteCount = 0n;
  let probableCompleteCount = 0n;

  let index = 0n;
  for (let r = rFrom; r <= rTo; r += 1n, index += 1n) {
    const numberTheory = analyzeRadiusNumberTheory(r, factorizationOptions);

    const m2Complete =
      numberTheory.certificationStatus !== 'INCOMPLETE' &&
      numberTheory.isFactorizationComplete &&
      numberTheory.isDivisorEnumerationComplete &&
      numberTheory.counters !== null &&
      numberTheory.divisorsOfR !== null &&
      numberTheory.hyperbolaPairs !== null;

    const classification: RadiusClassificationResult = m2Complete
      ? classifyRadius(r)
      : createIncompleteClassificationShell(r, numberTheory.warnings);

    let profile: ClassProfileFacetResult | null = null;
    if (m2Complete && classification.isComplete) {
      const spornFacets = computeSpornFacetsForClass(classification);
      const berggrenFacets = computeBerggrenFacetsForClass(classification);
      profile = buildClassProfileFacet(classification, spornFacets, berggrenFacets);
    }

    const passport = buildClassPassport({
      numberTheory,
      classification,
      profile,
    });

    const seenDiagMessages = new Set<string>();
    for (const w of numberTheory.warnings) {
      const msg = formatDiagnosticWarning(w);
      if (!seenDiagMessages.has(msg)) {
        seenDiagMessages.add(msg);
        diagnostics.push(
          Object.freeze({
            r,
            classId: passport.classId,
            source: 'M2',
            message: msg,
          })
        );
      }
    }
    if (m2Complete) {
      for (const w of classification.warnings) {
        const msg = formatDiagnosticWarning(w);
        if (!seenDiagMessages.has(msg)) {
          seenDiagMessages.add(msg);
          diagnostics.push(
            Object.freeze({
              r,
              classId: passport.classId,
              source: 'M3',
              message: msg,
            })
          );
        }
      }
    }
    for (const msg of passport.warnings) {
      if (!seenDiagMessages.has(msg)) {
        seenDiagMessages.add(msg);
        diagnostics.push(
          Object.freeze({
            r,
            classId: passport.classId,
            source: 'M5-S1',
            message: msg,
          })
        );
      }
    }

    if (passport.status === 'INCOMPLETE') {
      const completenessReason: RangeEntryCompletenessReason =
        !numberTheory.isFactorizationComplete ||
        numberTheory.certificationStatus === 'INCOMPLETE'
          ? 'INCOMPLETE_FACTORIZATION'
          : !numberTheory.isDivisorEnumerationComplete
            ? 'INCOMPLETE_DIVISOR_ENUMERATION'
            : 'INCOMPLETE_CLASSIFICATION';

      if (incompletePolicy === 'FAIL_FAST') {
        const detail =
          passport.warnings.length > 0
            ? passport.warnings.join('; ')
            : `status=${passport.status}, certification=${passport.certificationStatus}`;
        throw new IncompleteRangeClassError(
          r,
          passport.classId,
          completenessReason,
          detail
        );
      }

      entries.push(
        Object.freeze({
          index,
          r,
          classId: passport.classId,
          passport,
          isComplete: false,
          certificationStatus: passport.certificationStatus,
          completenessReason,
        })
      );
      incompleteCount += 1n;
      incompleteRadii.push(r);
    } else {
      const completenessReason: RangeEntryCompletenessReason =
        passport.certificationStatus === 'PROBABLE_COMPLETE'
          ? 'COMPLETE_PROBABLE'
          : 'COMPLETE_PROVEN';

      entries.push(
        Object.freeze({
          index,
          r,
          classId: passport.classId,
          passport,
          isComplete: true,
          certificationStatus: passport.certificationStatus,
          completenessReason,
        })
      );
      completeCount += 1n;
      if (passport.certificationStatus === 'PROBABLE_COMPLETE') {
        probableCompleteCount += 1n;
      } else {
        provenCompleteCount += 1n;
      }
    }
  }

  const requestedCount = rTo - rFrom + 1n;
  const processedCount = BigInt(entries.length);
  const isRangeComplete = incompleteCount === 0n && processedCount === requestedCount;
  const completeSubsetMetrics = computeCompleteSubsetMetrics(entries);

  const rangeTotalTriplesCount =
    isRangeComplete && completeSubsetMetrics !== null
      ? completeSubsetMetrics.totalTriplesCount
      : null;
  const rangeTotalPrimitiveTriplesCount =
    isRangeComplete && completeSubsetMetrics !== null
      ? completeSubsetMetrics.totalPrimitiveTriplesCount
      : null;

  const summary: RangeCatalogSummary = Object.freeze({
    rFrom,
    rTo,
    requestedCount,
    processedCount,
    completeCount,
    incompleteCount,
    provenCompleteCount,
    probableCompleteCount,
    isRangeComplete,
    incompleteRadii: Object.freeze(incompleteRadii),
    rangeTotalTriplesCount,
    rangeTotalPrimitiveTriplesCount,
    completeSubsetMetrics,
    diagnostics: Object.freeze(diagnostics),
    diagnosticCount: BigInt(diagnostics.length),
  });

  const result: RangeCatalogResult = Object.freeze({
    specVersion: '0.1',
    incompletePolicy,
    summary,
    entries: Object.freeze(entries),
  });

  deepFreezeValue(result, new Set<object>());
  verifyRangeCatalogInvariants(result);
  return result;
}

/**
 * Independently verifies all RangeCatalog invariants RC-INV-01..06.
 */
export function verifyRangeCatalogInvariants(catalog: RangeCatalogResult): void {
  if (catalog === null || typeof catalog !== 'object' || Array.isArray(catalog)) {
    throw new RangeInvariantError('RC-INV-01', 'catalog must be a non-null object');
  }

  const { specVersion, incompletePolicy, summary, entries } = catalog;
  if (specVersion !== '0.1') {
    throw new RangeInvariantError(
      'RC-INV-01',
      `expected specVersion "0.1", got "${String(specVersion)}"`
    );
  }
  if (
    incompletePolicy !== 'PRESERVE_AND_CONTINUE' &&
    incompletePolicy !== 'FAIL_FAST'
  ) {
    throw new RangeInvariantError(
      'RC-INV-01',
      `invalid incompletePolicy "${String(incompletePolicy)}"`
    );
  }
  if (summary === null || typeof summary !== 'object' || !Array.isArray(entries)) {
    throw new RangeInvariantError(
      'RC-INV-01',
      'catalog.summary must be an object and catalog.entries must be an array'
    );
  }
  if (!Array.isArray(summary.incompleteRadii) || !Array.isArray(summary.diagnostics)) {
    throw new RangeInvariantError(
      'RC-INV-01',
      'summary.incompleteRadii and summary.diagnostics must be arrays'
    );
  }

  // RC-INV-01 (Part 1): Bounds, counts, and sequential index alignment
  const { rFrom, rTo, requestedCount, processedCount } = summary;
  if (
    typeof rFrom !== 'bigint' ||
    typeof rTo !== 'bigint' ||
    rFrom < 1n ||
    rTo < rFrom
  ) {
    throw new RangeInvariantError(
      'RC-INV-01',
      `invalid interval bounds [${String(rFrom)}, ${String(rTo)}]`
    );
  }

  const expectedRequestedCount = rTo - rFrom + 1n;
  if (requestedCount !== expectedRequestedCount) {
    throw new RangeInvariantError(
      'RC-INV-01',
      `requestedCount=${requestedCount.toString()} !== expected ${expectedRequestedCount.toString()}`
    );
  }

  if (processedCount !== BigInt(entries.length) || processedCount !== requestedCount) {
    throw new RangeInvariantError(
      'RC-INV-01',
      `processedCount=${processedCount.toString()}, entries.length=${BigInt(entries.length).toString()}, requestedCount=${requestedCount.toString()} must all match`
    );
  }

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.index !== BigInt(i)) {
      throw new RangeInvariantError(
        'RC-INV-01',
        `entries[${i.toString()}].index=${String(entry.index)} !== expected ${BigInt(i).toString()}`
      );
    }
  }

  // RC-INV-04: Deterministic strictly ascending ordering on entries & incompleteRadii
  for (let i = 1; i < entries.length; i += 1) {
    if (entries[i].r <= entries[i - 1].r) {
      throw new RangeInvariantError(
        'RC-INV-04',
        `entries radii not strictly ascending at position ${i.toString()}: ${entries[i - 1].r.toString()} followed by ${entries[i].r.toString()}`
      );
    }
  }
  for (let j = 1; j < summary.incompleteRadii.length; j += 1) {
    if (summary.incompleteRadii[j] <= summary.incompleteRadii[j - 1]) {
      throw new RangeInvariantError(
        'RC-INV-04',
        `incompleteRadii not strictly ascending at position ${j.toString()}: ${summary.incompleteRadii[j - 1].toString()} followed by ${summary.incompleteRadii[j].toString()}`
      );
    }
  }

  // RC-INV-01 (Part 2): Exact interval coverage r === rFrom + i
  for (let i = 0; i < entries.length; i += 1) {
    const expectedR = rFrom + BigInt(i);
    if (entries[i].r !== expectedR) {
      throw new RangeInvariantError(
        'RC-INV-01',
        `entries[${i.toString()}].r=${entries[i].r.toString()} !== expected ${expectedR.toString()}`
      );
    }
  }

  // RC-INV-03 (Per-entry parity + CP-INV-01..08): No hidden INCOMPLETE entries
  const actualIncompleteRadii: bigint[] = [];
  const entriesByR = new Map<bigint, RangeCatalogEntry>();

  for (const entry of entries) {
    verifyClassPassportInvariants(entry.passport);

    const expectedComplete = entry.passport.status === 'COMPLETE';
    if (
      entry.isComplete !== expectedComplete ||
      entry.passport.isComplete !== expectedComplete ||
      entry.r !== entry.passport.r ||
      entry.classId !== entry.passport.classId ||
      entry.certificationStatus !== entry.passport.certificationStatus
    ) {
      throw new RangeInvariantError(
        'RC-INV-03',
        `entry metadata disagrees with passport for r=${entry.r.toString()}`
      );
    }

    if (!expectedComplete) {
      if (
        entry.passport.profile !== null ||
        (entry.completenessReason !== 'INCOMPLETE_FACTORIZATION' &&
          entry.completenessReason !== 'INCOMPLETE_DIVISOR_ENUMERATION' &&
          entry.completenessReason !== 'INCOMPLETE_CLASSIFICATION')
      ) {
        throw new RangeInvariantError(
          'RC-INV-03',
          `incomplete entry r=${entry.r.toString()} has invalid profile or completenessReason="${entry.completenessReason}"`
        );
      }
      actualIncompleteRadii.push(entry.r);
    } else {
      const expectedReason: RangeEntryCompletenessReason =
        entry.certificationStatus === 'PROBABLE_COMPLETE'
          ? 'COMPLETE_PROBABLE'
          : 'COMPLETE_PROVEN';
      if (entry.completenessReason !== expectedReason) {
        throw new RangeInvariantError(
          'RC-INV-03',
          `complete entry r=${entry.r.toString()} has completenessReason="${entry.completenessReason}", expected "${expectedReason}"`
        );
      }
    }

    entriesByR.set(entry.r, entry);
  }

  // RC-INV-02: Count & certification partition consistency
  let actualComplete = 0n;
  let actualIncomplete = 0n;
  let actualProven = 0n;
  let actualProbable = 0n;

  for (const entry of entries) {
    if (entry.isComplete) {
      actualComplete += 1n;
      if (entry.certificationStatus === 'PROBABLE_COMPLETE') {
        actualProbable += 1n;
      } else if (entry.certificationStatus === 'PROVEN_COMPLETE') {
        actualProven += 1n;
      } else {
        throw new RangeInvariantError(
          'RC-INV-02',
          `complete entry r=${entry.r.toString()} has invalid certificationStatus="${entry.certificationStatus}"`
        );
      }
    } else {
      actualIncomplete += 1n;
    }
  }

  if (
    summary.completeCount !== actualComplete ||
    summary.incompleteCount !== actualIncomplete ||
    summary.provenCompleteCount !== actualProven ||
    summary.probableCompleteCount !== actualProbable ||
    summary.completeCount + summary.incompleteCount !== summary.processedCount ||
    summary.provenCompleteCount + summary.probableCompleteCount !== summary.completeCount
  ) {
    throw new RangeInvariantError(
      'RC-INV-02',
      `summary count partition mismatch (complete=${summary.completeCount.toString()}/${actualComplete.toString()}, incomplete=${summary.incompleteCount.toString()}/${actualIncomplete.toString()}, proven=${summary.provenCompleteCount.toString()}/${actualProven.toString()}, probable=${summary.probableCompleteCount.toString()}/${actualProbable.toString()})`
    );
  }

  const expectedRangeComplete =
    summary.incompleteCount === 0n && summary.processedCount === summary.requestedCount;
  if (summary.isRangeComplete !== expectedRangeComplete) {
    throw new RangeInvariantError(
      'RC-INV-02',
      `isRangeComplete=${String(summary.isRangeComplete)} !== expected ${String(expectedRangeComplete)}`
    );
  }

  // RC-INV-03 (Part 2): Incomplete radii exact match using pure BigInt
  if (BigInt(summary.incompleteRadii.length) !== summary.incompleteCount) {
    throw new RangeInvariantError(
      'RC-INV-03',
      `incompleteRadii.length=${BigInt(summary.incompleteRadii.length).toString()} !== incompleteCount=${summary.incompleteCount.toString()}`
    );
  }
  for (let j = 0; j < actualIncompleteRadii.length; j += 1) {
    if (summary.incompleteRadii[j] !== actualIncompleteRadii[j]) {
      throw new RangeInvariantError(
        'RC-INV-03',
        `incompleteRadii[${j.toString()}]=${String(summary.incompleteRadii[j])} !== expected ${actualIncompleteRadii[j].toString()}`
      );
    }
  }

  // RC-INV-05: Summary nullability & aggregate consistency
  if (!summary.isRangeComplete) {
    if (
      summary.rangeTotalTriplesCount !== null ||
      summary.rangeTotalPrimitiveTriplesCount !== null
    ) {
      throw new RangeInvariantError(
        'RC-INV-05',
        'incomplete range must have rangeTotalTriplesCount=null and rangeTotalPrimitiveTriplesCount=null'
      );
    }
  }

  const expectedSubset = computeCompleteSubsetMetrics(entries);
  if (summary.completeCount === 0n) {
    if (summary.completeSubsetMetrics !== null || expectedSubset !== null) {
      throw new RangeInvariantError(
        'RC-INV-05',
        'completeCount === 0n requires completeSubsetMetrics === null'
      );
    }
  } else {
    const actualSubset = summary.completeSubsetMetrics;
    if (actualSubset === null || expectedSubset === null) {
      throw new RangeInvariantError(
        'RC-INV-05',
        'completeCount > 0n requires non-null completeSubsetMetrics'
      );
    }

    if (
      actualSubset.classCount !== expectedSubset.classCount ||
      actualSubset.totalTriplesCount !== expectedSubset.totalTriplesCount ||
      actualSubset.totalPrimitiveTriplesCount !== expectedSubset.totalPrimitiveTriplesCount ||
      actualSubset.sub5rCompressionClassesCount !== expectedSubset.sub5rCompressionClassesCount
    ) {
      throw new RangeInvariantError(
        'RC-INV-05',
        'completeSubsetMetrics aggregate totals do not match COMPLETE entries'
      );
    }
    assertMinCMinRatioEqual(
      actualSubset.minCMinRatio,
      expectedSubset.minCMinRatio,
      'completeSubsetMetrics'
    );

    if (
      BigInt(actualSubset.omegaStarDistribution.length) !==
      BigInt(expectedSubset.omegaStarDistribution.length)
    ) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `omegaStarDistribution length mismatch: got ${BigInt(actualSubset.omegaStarDistribution.length).toString()}, expected ${BigInt(expectedSubset.omegaStarDistribution.length).toString()}`
      );
    }
    for (let g = 0; g < expectedSubset.omegaStarDistribution.length; g += 1) {
      const actGroup = actualSubset.omegaStarDistribution[g];
      const expGroup = expectedSubset.omegaStarDistribution[g];
      if (
        actGroup.omegaStar !== expGroup.omegaStar ||
        actGroup.classCount !== expGroup.classCount ||
        actGroup.totalTriplesCount !== expGroup.totalTriplesCount ||
        actGroup.primitiveTriplesCount !== expGroup.primitiveTriplesCount ||
        actGroup.sub5rCompressionCount !== expGroup.sub5rCompressionCount
      ) {
        throw new RangeInvariantError(
          'RC-INV-05',
          `omegaStarDistribution[${g.toString()}] count mismatch`
        );
      }
      assertMinCMinRatioEqual(
        actGroup.minCMinRatio,
        expGroup.minCMinRatio,
        `omegaStar=${expGroup.omegaStar.toString()}`
      );
      assertZoneHistogramEqual(
        actGroup.zoneHistogramAll,
        expGroup.zoneHistogramAll,
        `omegaStar=${expGroup.omegaStar.toString()} all`
      );
      assertZoneHistogramEqual(
        actGroup.zoneHistogramPrim,
        expGroup.zoneHistogramPrim,
        `omegaStar=${expGroup.omegaStar.toString()} prim`
      );
    }

    if (summary.isRangeComplete) {
      if (
        summary.rangeTotalTriplesCount !== expectedSubset.totalTriplesCount ||
        summary.rangeTotalPrimitiveTriplesCount !== expectedSubset.totalPrimitiveTriplesCount
      ) {
        throw new RangeInvariantError(
          'RC-INV-05',
          'complete range totals disagree with summed COMPLETE entries'
        );
      }
    }
  }

  if (BigInt(summary.diagnostics.length) !== summary.diagnosticCount) {
    throw new RangeInvariantError(
      'RC-INV-05',
      `diagnosticCount=${summary.diagnosticCount.toString()} !== diagnostics.length=${BigInt(summary.diagnostics.length).toString()}`
    );
  }

  const seenDiagPairs = new Set<string>();
  for (const diag of summary.diagnostics) {
    if (
      (diag.source !== 'M2' && diag.source !== 'M3' && diag.source !== 'M5-S1') ||
      typeof diag.message !== 'string' ||
      diag.message.length === 0
    ) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `invalid diagnostic record for r=${String(diag.r)}`
      );
    }
    const matchingEntry = entriesByR.get(diag.r);
    if (!matchingEntry || diag.classId !== matchingEntry.classId) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `diagnostic r=${String(diag.r)} (${diag.classId}) does not match any catalog entry`
      );
    }
    const dedupeKey = `${diag.r.toString()}\u0000${diag.message}`;
    if (seenDiagPairs.has(dedupeKey)) {
      throw new RangeInvariantError(
        'RC-INV-05',
        `duplicate diagnostic message for r=${diag.r.toString()}`
      );
    }
    seenDiagPairs.add(dedupeKey);
  }

  // RC-INV-06: Deep recursive immutability across entire catalog object graph
  verifyDeeplyFrozen(catalog, new Set<object>(), 'catalog');
}
