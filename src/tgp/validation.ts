/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { evaluateContinuousInvariants } from './continuousValidation.ts';
import { computeDeterministicTgpId } from './digest.ts';
import { evaluateDiscreteInvariants } from './discreteValidation.ts';
import {
  TgpInvariantError,
  TgpValidationError,
  TgpVersionError,
} from './errors.ts';
import type {
  TgpContinuousPassport,
  TgpDiscretePassport,
  TgpInvariantCheck,
  TgpPassport,
  TgpValidationReport,
} from './types.ts';
import { checkTgpCompatibility } from './versioning.ts';

export interface VerifyTgpResult {
  readonly report: TgpValidationReport;
  readonly checks: readonly TgpInvariantCheck[];
}

export function verifyTgpPassport(passport: TgpPassport): VerifyTgpResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const compat = checkTgpCompatibility(
    passport?.metadata?.schema,
    passport?.metadata?.specVersion
  );
  if (!compat.compatible) {
    errors.push(compat.reason);
  }

  const domain = passport?.identification?.domain;
  if (domain !== 'CONTINUOUS' && domain !== 'DISCRETE') {
    errors.push(`Invalid TGP domain "${String(domain)}"; expected "CONTINUOUS" or "DISCRETE"`);
    const report: TgpValidationReport = Object.freeze({
      status: 'INVALID',
      isValid: false,
      schemaCompatible: passport?.metadata?.schema === 'tgp.triangle-geometry-passport',
      versionCompatible: compat.compatible,
      domain: 'CONTINUOUS',
      exactness: passport?.metadata?.exactness ?? 'APPROXIMATE_FLOAT64',
      errors: Object.freeze(errors),
      warnings: Object.freeze(warnings),
      invariantCount: 0,
      passedInvariantCount: 0,
    });
    return Object.freeze({ report, checks: Object.freeze([]) });
  }

  let expectedTgpId = '';
  try {
    expectedTgpId = computeDeterministicTgpId({
      domain,
      externalRef: passport.identification.externalRef ?? null,
      tolerance: passport.tolerance ?? null,
      geometry: passport.geometry,
      incircle: passport.incircle,
      classification: passport.classification ?? null,
      provenance: passport.provenance,
    });
  } catch (err) {
    errors.push(
      `Failed to compute deterministic tgpId: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const idMatches =
    expectedTgpId.length > 0 && passport.identification.tgpId === expectedTgpId;
  const inv10: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-10',
    name: 'Passport content integrity (tgpId digest)',
    passed: idMatches,
    detail: idMatches
      ? `Deterministic tgpId "${expectedTgpId}" matches passport payload`
      : `tgpId mismatch: found "${passport.identification.tgpId}", expected "${expectedTgpId}"`,
    residual: idMatches ? '0' : 'DIGEST_MISMATCH',
  });

  const evalResult =
    domain === 'CONTINUOUS'
      ? evaluateContinuousInvariants(passport as TgpContinuousPassport, inv10)
      : evaluateDiscreteInvariants(passport as TgpDiscretePassport, inv10);

  for (const err of evalResult.structuralErrors) {
    errors.push(err);
  }
  for (const chk of evalResult.checks) {
    if (!chk.passed) {
      errors.push(`[${chk.id}] ${chk.detail}`);
    }
  }

  const passedCount = evalResult.checks.filter((c) => c.passed).length;
  const isValid = compat.compatible && errors.length === 0 && passedCount === evalResult.checks.length;

  const report: TgpValidationReport = Object.freeze({
    status: isValid ? 'VALID' : 'INVALID',
    isValid,
    schemaCompatible: passport.metadata.schema === 'tgp.triangle-geometry-passport',
    versionCompatible: compat.compatible,
    domain,
    exactness: passport.metadata.exactness,
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings),
    invariantCount: evalResult.checks.length,
    passedInvariantCount: passedCount,
  });

  return Object.freeze({
    report,
    checks: evalResult.checks,
  });
}

export function assertValidTgpPassport(passport: TgpPassport): VerifyTgpResult {
  const compat = checkTgpCompatibility(
    passport?.metadata?.schema,
    passport?.metadata?.specVersion
  );
  if (!compat.compatible) {
    throw new TgpVersionError(compat.reason);
  }

  const result = verifyTgpPassport(passport);
  if (!result.report.isValid) {
    const failedInvs = result.checks.filter((c) => !c.passed);
    if (failedInvs.length > 0) {
      throw new TgpInvariantError(
        `TGP passport invariant failure (${failedInvs.map((f) => f.id).join(', ')}): ${result.report.errors[0] ?? 'unknown error'}`,
        result.report.errors
      );
    }
    throw new TgpValidationError(
      `TGP passport validation failed: ${result.report.errors[0] ?? 'unknown error'}`,
      result.report.errors
    );
  }
  return result;
}
