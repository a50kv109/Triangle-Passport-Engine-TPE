/**
 * @license
 * SPDX-License-Identifier: MIT
 */

/**
 * Pure BigInt exact arithmetic helpers for TPE Discrete/Exact mode.
 * Zero float64 / Number() conversions on BigInt values.
 */

const POSITIVE_INT_STR_RE = /^[1-9][0-9]*$/;
const NON_NEG_INT_STR_RE = /^(0|[1-9][0-9]*)$/;

export function tryParsePositiveExactBigInt(value: unknown): bigint | null {
  if (typeof value === 'bigint') {
    return value > 0n ? value : null;
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value <= 0) {
      return null;
    }
    return BigInt(value);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!POSITIVE_INT_STR_RE.test(trimmed)) {
      return null;
    }
    return BigInt(trimmed);
  }
  return null;
}

export function tryParseExactBigInt(value: unknown): bigint | null {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      return null;
    }
    return BigInt(value);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '0') return 0n;
    if (/^-?[1-9][0-9]*$/.test(trimmed)) {
      return BigInt(trimmed);
    }
    return null;
  }
  return null;
}

export interface ExactRationalParsed {
  readonly numerator: bigint;
  readonly denominator: bigint;
  readonly raw: string;
  readonly approx: number;
}

const RATIONAL_STR_RE = /^(-?[0-9]+)\s*\/\s*([1-9][0-9]*)$/;

export function tryParseExactRationalString(value: unknown): ExactRationalParsed | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = RATIONAL_STR_RE.exec(trimmed);
  if (!match) return null;
  const numerator = BigInt(match[1]);
  const denominator = BigInt(match[2]);
  if (denominator <= 0n) return null;
  const approx = Number(numerator) / Number(denominator);
  if (!Number.isFinite(approx)) return null;
  return { numerator, denominator, raw: `${numerator.toString()}/${denominator.toString()}`, approx };
}

export function tryParseFloatValue(value: unknown): number | null {
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    const rational = tryParseExactRationalString(trimmed);
    if (rational !== null) {
      return rational.approx;
    }
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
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

/**
 * Solves integer quadratic t^2 - sum*t + prod = 0 in pure BigInt.
 * Returns [smallerRoot, largerRoot] if both roots are positive integers, else null.
 */
export function solvePositiveBigIntQuadratic(
  sum: bigint,
  prod: bigint
): readonly [bigint, bigint] | null {
  if (sum <= 0n || prod <= 0n) return null;
  const disc = sum * sum - 4n * prod;
  if (disc < 0n) return null;
  const sqrtDisc = exactSqrtBigInt(disc);
  if (sqrtDisc === null) return null;
  const num1 = sum - sqrtDisc;
  const num2 = sum + sqrtDisc;
  if (num1 <= 0n || (num1 & 1n) !== 0n || (num2 & 1n) !== 0n) {
    return null;
  }
  return [num1 >> 1n, num2 >> 1n] as const;
}

export function isNonNegIntString(s: string): boolean {
  return NON_NEG_INT_STR_RE.test(s);
}
