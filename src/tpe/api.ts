/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  deserializeTgpPassport,
  serializeTgpPassport,
  verifyTgpPassport,
} from '../tgp/index.ts';
import type { SerializeTgpOptions, TgpPassport } from '../tgp/types.ts';
import { TpeValidationError } from './errors.ts';
import { isTpeTrianglePassport, verifyTrianglePassport } from './passport.ts';
import type { PassportComparisonResult, TpeTrianglePassport } from './types.ts';

export { buildCanonicalGeometry, buildIncircle } from './canonicalAdapter.ts';
export { classifyTriangle, tryBuildM1M5Classification } from './classification.ts';
export { buildGeometryModelFromSolution, buildTriangleGeometry } from './geometry.ts';
export {
  createTrianglePassport,
  isTpeTrianglePassport,
  verifyTrianglePassport,
  type TpePassportVerificationResult,
} from './passport.ts';
export {
  findTriangleFamily,
  reconstructTriangle,
  solveTriangle,
  validateTriangleConstraints,
} from './solver.ts';
export { validateTriangleGeometry } from './validation.ts';
export { deserializeTgpPassport, serializeTgpPassport, verifyTgpPassport };

export function serializePassport(
  passport: TgpPassport | TpeTrianglePassport,
  options?: SerializeTgpOptions
): string {
  if (isTpeTrianglePassport(passport)) {
    const verification = verifyTrianglePassport(passport);
    if (!verification.isValid) {
      throw new TpeValidationError(
        `Cannot serialize invalid TpeTrianglePassport: ${verification.errors.join('; ')}`
      );
    }
    return JSON.stringify(passport, null, options?.pretty ? 2 : undefined);
  }
  return serializeTgpPassport(passport, options);
}

export function deserializePassport(rawJson: string): TgpPassport | TpeTrianglePassport {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    throw new TpeValidationError('Cannot deserialize passport: input must be a non-empty JSON string');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new TpeValidationError(
      `Malformed passport JSON: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (isTpeTrianglePassport(parsed)) {
    // Verify embedded TGP 1.0 passport via strict TGP deserializer first
    deserializeTgpPassport(JSON.stringify(parsed.tgpPassport));
    const verification = verifyTrianglePassport(parsed);
    if (!verification.isValid) {
      throw new TpeValidationError(
        `Invalid TpeTrianglePassport: ${verification.errors.join('; ')}`
      );
    }
    return parsed;
  }
  return deserializeTgpPassport(rawJson);
}

export function compareTrianglePassports(
  passportA: TgpPassport | TpeTrianglePassport,
  passportB: TgpPassport | TpeTrianglePassport
): PassportComparisonResult {
  const tgpA = isTpeTrianglePassport(passportA) ? passportA.tgpPassport : passportA;
  const tgpB = isTpeTrianglePassport(passportB) ? passportB.tgpPassport : passportB;

  const differences: string[] = [];

  if (tgpA.identification.domain !== tgpB.identification.domain) {
    differences.push(`Domain mismatch: ${tgpA.identification.domain} vs ${tgpB.identification.domain}`);
  }

  if (tgpA.geometry.perimeter !== tgpB.geometry.perimeter) {
    differences.push(`Perimeter mismatch: ${tgpA.geometry.perimeter} vs ${tgpB.geometry.perimeter}`);
  }

  if (tgpA.incircle.r !== tgpB.incircle.r) {
    differences.push(`Inradius mismatch: ${tgpA.incircle.r} vs ${tgpB.incircle.r}`);
  }

  const classA = tgpA.classification?.classId ?? null;
  const classB = tgpB.classification?.classId ?? null;
  if (classA !== classB) {
    differences.push(`Classification classId mismatch: ${classA} vs ${classB}`);
  }

  return {
    match: differences.length === 0,
    tgpIdA: tgpA.identification.tgpId,
    tgpIdB: tgpB.identification.tgpId,
    differences,
  };
}
