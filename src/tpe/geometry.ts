/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { buildCanonicalGeometry } from './canonicalAdapter.ts';
import { TpeGeometricError, TpeValidationError } from './errors.ts';
import { solveTriangle } from './solver.ts';
import type {
  IncircleGeometry,
  TriangleGeometryModel,
  TriangleInput,
} from './types.ts';

export function parseSideNumber(val: number | string | bigint): { numStr: string; bigVal?: bigint; floatVal: number } {
  if (typeof val === 'bigint') {
    if (val <= 0n) throw new TpeValidationError(`Side must be positive, got ${val}`);
    return { numStr: val.toString(), bigVal: val, floatVal: Number(val) };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || val <= 0) {
      if (Number.isNaN(val)) throw new TpeValidationError('Side cannot be NaN');
      throw new TpeValidationError(`Side must be a positive finite number, got ${val}`);
    }
    const isInt = Number.isSafeInteger(val);
    return { numStr: isInt ? BigInt(val).toString() : val.toString(), bigVal: isInt ? BigInt(val) : undefined, floatVal: val };
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^[1-9]\d*$/.test(trimmed)) {
      const bv = BigInt(trimmed);
      return { numStr: trimmed, bigVal: bv, floatVal: Number(bv) };
    }
    const fv = Number(trimmed);
    if (!Number.isFinite(fv) || fv <= 0) {
      throw new TpeValidationError(`Invalid side string representation: ${val}`);
    }
    return { numStr: trimmed, floatVal: fv };
  }
  throw new TpeValidationError(`Unsupported side type: ${typeof val}`);
}

export function buildGeometryModelFromSolution(
  sol: import('./types.ts').TriangleSolution,
  precomputedCanonical?: import('./types.ts').CanonicalGeometryModel
): TriangleGeometryModel {
  const canonical = precomputedCanonical ?? buildCanonicalGeometry(sol);

  const aStr = sol.exactValues ? sol.exactValues.A : sol.A.toString();
  const bStr = sol.exactValues ? sol.exactValues.B : sol.B.toString();
  const cStr = sol.exactValues ? sol.exactValues.C : sol.C.toString();
  const pStr = sol.exactValues ? sol.exactValues.P : sol.P.toString();
  const semiStr = sol.exactValues ? sol.exactValues.p : sol.p.toString();
  const sStr = sol.exactValues ? sol.exactValues.S : sol.S.toString();
  const rStr = sol.exactValues ? sol.exactValues.r : sol.r.toString();

  const diameterStr = sol.exactValues
    ? (BigInt(sol.exactValues.r) * 2n).toString()
    : canonical.incircle.diameter.toString();

  const tangentSegAStr = sol.exactValues
    ? (BigInt(sol.exactValues.B) - BigInt(sol.exactValues.r)).toString()
    : canonical.incircle.tangentSegA.toString();
  const tangentSegBStr = sol.exactValues
    ? (BigInt(sol.exactValues.A) - BigInt(sol.exactValues.r)).toString()
    : canonical.incircle.tangentSegB.toString();
  const tangentSegCStr = rStr;

  const { center, touchPoints } = canonical.incircle;

  const incircle: IncircleGeometry = {
    r: rStr,
    diameter: diameterStr,
    center: {
      x: canonical.frameType === 'CANONICAL_STANDARD' && sol.exactValues ? rStr : center.x.toString(),
      y: canonical.frameType === 'CANONICAL_STANDARD' && sol.exactValues ? rStr : center.y.toString(),
    },
    tangentSegA: tangentSegAStr,
    tangentSegB: tangentSegBStr,
    tangentSegC: tangentSegCStr,
    touchPoints: {
      onA: [touchPoints.Ta.x.toString(), touchPoints.Ta.y.toString()],
      onB: [touchPoints.Tb.x.toString(), touchPoints.Tb.y.toString()],
      onC: [touchPoints.Tc.x.toString(), touchPoints.Tc.y.toString()],
    },
  };

  return {
    a: aStr,
    b: bStr,
    c: cStr,
    perimeter: pStr,
    semiPerimeter: semiStr,
    area: sStr,
    legOrdering: sol.legOrdering,
    vertices: {
      A: [canonical.vertices.A.x, canonical.vertices.A.y],
      B: [canonical.vertices.B.x, canonical.vertices.B.y],
      C: [canonical.vertices.C.x, canonical.vertices.C.y],
    },
    incircle,
    isExact: sol.isExact,
    canonical,
  };
}

/**
 * Builds a complete TriangleGeometryModel using TriangleSolver and CanonicalGeometryAdapter.
 * Fixes world-frame incenter/touchPoints computation and preserves BigInt exact values.
 */
export function buildTriangleGeometry(input: TriangleInput): TriangleGeometryModel {
  const solved = solveTriangle(input);
  if (solved.status === 'INVALID_INPUT') {
    throw new TpeValidationError(solved.explanation);
  }
  if (solved.status === 'NO_SOLUTION' || solved.status === 'INSUFFICIENT_DATA' || !solved.solution) {
    throw new TpeGeometricError(solved.explanation);
  }

  return buildGeometryModelFromSolution(solved.solution);
}
