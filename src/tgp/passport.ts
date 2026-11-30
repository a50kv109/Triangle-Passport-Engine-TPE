/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  buildContinuousGeometryAndIncircle,
  DEFAULT_CONTINUOUS_TOLERANCE,
} from './continuousValidation.ts';
import { computeDeterministicTgpId } from './digest.ts';
import { buildDiscreteGeometryAndIncircle } from './discreteValidation.ts';
import { TgpValidationError } from './errors.ts';
import {
  exactSqrtBigInt,
  parsePositiveExactInt,
} from './exactMath.ts';
import {
  TGP_SCHEMA_ID,
  TGP_SPEC_VERSION,
  type CreateContinuousPassportInput,
  type CreateDiscretePassportInput,
  type TgpContinuousPassport,
  type TgpDiscretePassport,
  type TgpPassport,
  type TgpProvenance,
  type TgpToleranceSpec,
} from './types.ts';
import { assertValidTgpPassport, verifyTgpPassport } from './validation.ts';

export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Object.isFrozen(value)) {
    return value;
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    const prop = (value as Record<string, unknown>)[key];
    if (prop !== null && typeof prop === 'object') {
      deepFreeze(prop);
    }
  }
  return Object.freeze(value);
}

export function isContinuousPassport(
  passport: TgpPassport
): passport is TgpContinuousPassport {
  return passport.identification.domain === 'CONTINUOUS';
}

export function isDiscretePassport(
  passport: TgpPassport
): passport is TgpDiscretePassport {
  return passport.identification.domain === 'DISCRETE';
}

function normalizeProvenance(
  partial: Partial<TgpProvenance> | undefined,
  defaultMethod: TgpProvenance['constructionMethod']
): TgpProvenance {
  return Object.freeze({
    producer: partial?.producer ?? 'tgp-core',
    constructionMethod: partial?.constructionMethod ?? defaultMethod,
    sourceStandard: partial?.sourceStandard ?? `${TGP_SCHEMA_ID}@${TGP_SPEC_VERSION}`,
    sourceIds: Object.freeze([...(partial?.sourceIds ?? [])]),
    notes: partial?.notes ?? null,
  });
}

export function createContinuousTgpPassport(
  input: CreateContinuousPassportInput
): TgpContinuousPassport {
  if (
    typeof input !== 'object' ||
    input === null ||
    'classification' in (input as unknown as Record<string, unknown>)
  ) {
    throw new TgpValidationError(
      'CONTINUOUS TGP passport input cannot include a discrete classification block'
    );
  }

  const tol: TgpToleranceSpec = Object.freeze({
    absTol: input.tolerance?.absTol ?? DEFAULT_CONTINUOUS_TOLERANCE.absTol,
    relTol: input.tolerance?.relTol ?? DEFAULT_CONTINUOUS_TOLERANCE.relTol,
  });

  if (
    typeof tol.absTol !== 'number' ||
    !Number.isFinite(tol.absTol) ||
    tol.absTol <= 0 ||
    typeof tol.relTol !== 'number' ||
    !Number.isFinite(tol.relTol) ||
    tol.relTol <= 0
  ) {
    throw new TgpValidationError('Continuous tolerance absTol and relTol must be finite numbers > 0');
  }

  const { a, b } = input;
  if (
    typeof a !== 'number' ||
    !Number.isFinite(a) ||
    a <= 0 ||
    typeof b !== 'number' ||
    !Number.isFinite(b) ||
    b <= 0
  ) {
    throw new TgpValidationError('Continuous legs a and b must be finite numbers > 0');
  }

  const c = input.c !== undefined ? input.c : Math.hypot(a, b);
  if (typeof c !== 'number' || !Number.isFinite(c) || c <= 0) {
    throw new TgpValidationError('Continuous hypotenuse c must be a finite number > 0');
  }

  const r = input.r !== undefined ? input.r : (a * b) / (a + b + c);
  if (typeof r !== 'number' || !Number.isFinite(r) || r <= 0) {
    throw new TgpValidationError('Continuous inradius r must be a finite number > 0');
  }

  const { geometry, incircle } = buildContinuousGeometryAndIncircle(a, b, c, r, tol);
  const provenance = normalizeProvenance(input.provenance, 'CONTINUOUS_LEGS');
  const externalRef = input.externalRef ?? null;

  const tgpId = computeDeterministicTgpId({
    domain: 'CONTINUOUS',
    externalRef,
    tolerance: tol,
    geometry,
    incircle,
    classification: null,
    provenance,
  });

  const draft: TgpContinuousPassport = {
    metadata: {
      schema: TGP_SCHEMA_ID,
      specVersion: TGP_SPEC_VERSION,
      exactness: 'APPROXIMATE_FLOAT64',
    },
    identification: {
      tgpId,
      domain: 'CONTINUOUS',
      externalRef,
    },
    tolerance: tol,
    geometry,
    incircle,
    classification: null,
    invariants: {
      allPassed: false,
      checks: [],
    },
    provenance,
    validation: {
      status: 'INVALID',
      isValid: false,
      schemaCompatible: true,
      versionCompatible: true,
      domain: 'CONTINUOUS',
      exactness: 'APPROXIMATE_FLOAT64',
      errors: [],
      warnings: [],
      invariantCount: 0,
      passedInvariantCount: 0,
    },
  };

  const verified = verifyTgpPassport(draft);
  const finalized: TgpContinuousPassport = {
    ...draft,
    invariants: {
      allPassed: verified.checks.every((chk) => chk.passed),
      checks: verified.checks,
    },
    validation: verified.report,
  };

  assertValidTgpPassport(finalized);
  return deepFreeze(finalized);
}

