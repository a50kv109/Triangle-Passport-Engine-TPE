/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createRational,
  eqRational,
  InvalidBigIntInputError,
} from '../../core/exact/index.ts';
import {
  analyzeRadiusNumberTheory,
  InvalidFactorizationInputError,
} from '../../core/factorization/index.ts';
import { classifyRadius } from '../../core/classification/index.ts';
import {
  buildClassProfileFacet,
  computeBerggrenFacetsForClass,
  computeSpornFacetsForClass,
} from '../../core/facets/index.ts';
import {
  ALL_MATRIX_COLUMN_GROUPS,
  buildClassPassport,
  buildFullClassMatrix,
  buildRangeCatalog,
  createLazyClassMatrix,
  IncompleteRangeClassError,
  InvalidRangeError,
  RangeCatalogError,
  RangeInvariantError,
  resolveEuclideanParameters,
  verifyClassPassportInvariants,
  verifyPassportMatrixAlignment,
  verifyRangeCatalogInvariants,
  type RangeCatalogEntry,
  type RangeCatalogResult,
} from '../../core/passports/index.ts';

console.log('Running M5-S3 RangeCatalog & Barrel Export Test Suite...\n');

// ============================================================================
// NEG-11: Static Isolation & Boundary Scan
// ============================================================================
const passportsDir = path.resolve(process.cwd(), 'src/core/passports');
const passportFiles = fs.readdirSync(passportsDir).filter((f) => f.endsWith('.ts'));

assert.ok(passportFiles.includes('rangeCatalog.ts'), 'Expected rangeCatalog.ts in src/core/passports');
assert.ok(passportFiles.includes('index.ts'), 'Expected index.ts barrel export in src/core/passports');

const rangeCatalogRaw = fs.readFileSync(path.join(passportsDir, 'rangeCatalog.ts'), 'utf8');
const rangeCatalogCodeOnly = rangeCatalogRaw
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '');

