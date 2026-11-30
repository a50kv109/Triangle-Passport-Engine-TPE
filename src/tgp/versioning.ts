/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { TgpVersionError } from './errors.ts';
import {
  TGP_SCHEMA_ID,
  TGP_SPEC_VERSION,
  TGP_SUPPORTED_MAJOR,
  type TgpSemver,
} from './types.ts';

const SEMVER_RE = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

export function parseTgpVersion(version: unknown): TgpSemver {
  if (typeof version !== 'string') {
    throw new TgpVersionError(
      `Invalid TGP specVersion: expected string, got ${typeof version}`
    );
  }
  const match = SEMVER_RE.exec(version.trim());
  if (!match) {
    throw new TgpVersionError(
      `Malformed TGP specVersion "${version}": expected strict MAJOR.MINOR.PATCH`
    );
  }
  return Object.freeze({
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    raw: version.trim(),
  });
}

export interface TgpVersionCompatibilityResult {
  readonly compatible: boolean;
  readonly reason: string;
  readonly parsed?: TgpSemver;
}

export function checkTgpCompatibility(
  schema: unknown,
  specVersion: unknown
): TgpVersionCompatibilityResult {
  if (schema !== TGP_SCHEMA_ID) {
    return Object.freeze({
      compatible: false,
      reason: `Unsupported TGP schema "${String(schema)}"; expected "${TGP_SCHEMA_ID}"`,
    });
  }

  let parsed: TgpSemver;
  try {
    parsed = parseTgpVersion(specVersion);
  } catch (err) {
    return Object.freeze({
      compatible: false,
      reason: err instanceof Error ? err.message : String(err),
    });
  }

  if (parsed.major !== TGP_SUPPORTED_MAJOR) {
    return Object.freeze({
      compatible: false,
      reason: `Incompatible TGP major version ${parsed.major} ("${parsed.raw}"); supported major is ${TGP_SUPPORTED_MAJOR}.x (current ${TGP_SPEC_VERSION})`,
      parsed,
    });
  }

  return Object.freeze({
    compatible: true,
    reason: `Compatible with TGP ${TGP_SUPPORTED_MAJOR}.x`,
    parsed,
  });
}

export function assertCompatibleTgpVersion(
  schema: unknown,
  specVersion: unknown
): TgpSemver {
  const result = checkTgpCompatibility(schema, specVersion);
  if (!result.compatible || !result.parsed) {
    throw new TgpVersionError(result.reason);
  }
  return result.parsed;
}
