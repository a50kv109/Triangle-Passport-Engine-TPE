/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { TgpValidationError } from './errors.ts';
import type { TgpExactIntString, TgpExactRational } from './types.ts';

/**
 * Pure BigInt + canonical integer-string helpers strictly for DISCRETE TGP mode.
 * ZERO float64 / Number() / Math.* / parseFloat calls.
 */

const CANONICAL_INT_RE = /^(0|-?[1-9][0-9]*)$/;

export function isCanonicalIntString(value: unknown): value is TgpExactIntString {
  return typeof value === 'string' && CANONICAL_INT_RE.test(value);
}

export function parseExactInt(
  value: bigint | string,
  fieldName: string
): bigint {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value !== 'string') {
    throw new TgpValidationError(
      `Discrete field "${fieldName}" must be a bigint or canonical integer string`
    );
  }
  if (!CANONICAL_INT_RE.test(value)) {
    throw new TgpValidationError(
      `Discrete field "${fieldName}" has invalid canonical integer string "${value}"`
    );
  }
  return BigInt(value);
}

export function parsePositiveExactInt(
  value: bigint | string,
  fieldName: string
): bigint {
  const n = parseExactInt(value, fieldName);
  if (n <= 0n) {
    throw new TgpValidationError(
      `Discrete field "${fieldName}" must be strictly positive (> 0), got ${n.toString()}`
    );
  }
  return n;
}

export function formatExactInt(value: bigint): TgpExactIntString {
  return value.toString();
}

export function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function makeExactRational(num: bigint, den: bigint = 1n): TgpExactRational {
  if (den === 0n) {
    throw new TgpValidationError('TGP exact rational denominator cannot be 0');
  }
  if (num === 0n) {
    return Object.freeze({ num: '0', den: '1' });
  }
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = den * sign;
  const g = gcdBigInt(n, d);
  return Object.freeze({
    num: (n / g).toString(),
    den: (d / g).toString(),
  });
}

export function parseExactRational(
  rat: unknown,
  fieldName: string
): { readonly num: bigint; readonly den: bigint } {
  if (typeof rat !== 'object' || rat === null) {
    throw new TgpValidationError(`Exact rational "${fieldName}" must be an object`);
  }
  const candidate = rat as { num?: unknown; den?: unknown };
  if (
    !isCanonicalIntString(candidate.num) ||
    !isCanonicalIntString(candidate.den)
  ) {
    throw new TgpValidationError(
      `Exact rational "${fieldName}" must have canonical integer string num and den`
    );
  }
  const num = BigInt(candidate.num);
  const den = BigInt(candidate.den);
  if (den <= 0n) {
    throw new TgpValidationError(
      `Exact rational "${fieldName}" must have positive denominator (> 0), got "${candidate.den}"`
    );
  }
  if (num === 0n && den !== 1n) {
    throw new TgpValidationError(
      `Exact rational "${fieldName}" representing zero must be { num: "0", den: "1" }`
    );
  }
  if (num !== 0n && gcdBigInt(num, den) !== 1n) {
    throw new TgpValidationError(
      `Exact rational "${fieldName}" (${candidate.num}/${candidate.den}) is not normalized (gcd != 1)`
    );
  }
  return { num, den };
}

export function exactRationalEquals(
  a: { readonly num: bigint; readonly den: bigint },
  b: { readonly num: bigint; readonly den: bigint }
): boolean {
  return a.num * b.den === b.num * a.den;
}

export function exactRationalAdd(
  a: { readonly num: bigint; readonly den: bigint },
  b: { readonly num: bigint; readonly den: bigint }
): { readonly num: bigint; readonly den: bigint } {
  const norm = makeExactRational(a.num * b.den + b.num * a.den, a.den * b.den);
  return { num: BigInt(norm.num), den: BigInt(norm.den) };
}

export function exactRationalMul(
  a: { readonly num: bigint; readonly den: bigint },
  b: { readonly num: bigint; readonly den: bigint }
): { readonly num: bigint; readonly den: bigint } {
  const norm = makeExactRational(a.num * b.num, a.den * b.den);
  return { num: BigInt(norm.num), den: BigInt(norm.den) };
}

export function exactSqrtBigInt(n: bigint): bigint | null {
  if (n < 0n) return null;
  if (n === 0n || n === 1n) return n;
  let x = n;
  let y = (x + 1n) >> 1n;
  while (y < x) {
    x = y;
    y = (x + n / x) >> 1n;
  }
  return x * x === n ? x : null;
}