assert.ok(!/\bMath\./.test(rangeCatalogCodeOnly), 'Forbidden Math.* usage found in rangeCatalog.ts');
assert.ok(!/\bNumber\s*\(/.test(rangeCatalogCodeOnly), 'Forbidden Number() conversion found in rangeCatalog.ts');
assert.ok(!/\bparseFloat\s*\(|\bparseInt\s*\(/.test(rangeCatalogCodeOnly), 'Forbidden parseFloat/parseInt found in rangeCatalog.ts');
assert.ok(!/\bFloat64/.test(rangeCatalogCodeOnly), 'Forbidden Float64 usage found in rangeCatalog.ts');
assert.ok(!/from\s+['"]react['"]/.test(rangeCatalogCodeOnly), 'Forbidden React dependency found in rangeCatalog.ts');
assert.ok(!/\bTRANSVERSAL\b|\bcommonLegPrimA\b|\bcommonHypPrimC\b/.test(rangeCatalogCodeOnly), 'Forbidden TRANSVERSAL reference in rangeCatalog.ts');
assert.ok(!/\bPrice\b/.test(rangeCatalogCodeOnly), 'Forbidden Price reference in rangeCatalog.ts');
assert.ok(
  !/classMatrix|buildFullClassMatrix|createLazyClassMatrix/i.test(rangeCatalogCodeOnly),
  'rangeCatalog.ts must not import or invoke ClassMatrix'
);

console.log('✓ NEG-11: Static isolation, zero float64/Number(), and zero ClassMatrix coupling verified.');

// ============================================================================
// Golden Interval 1: r = 1..30 (174 total / 61 primitive)
// ============================================================================
const cat1To30 = buildRangeCatalog({ rFrom: 1n, rTo: 30n });
verifyRangeCatalogInvariants(cat1To30);

assert.equal(cat1To30.specVersion, '0.1');
assert.equal(cat1To30.incompletePolicy, 'PRESERVE_AND_CONTINUE');
assert.equal(cat1To30.summary.rFrom, 1n);
assert.equal(cat1To30.summary.rTo, 30n);
assert.equal(cat1To30.summary.requestedCount, 30n);
assert.equal(cat1To30.summary.processedCount, 30n);
assert.equal(cat1To30.summary.completeCount, 30n);
assert.equal(cat1To30.summary.incompleteCount, 0n);
assert.equal(cat1To30.summary.provenCompleteCount, 30n);
assert.equal(cat1To30.summary.probableCompleteCount, 0n);
assert.equal(cat1To30.summary.isRangeComplete, true);
assert.deepEqual(cat1To30.summary.incompleteRadii, []);
assert.equal(cat1To30.summary.rangeTotalTriplesCount, 174n);
assert.equal(cat1To30.summary.rangeTotalPrimitiveTriplesCount, 61n);
assert.ok(cat1To30.summary.completeSubsetMetrics !== null);
assert.equal(cat1To30.summary.completeSubsetMetrics.totalTriplesCount, 174n);
assert.equal(cat1To30.summary.completeSubsetMetrics.totalPrimitiveTriplesCount, 61n);

// Spot-check r = 1n, 6n, 30n
const entry1 = cat1To30.entries[0];
const entry6 = cat1To30.entries[5];
const entry30 = cat1To30.entries[29];
assert.equal(entry1.r, 1n);
assert.equal(entry1.passport.numberTheory.N, 1n);
assert.equal(entry1.passport.numberTheory.T, 1n);
assert.equal(entry6.r, 6n);
assert.equal(entry6.passport.numberTheory.N, 6n);
assert.equal(entry6.passport.numberTheory.T, 2n);
assert.equal(entry30.r, 30n);
assert.equal(entry30.passport.numberTheory.N, 18n);
assert.equal(entry30.passport.numberTheory.T, 4n);

console.log('✓ Golden r = 1..30 verified: 174 total / 61 primitive.');

// ============================================================================
// Golden Interval 2: r = 1..120 (1098 total / 311 primitive) + Runtime + Experimental omegaStar
// ============================================================================
const t0 = performance.now();
const cat1To120 = buildRangeCatalog({ rFrom: 1n, rTo: 120n });
const elapsedMs120 = performance.now() - t0;
verifyRangeCatalogInvariants(cat1To120);

assert.equal(cat1To120.summary.requestedCount, 120n);
assert.equal(cat1To120.summary.processedCount, 120n);
assert.equal(cat1To120.summary.completeCount, 120n);
assert.equal(cat1To120.summary.incompleteCount, 0n);
assert.equal(cat1To120.summary.isRangeComplete, true);
assert.equal(cat1To120.summary.rangeTotalTriplesCount, 1098n);
assert.equal(cat1To120.summary.rangeTotalPrimitiveTriplesCount, 311n);

const metrics120 = cat1To120.summary.completeSubsetMetrics!;
assert.equal(metrics120.classCount, 120n);
assert.equal(metrics120.totalTriplesCount, 1098n);
assert.equal(metrics120.totalPrimitiveTriplesCount, 311n);

// Cross-check omegaStarDistribution sums & direct entry recomputation
let omegaClassSum = 0n;
let omegaNSum = 0n;
let omegaTSum = 0n;
let omegaCompSum = 0n;
for (const group of metrics120.omegaStarDistribution) {
  omegaClassSum += group.classCount;
  omegaNSum += group.totalTriplesCount;
  omegaTSum += group.primitiveTriplesCount;
  omegaCompSum += group.sub5rCompressionCount;
}
assert.equal(omegaClassSum, 120n);
assert.equal(omegaNSum, 1098n);
assert.equal(omegaTSum, 311n);
assert.equal(omegaCompSum, metrics120.sub5rCompressionClassesCount);

console.log(`✓ Golden r = 1..120 verified: 1098 total / 311 primitive (elapsed: ${elapsedMs120.toFixed(2)} ms).`);

// Diagnostic comparison against Experimental Verification Target (r = 1..120 omegaStar breakdown).
// Intentionally logged as [DIAGNOSTIC ONLY] and NOT asserted as a normative invariant or golden law.
const experimentalOmegaExpectation = [
  { omegaStar: 0n, classCount: 7n, N: 28n, T: 7n, sub5r: 0n, minRNum: 5n, minRDen: 1n },
  { omegaStar: 1n, classCount: 76n, N: 533n, T: 152n, sub5r: 19n, minRNum: 425n, minRDen: 88n },
  { omegaStar: 2n, classCount: 36n, N: 510n, T: 144n, sub5r: 21n, minRNum: 169n, minRDen: 35n },
  { omegaStar: 3n, classCount: 1n, N: 27n, T: 8n, sub5r: 1n, minRNum: 169n, minRDen: 35n },
] as const;

console.log('  [DIAGNOSTIC ONLY — Experimental Verification Target, not asserted as normative invariant] omegaStar breakdown (r = 1..120):');
for (const exp of experimentalOmegaExpectation) {
  const actual = metrics120.omegaStarDistribution.find((g) => g.omegaStar === exp.omegaStar);
  assert.ok(actual !== undefined, `Missing omegaStar=${exp.omegaStar.toString()} in 1..120`);
  const expMin = createRational(exp.minRNum, exp.minRDen);
  const actualMinStr = actual.minCMinRatio
    ? `${actual.minCMinRatio.ratio.num.toString()}/${actual.minCMinRatio.ratio.den.toString()} (r=${actual.minCMinRatio.r.toString()})`
    : 'null';
  const matchesCounts =
    actual.classCount === exp.classCount &&
    actual.totalTriplesCount === exp.N &&
    actual.primitiveTriplesCount === exp.T &&
    actual.sub5rCompressionCount === exp.sub5r;
  const matchesMin =
    actual.minCMinRatio !== null && eqRational(actual.minCMinRatio.ratio, expMin);
  console.log(
    `    ω*=${exp.omegaStar.toString()}: actual=(classes=${actual.classCount.toString()}, N=${actual.totalTriplesCount.toString()}, T=${actual.primitiveTriplesCount.toString()}, sub5r=${actual.sub5rCompressionCount.toString()}, min=${actualMinStr}) | target=(classes=${exp.classCount.toString()}, N=${exp.N.toString()}, T=${exp.T.toString()}, sub5r=${exp.sub5r.toString()}, min=${exp.minRNum.toString()}/${exp.minRDen.toString()}) | countsMatch=${String(matchesCounts)}, minMatch=${String(matchesMin)}`
  );
}

// ============================================================================
// Golden Interval 3: Single-Radius (105..105) & Offset Interval (31..35)
// ============================================================================
const cat105 = buildRangeCatalog({ rFrom: 105n, rTo: 105n });
verifyRangeCatalogInvariants(cat105);
assert.equal(cat105.summary.requestedCount, 1n);
assert.equal(cat105.summary.rangeTotalTriplesCount, 27n);
assert.equal(cat105.summary.rangeTotalPrimitiveTriplesCount, 8n);

const cat31To35 = buildRangeCatalog({ rFrom: 31n, rTo: 35n });
verifyRangeCatalogInvariants(cat31To35);
assert.equal(cat31To35.summary.requestedCount, 5n);
assert.equal(cat31To35.entries[0].r, 31n);
assert.equal(cat31To35.entries[4].r, 35n);

console.log('✓ Single-radius (105..105) and offset interval (31..35) verified.');

// ============================================================================
// NEG-01 & NEG-02: Invalid Range & Policy Bounds
// ============================================================================
for (const badInput of [
  null,
  undefined,
  [],
  { rFrom: 0n, rTo: 5n },
  { rFrom: -5n, rTo: 5n },
  { rFrom: 1 as unknown as bigint, rTo: 5n },
  { rFrom: 1n, rTo: 5 as unknown as bigint },
  { rFrom: 10n, rTo: 5n },
  { rFrom: 1n, rTo: 3n, incompletePolicy: 'SKIP_SILENTLY' as unknown as 'FAIL_FAST' },
]) {
  assert.throws(
    () => buildRangeCatalog(badInput as never),
    (err: unknown) => err instanceof InvalidRangeError && err instanceof RangeCatalogError && err.code === 'INVALID_RANGE'
  );
}
console.log('✓ NEG-01 & NEG-02: InvalidRangeError assertions passed.');

// ============================================================================
// NEG-03: Split FactorizationOptions Validation Paths (Issue 3)
// ============================================================================
// NEG-03a: per-call options throw immediately on rFrom = 1n
for (const perCallBadOpts of [
  { maxPollardIterations: -1n },
  { trialDivisionLimit: 0n },
  { maxDurationMs: -1n },
]) {
  assert.throws(
    () => buildRangeCatalog({ rFrom: 1n, rTo: 2n, factorizationOptions: perCallBadOpts }),
    InvalidFactorizationInputError
  );
}
assert.throws(
  () => buildRangeCatalog({ rFrom: 1n, rTo: 2n, factorizationOptions: { maxDivisorEnumerationCount: 0n } }),
  InvalidBigIntInputError
);

// NEG-03b: primality-stage options validated only when certifyPrimality() is reached
for (const primStageBadOpts of [
  { deterministicMillerRabinMax: 0n, trialDivisionLimit: 2n },
  { trialDivisionProofMaxN: 0n, trialDivisionLimit: 2n },
  { probablePrimeRounds: 0n, trialDivisionLimit: 2n },
]) {
  assert.throws(
    () => buildRangeCatalog({ rFrom: 5n, rTo: 7n, factorizationOptions: primStageBadOpts }),
    InvalidBigIntInputError
  );
}

// Verify r = 1n..4n with default trialDivisionLimit = 100_000n does NOT enter certifyPrimality()
const catSmooth1To4 = buildRangeCatalog({
  rFrom: 1n,
  rTo: 4n,
  factorizationOptions: {
    trialDivisionLimit: 100_000n,
    deterministicMillerRabinMax: 0n,
    trialDivisionProofMaxN: 0n,
    probablePrimeRounds: 0n,
  },
});
verifyRangeCatalogInvariants(catSmooth1To4);
assert.equal(catSmooth1To4.summary.isRangeComplete, true);

console.log('✓ NEG-03 (NEG-03a & NEG-03b): Two-stage M2 FactorizationOptions validation paths verified.');

// ============================================================================
// NEG-04, NEG-05, NEG-06, NEG-07, NEG-08: INCOMPLETE & PROBABLE_COMPLETE Policies
// ============================================================================
// NEG-04: Divisor enumeration limit on r = 1..6 (r=6 has tau(72) = 12 > 6)
const catDivIncomplete = buildRangeCatalog({
  rFrom: 1n,
  rTo: 6n,
  factorizationOptions: { maxDivisorEnumerationCount: 6n },
});
verifyRangeCatalogInvariants(catDivIncomplete);
assert.equal(catDivIncomplete.summary.processedCount, 6n);
assert.equal(catDivIncomplete.summary.completeCount, 5n);
assert.equal(catDivIncomplete.summary.incompleteCount, 1n);
assert.equal(catDivIncomplete.summary.isRangeComplete, false);
assert.deepEqual(catDivIncomplete.summary.incompleteRadii, [6n]);
assert.equal(catDivIncomplete.entries[5].passport.status, 'INCOMPLETE');
assert.equal(catDivIncomplete.entries[5].completenessReason, 'INCOMPLETE_DIVISOR_ENUMERATION');
assert.equal(catDivIncomplete.summary.rangeTotalTriplesCount, null);
assert.equal(catDivIncomplete.summary.rangeTotalPrimitiveTriplesCount, null);
assert.ok(catDivIncomplete.summary.completeSubsetMetrics !== null);
assert.equal(catDivIncomplete.summary.completeSubsetMetrics.classCount, 5n);
assert.ok(
  catDivIncomplete.summary.diagnostics.some(
    (d) => d.r === 6n && d.source === 'M2' && d.message.includes('COMBINATORIAL_LIMIT_EXCEEDED')
  )
);

// NEG-05: Factorization limit on r = 10402..10404
// 10403 = 101 * 103 has no prime factors <= 97 (PROBABLE_PRIME_FIXED_BASES) and exceeds trialDivisionProofMaxN = 100n,
// so certifyPrimality returns MILLER_RABIN_WITNESS and maxPollardIterations = 0n triggers POLLARD_ITERATION_LIMIT_REACHED.
const catFactIncomplete = buildRangeCatalog({
  rFrom: 10402n,
  rTo: 10404n,
  factorizationOptions: {
    trialDivisionLimit: 2n,
    trialDivisionProofMaxN: 100n,
    maxPollardIterations: 0n,
  },
});
verifyRangeCatalogInvariants(catFactIncomplete);
assert.equal(catFactIncomplete.summary.processedCount, 3n);
assert.equal(catFactIncomplete.summary.completeCount, 2n);
assert.equal(catFactIncomplete.summary.incompleteCount, 1n);
assert.equal(catFactIncomplete.summary.isRangeComplete, false);
assert.deepEqual(catFactIncomplete.summary.incompleteRadii, [10403n]);
assert.equal(catFactIncomplete.summary.rangeTotalTriplesCount, null);
assert.equal(catFactIncomplete.summary.rangeTotalPrimitiveTriplesCount, null);
assert.ok(catFactIncomplete.summary.completeSubsetMetrics !== null);
assert.equal(catFactIncomplete.summary.completeSubsetMetrics.classCount, 2n);
const entry10403 = catFactIncomplete.entries.find((e) => e.r === 10403n)!;
assert.equal(entry10403.completenessReason, 'INCOMPLETE_FACTORIZATION');
assert.equal(entry10403.passport.status, 'INCOMPLETE');
assert.equal(entry10403.passport.numberTheory.twoExponent, 0n);
assert.equal(entry10403.passport.numberTheory.N, null);
assert.ok(
  entry10403.passport.warnings.some((w) => w.includes('POLLARD_ITERATION_LIMIT_REACHED')) &&
    entry10403.passport.warnings.some((w) => w.includes('INCOMPLETE_FACTORIZATION'))
);

// NEG-06: FAIL_FAST throws IncompleteRangeClassError without returning partial catalog
assert.throws(
  () =>
    buildRangeCatalog({
      rFrom: 1n,
      rTo: 6n,
      factorizationOptions: { maxDivisorEnumerationCount: 6n },
      incompletePolicy: 'FAIL_FAST',
    }),
  (err: unknown) =>
    err instanceof IncompleteRangeClassError &&
    err.code === 'INCOMPLETE_RANGE_CLASS' &&
    err.r === 6n &&
    err.completenessReason === 'INCOMPLETE_DIVISOR_ENUMERATION'
);

// NEG-07: PROBABLE_COMPLETE separation on r = 100..103 with trialDivisionLimit: 2n
const catProbable = buildRangeCatalog({
  rFrom: 100n,
  rTo: 103n,
  factorizationOptions: {
    trialDivisionLimit: 2n,
    deterministicMillerRabinMax: 10n,
    trialDivisionProofMaxN: 10n,
  },
});
verifyRangeCatalogInvariants(catProbable);
assert.equal(catProbable.summary.isRangeComplete, true);
assert.equal(catProbable.summary.completeCount, 4n);
assert.equal(catProbable.summary.provenCompleteCount, 2n);
assert.equal(catProbable.summary.probableCompleteCount, 2n);
assert.equal(catProbable.entries[0].completenessReason, 'COMPLETE_PROVEN'); // 100 = 2^2 * 5^2
assert.equal(catProbable.entries[1].completenessReason, 'COMPLETE_PROBABLE'); // 101 > 97
assert.equal(catProbable.entries[2].completenessReason, 'COMPLETE_PROVEN'); // 102 = 2 * 3 * 17
assert.equal(catProbable.entries[3].completenessReason, 'COMPLETE_PROBABLE'); // 103 > 97
assert.equal(catProbable.entries[1].isComplete, true);
assert.equal(catProbable.entries[3].isComplete, true);
assert.ok(
  catProbable.summary.diagnostics.some(
    (d) => d.r === 101n && d.source === 'M2' && d.message.includes('PROBABLE_PRIME_USED')
  )
);

// NEG-08: All-incomplete range (r = 2..3 with maxDivisorEnumerationCount: 1n)
const catAllIncomplete = buildRangeCatalog({
  rFrom: 2n,
  rTo: 3n,
  factorizationOptions: { maxDivisorEnumerationCount: 1n },
});
verifyRangeCatalogInvariants(catAllIncomplete);
assert.equal(catAllIncomplete.summary.completeCount, 0n);
assert.equal(catAllIncomplete.summary.incompleteCount, 2n);
assert.equal(catAllIncomplete.summary.isRangeComplete, false);
assert.equal(catAllIncomplete.summary.completeSubsetMetrics, null);
assert.equal(catAllIncomplete.summary.rangeTotalTriplesCount, null);
assert.equal(catAllIncomplete.summary.rangeTotalPrimitiveTriplesCount, null);

console.log('✓ NEG-04..NEG-08: INCOMPLETE preservation, FAIL_FAST, PROBABLE_COMPLETE (100..103), and all-incomplete verified.');

// ============================================================================
// NEG-09: Structural & Deep-Freeze Mutation Tests for RC-INV-01..06
// ============================================================================
function cloneAndFreezeExcept(
  node: unknown,
  unfrozenPath: string,
  currentPath = 'catalog'
): unknown {
  if (typeof node !== 'object' || node === null) {
    return node;
  }
  if (Array.isArray(node)) {
    const arr = node.map((item, idx) =>
      cloneAndFreezeExcept(item, unfrozenPath, `${currentPath}[${idx.toString()}]`)
    );
    return currentPath === unfrozenPath ? arr : Object.freeze(arr);
  }
  const obj: Record<string, unknown> = {};
  for (const key of Object.keys(node)) {
    obj[key] = cloneAndFreezeExcept(
      (node as Record<string, unknown>)[key],
      unfrozenPath,
      `${currentPath}.${key}`
    );
  }
  return currentPath === unfrozenPath ? obj : Object.freeze(obj);
}

function deepFreezeForTest(node: unknown, visited = new Set<object>()): void {
  if (typeof node !== 'object' || node === null || visited.has(node)) {
    return;
  }
  visited.add(node);
  if (Array.isArray(node)) {
    for (const item of node) deepFreezeForTest(item, visited);
  } else {
    for (const key of Object.keys(node)) {
      deepFreezeForTest((node as Record<string, unknown>)[key], visited);
    }
  }
  if (!Object.isFrozen(node)) Object.freeze(node);
}

function assertInvariantFails(mutated: RangeCatalogResult, expectedInv: string): void {
  assert.throws(
    () => verifyRangeCatalogInvariants(mutated),
    (err: unknown) =>
      err instanceof RangeInvariantError &&
      err.code === 'INVARIANT_VIOLATION' &&
      err.message.includes(expectedInv),
    `Expected RangeInvariantError containing ${expectedInv}`
  );
}

const baseCat = buildRangeCatalog({ rFrom: 1n, rTo: 4n });

// RC-INV-01: dropped entry / altered requestedCount / shifted index
{
  const dropped = cloneAndFreezeExcept(baseCat, '') as RangeCatalogResult;
  const mutDropped: RangeCatalogResult = {
    ...dropped,
    entries: Object.freeze([dropped.entries[0], dropped.entries[2], dropped.entries[3]]),
  };
  deepFreezeForTest(mutDropped);
  assertInvariantFails(mutDropped, 'RC-INV-01');

  const badReq: RangeCatalogResult = {
    ...baseCat,
    summary: { ...baseCat.summary, requestedCount: 5n },
  };
  deepFreezeForTest(badReq);
  assertInvariantFails(badReq, 'RC-INV-01');

  const shiftedIdx: RangeCatalogResult = {
    ...baseCat,
    entries: Object.freeze(
      baseCat.entries.map((e, i) => ({ ...e, index: BigInt(i + 1) }))
    ),
  };
  deepFreezeForTest(shiftedIdx);
  assertInvariantFails(shiftedIdx, 'RC-INV-01');
}

// RC-INV-02: tampered counts / isRangeComplete=true when incompleteCount > 0n
{
  const badCompleteCount: RangeCatalogResult = {
    ...baseCat,
    summary: { ...baseCat.summary, completeCount: 3n },
  };
  deepFreezeForTest(badCompleteCount);
  assertInvariantFails(badCompleteCount, 'RC-INV-02');

  const badFlag: RangeCatalogResult = {
    ...catDivIncomplete,
    summary: { ...catDivIncomplete.summary, isRangeComplete: true },
  };
  deepFreezeForTest(badFlag);
  assertInvariantFails(badFlag, 'RC-INV-02');
}

// RC-INV-03: removed incomplete radius / flipped entry.isComplete / extra radius in incompleteRadii
{
  const hiddenIncomplete: RangeCatalogResult = {
    ...catDivIncomplete,
    summary: { ...catDivIncomplete.summary, incompleteRadii: Object.freeze([]) },
  };
  deepFreezeForTest(hiddenIncomplete);
  assertInvariantFails(hiddenIncomplete, 'RC-INV-03');

  const flippedEntry: RangeCatalogResult = {
    ...catDivIncomplete,
    entries: Object.freeze(
      catDivIncomplete.entries.map((e) =>
        e.r === 6n ? { ...e, isComplete: true } : e
      )
    ),
  };
  deepFreezeForTest(flippedEntry);
  assertInvariantFails(flippedEntry, 'RC-INV-03');
}

// RC-INV-04: swapped entries / duplicate radius in entries or incompleteRadii
{
  const swapped: RangeCatalogResult = {
    ...baseCat,
    entries: Object.freeze([
      baseCat.entries[0],
      { ...baseCat.entries[2], index: 1n },
      { ...baseCat.entries[1], index: 2n },
      baseCat.entries[3],
    ]),
  };
  deepFreezeForTest(swapped);
  assertInvariantFails(swapped, 'RC-INV-04');

  const dupEntry: RangeCatalogResult = {
    ...baseCat,
    entries: Object.freeze([
      baseCat.entries[0],
      baseCat.entries[1],
      { ...baseCat.entries[1], index: 2n },
      baseCat.entries[3],
    ]),
  };
  deepFreezeForTest(dupEntry);
  assertInvariantFails(dupEntry, 'RC-INV-04');

  const catDupInc = buildRangeCatalog({
    rFrom: 6n,
    rTo: 8n,
    factorizationOptions: { maxDivisorEnumerationCount: 6n },
  });
  const dupIncompleteRadii: RangeCatalogResult = {
    ...catDupInc,
    summary: {
      ...catDupInc.summary,
      incompleteRadii: Object.freeze([6n, 6n]),
    },
  };
  deepFreezeForTest(dupIncompleteRadii);
  assertInvariantFails(dupIncompleteRadii, 'RC-INV-04');
}

// RC-INV-05: non-null totals when incomplete / altered omegaStarDistribution zone count
{
  const nonNullIncomplete: RangeCatalogResult = {
    ...catDivIncomplete,
    summary: { ...catDivIncomplete.summary, rangeTotalTriplesCount: 99n },
  };
  deepFreezeForTest(nonNullIncomplete);
  assertInvariantFails(nonNullIncomplete, 'RC-INV-05');

  const alteredOmega: RangeCatalogResult = {
    ...baseCat,
    summary: {
      ...baseCat.summary,
      completeSubsetMetrics: {
        ...baseCat.summary.completeSubsetMetrics!,
        omegaStarDistribution: Object.freeze(
          baseCat.summary.completeSubsetMetrics!.omegaStarDistribution.map((g, idx) =>
            idx === 0
              ? {
                  ...g,
                  zoneHistogramAll: {
                    ...g.zoneHistogramAll,
                    Z1_A1: g.zoneHistogramAll.Z1_A1 + 1n,
                  },
                }
              : g
          )
        ),
      },
    },
  };
  deepFreezeForTest(alteredOmega);
  assertInvariantFails(alteredOmega, 'RC-INV-05');
}

// RC-INV-06: unfrozen nested objects at distinct depths
for (const unfrozenPath of [
  'catalog.summary.completeSubsetMetrics.omegaStarDistribution[0].zoneHistogramAll',
  'catalog.summary.completeSubsetMetrics.minCMinRatio',
  'catalog.entries[0].passport.expectedMatrixSummary',
]) {
  const unfrozen = cloneAndFreezeExcept(baseCat, unfrozenPath) as RangeCatalogResult;
  assertInvariantFails(unfrozen, 'RC-INV-06');
}
const unfrozenDiag = cloneAndFreezeExcept(
  catProbable,
  'catalog.summary.diagnostics[0]'
) as RangeCatalogResult;
assertInvariantFails(unfrozenDiag, 'RC-INV-06');

console.log('✓ NEG-09: All RC-INV-01..06 structural and deep-freeze mutation tests passed.');

// ============================================================================
// NEG-10: Deterministic Repeated Execution & Barrel Export Parity
// ============================================================================
const cat1To30Repeat = buildRangeCatalog({ rFrom: 1n, rTo: 30n });
assert.deepEqual(cat1To30Repeat.summary, cat1To30.summary);
assert.deepEqual(cat1To30Repeat.entries, cat1To30.entries);

// Barrel export smoke-check exposing S1, S2, and S3 cleanly with on-demand matrix alignment
assert.equal(ALL_MATRIX_COLUMN_GROUPS.length, 5);
const entryForAlign: RangeCatalogEntry = cat1To30.entries[5]; // r = 6n
const nt6 = analyzeRadiusNumberTheory(entryForAlign.r);
const cls6 = classifyRadius(entryForAlign.r);
const sporn6 = computeSpornFacetsForClass(cls6);
const berggren6 = computeBerggrenFacetsForClass(cls6);
const profile6 = buildClassProfileFacet(cls6, sporn6, berggren6);
const directPassport6 = buildClassPassport({
  numberTheory: nt6,
  classification: cls6,
  profile: profile6,
});
verifyClassPassportInvariants(directPassport6);
assert.deepEqual(directPassport6, entryForAlign.passport);

const lazy6 = createLazyClassMatrix(cls6);
const full6 = buildFullClassMatrix(cls6);
verifyPassportMatrixAlignment(entryForAlign.passport, lazy6);
verifyPassportMatrixAlignment(entryForAlign.passport, full6);
const euclid6 = resolveEuclideanParameters(cls6.allTriples[0]);
assert.equal(euclid6.u, 6n);
assert.equal(euclid6.v, 1n);

console.log('✓ NEG-10: Deterministic repeated execution and barrel export (S1+S2+S3) parity verified.');

console.log('\n================================================================');
console.log('ALL M5-S3 RANGE CATALOG & BARREL EXPORT TESTS PASSED!');
console.log('================================================================');
