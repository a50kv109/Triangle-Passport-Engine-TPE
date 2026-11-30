/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  TgpSerializationError,
  TgpValidationError,
} from './errors.ts';
import { deepFreeze } from './passport.ts';
import type {
  SerializeTgpOptions,
  TgpPassport,
} from './types.ts';
import { assertValidTgpPassport, verifyTgpPassport } from './validation.ts';
import { assertCompatibleTgpVersion } from './versioning.ts';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const REQUIRED_TOP_KEYS = [
  'metadata',
  'identification',
  'geometry',
  'incircle',
  'invariants',
  'provenance',
  'validation',
] as const;

export function serializeTgpPassport(
  passport: TgpPassport,
  options?: SerializeTgpOptions
): string {
  assertValidTgpPassport(passport);
  const indent = options?.pretty ? 2 : undefined;
  return JSON.stringify(passport, null, indent);
}

export function deserializeTgpPassport(rawJson: string): TgpPassport {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    throw new TgpSerializationError(
      'Cannot deserialize TGP passport: input must be a non-empty JSON string'
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new TgpSerializationError(
      `Malformed TGP JSON: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (!isPlainRecord(parsed)) {
    throw new TgpSerializationError(
      'TGP JSON root must be a plain JSON object'
    );
  }

  for (const key of REQUIRED_TOP_KEYS) {
    if (!(key in parsed) || parsed[key] === undefined || parsed[key] === null) {
      throw new TgpSerializationError(
        `Missing required TGP passport section "${key}"`
      );
    }
  }

  if (!isPlainRecord(parsed.metadata)) {
    throw new TgpSerializationError('TGP passport "metadata" must be an object');
  }
  if (!isPlainRecord(parsed.identification)) {
    throw new TgpSerializationError('TGP passport "identification" must be an object');
  }
  if (!isPlainRecord(parsed.geometry)) {
    throw new TgpSerializationError('TGP passport "geometry" must be an object');
  }
  if (!isPlainRecord(parsed.incircle)) {
    throw new TgpSerializationError('TGP passport "incircle" must be an object');
  }
  if (!isPlainRecord(parsed.invariants) || !Array.isArray(parsed.invariants.checks)) {
    throw new TgpSerializationError('TGP passport "invariants" must be an object with checks[]');
  }
  if (!isPlainRecord(parsed.provenance)) {
    throw new TgpSerializationError('TGP passport "provenance" must be an object');
  }
  if (!isPlainRecord(parsed.validation)) {
    throw new TgpSerializationError('TGP passport "validation" must be an object');
  }

  // Enforce schema and major-version compatibility before geometry validation
  assertCompatibleTgpVersion(parsed.metadata.schema, parsed.metadata.specVersion);

  const candidate = parsed as unknown as TgpPassport;
  const verification = assertValidTgpPassport(candidate);

  // Guard against forged validation / invariant metadata in serialized input
  if (candidate.validation.status !== 'VALID' || !candidate.validation.isValid) {
    throw new TgpValidationError(
      'Deserialized TGP passport carries non-VALID status metadata'
    );
  }
  if (!candidate.invariants.allPassed) {
    throw new TgpValidationError(
      'Deserialized TGP passport carries invariants.allPassed=false'
    );
  }
  if (candidate.invariants.checks.length !== verification.checks.length) {
    throw new TgpSerializationError(
      `Deserialized TGP passport invariant count (${candidate.invariants.checks.length}) does not match expected (${verification.checks.length})`
    );
  }

  // Re-evaluate and confirm stored check pass flags match fresh verification
  const fresh = verifyTgpPassport(candidate);
  for (const expectedCheck of fresh.checks) {
    const found = candidate.invariants.checks.find((c) => c.id === expectedCheck.id);
    if (!found || found.passed !== true) {
      throw new TgpSerializationError(
        `Deserialized TGP passport is missing passing invariant record "${expectedCheck.id}"`
      );
    }
  }

  return deepFreeze(candidate);
}