export function createDiscreteTgpPassport(
  input: CreateDiscretePassportInput
): TgpDiscretePassport {
  if (typeof input !== 'object' || input === null) {
    throw new TgpValidationError('Discrete TGP passport input must be an object');
  }

  const a = parsePositiveExactInt(input.a, 'a');
  const b = parsePositiveExactInt(input.b, 'b');

  if (a >= b) {
    throw new TgpValidationError(
      `DISCRETE canonical legs require 0 < a < b, got a=${a.toString()}, b=${b.toString()}`
    );
  }

  const cSq = a * a + b * b;
  const c =
    input.c !== undefined
      ? parsePositiveExactInt(input.c, 'c')
      : (() => {
          const root = exactSqrtBigInt(cSq);
          if (root === null) {
            throw new TgpValidationError(
              `Discrete legs (a=${a.toString()}, b=${b.toString()}) do not form a Pythagorean triple (a^2 + b^2 is not a perfect square)`
            );
          }
          return root;
        })();

  if (a * a + b * b !== c * c) {
    throw new TgpValidationError(
      `Discrete sides (${a.toString()}, ${b.toString()}, ${c.toString()}) violate a^2 + b^2 = c^2`
    );
  }

  const twoR = a + b - c;
  if (twoR <= 0n || (twoR & 1n) !== 0n) {
    throw new TgpValidationError(
      `Discrete triangle (${a.toString()}, ${b.toString()}, ${c.toString()}) does not yield positive integer inradius`
    );
  }
  const derivedR = twoR / 2n;
  const r =
    input.r !== undefined
      ? parsePositiveExactInt(input.r, 'r')
      : derivedR;

  if (r !== derivedR) {
    throw new TgpValidationError(
      `Discrete inradius r=${r.toString()} does not match (a + b - c)/2 = ${derivedR.toString()}`
    );
  }

  const { geometry, incircle } = buildDiscreteGeometryAndIncircle(a, b, c, r);
  const classification = input.classification ?? null;
  const provenance = normalizeProvenance(
    input.provenance,
    classification ? 'M1_M5_ADAPTER' : 'DISCRETE_TRIPLE'
  );
  const externalRef = input.externalRef ?? null;

  const tgpId = computeDeterministicTgpId({
    domain: 'DISCRETE',
    externalRef,
    tolerance: null,
    geometry,
    incircle,
    classification,
    provenance,
  });

  const draft: TgpDiscretePassport = {
    metadata: {
      schema: TGP_SCHEMA_ID,
      specVersion: TGP_SPEC_VERSION,
      exactness: 'EXACT_INTEGER_STRING',
    },
    identification: {
      tgpId,
      domain: 'DISCRETE',
      externalRef,
    },
    tolerance: null,
    geometry,
    incircle,
    classification,
    invariants: {
      allPassed: false,
      checks: [],
    },
    provenance,
    validation: {
      status: 'INVALID',
      isValid: false,
      schemaCompatible: true,
      versionCompatible: true,
      domain: 'DISCRETE',
      exactness: 'EXACT_INTEGER_STRING',
      errors: [],
      warnings: [],
      invariantCount: 0,
      passedInvariantCount: 0,
    },
  };

  const verified = verifyTgpPassport(draft);
  const finalized: TgpDiscretePassport = {
    ...draft,
    invariants: {
      allPassed: verified.checks.every((chk) => chk.passed),
      checks: verified.checks,
    },
    validation: verified.report,
  };

  assertValidTgpPassport(finalized);
  return deepFreeze(finalized);
}
