/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { classifyRadius, classifyTriple } from '../core/classification/index.ts';
import {
  buildClassProfileFacet,
  computeBerggrenFacetsForClass,
  computeSpornFacetsForClass,
} from '../core/facets/index.ts';
import { analyzeRadiusNumberTheory } from '../core/factorization/index.ts';
import { buildClassPassport, type ClassPassportResult } from '../core/passports/index.ts';
import { tgpFromM3Triple } from '../tgp/adapters/index.ts';
import type { TgpDiscreteClassification } from '../tgp/types.ts';
import { tryParsePositiveExactBigInt } from './exactHelpers.ts';
import type {
  TpeClassificationResult,
  TriangleGeometryModel,
  TriangleSolution,
} from './types.ts';

const MAX_FULL_CLASS_CONTEXT_RADIUS = 100000n;

function classifyExactBigInts(
  aBig: bigint,
  bBig: bigint,
  cBig: bigint,
  rBig: bigint
): TpeClassificationResult {
  if (aBig * aBig + bBig * bBig !== cBig * cBig) {
    return {
      status: 'NOT_APPLICABLE',
      reason: 'Integer triple does not satisfy exact Pythagorean identity A^2 + B^2 = C^2.',
      classification: null,
    };
  }
  if (2n * rBig !== aBig + bBig - cBig) {
    return {
      status: 'NOT_APPLICABLE',
      reason: 'Inradius does not satisfy exact integer identity 2r = A + B - C.',
      classification: null,
    };
  }

  const leg1 = aBig < bBig ? aBig : bBig;
  const leg2 = aBig < bBig ? bBig : aBig;
  const x = leg1 - 2n * rBig;
  const y = leg2 - 2n * rBig;

  if (x <= 0n || y <= 0n || x * y !== 2n * rBig * rBig) {
    return {
      status: 'NOT_APPLICABLE',
      reason: 'Hyperbola shift invariant xy = 2r^2 is not satisfied in positive integers.',
      classification: null,
    };
  }

  // O(log r) direct triple classification (safe even for arbitrary >2^53 BigInt triples)
  const triple = classifyTriple(rBig, x, y);

  let classPassport: ClassPassportResult | undefined;
  if (rBig <= MAX_FULL_CLASS_CONTEXT_RADIUS) {
    const nt = analyzeRadiusNumberTheory(rBig);
    const cls = classifyRadius(rBig);
    const spornFacets = computeSpornFacetsForClass(cls);
    const berggrenFacets = computeBerggrenFacetsForClass(cls);
    const profile = buildClassProfileFacet(cls, spornFacets, berggrenFacets);
    classPassport = buildClassPassport({
      numberTheory: nt,
      classification: cls,
      profile,
    });
  }

  const adaptedPassport = tgpFromM3Triple(triple, {
    classPassport,
    enrichMissingFacets: true,
  });

  return {
    status: 'APPLICABLE',
    reason: classPassport
      ? `Exact integer Pythagorean triple belongs to M1-M5 class ${triple.classId} (full class context attached).`
      : `Exact integer Pythagorean triple classified via M3 triple identity ${triple.classId} (r > ${MAX_FULL_CLASS_CONTEXT_RADIUS.toString()}: class-wide factorization skipped).`,
    classification: adaptedPassport.classification,
  };
}

/**
 * Classifies a TriangleSolution or TriangleGeometryModel using the frozen M1-M5
 * discrete Pythagorean classification engine strictly when mathematical conditions hold.
 * Never assigns a fabricated class to continuous/real/unverified triangles.
 */
export function classifyTriangle(
  target: TriangleSolution | TriangleGeometryModel
): TpeClassificationResult {
  if (!target.isExact) {
    return {
      status: 'NOT_APPLICABLE',
      reason:
        'M1-M5 discrete classification applies strictly to exact positive integer Pythagorean triples. This triangle is in CONTINUOUS/APPROXIMATE mode.',
      classification: null,
    };
  }

  // Extract pure BigInt values without touching float64 Number()
  let aBig: bigint | null = null;
  let bBig: bigint | null = null;
  let cBig: bigint | null = null;
  let rBig: bigint | null = null;

  if ('exactValues' in target && target.exactValues) {
    aBig = tryParsePositiveExactBigInt(target.exactValues.A);
    bBig = tryParsePositiveExactBigInt(target.exactValues.B);
    cBig = tryParsePositiveExactBigInt(target.exactValues.C);
    rBig = tryParsePositiveExactBigInt(target.exactValues.r);
  } else if ('a' in target) {
    aBig = tryParsePositiveExactBigInt(target.a);
    bBig = tryParsePositiveExactBigInt(target.b);
    cBig = tryParsePositiveExactBigInt(target.c);
    rBig = tryParsePositiveExactBigInt(target.incircle.r);
  }

  if (aBig === null || bBig === null || cBig === null || rBig === null) {
    return {
      status: 'NOT_APPLICABLE',
      reason: 'Sides or inradius are not positive exact integers.',
      classification: null,
    };
  }

  try {
    return classifyExactBigInts(aBig, bBig, cBig, rBig);
  } catch (err) {
    return {
      status: 'NOT_APPLICABLE',
      reason: err instanceof Error ? err.message : 'M1-M5 classification failed applicability checks.',
      classification: null,
    };
  }
}

/**
 * Backward-compatible helper returning raw TgpDiscreteClassification | null.
 */
export function tryBuildM1M5Classification(model: TriangleGeometryModel): TgpDiscreteClassification | null {
  return classifyTriangle(model).classification;
}
