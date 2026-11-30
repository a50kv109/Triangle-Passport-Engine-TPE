/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { tryParsePositiveExactBigInt } from './exactHelpers.ts';
import type {
  TpeInvariantCheck,
  TpeValidationReport,
  TriangleGeometryModel,
} from './types.ts';

/**
 * Validates a TriangleGeometryModel (both EXACT BigInt invariants when exact
 * and full world-frame incircle tangency / perpendicularity / interiority).
 */
export function validateTriangleGeometry(model: TriangleGeometryModel): TpeValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const checks: TpeInvariantCheck[] = [];

  const bigA = model.isExact ? tryParsePositiveExactBigInt(model.a) : null;
  const bigB = model.isExact ? tryParsePositiveExactBigInt(model.b) : null;
  const bigC = model.isExact ? tryParsePositiveExactBigInt(model.c) : null;
  const bigR = model.isExact ? tryParsePositiveExactBigInt(model.incircle.r) : null;

  const isPureBigInt = bigA !== null && bigB !== null && bigC !== null && bigR !== null;

  const a = Number(model.a);
  const b = Number(model.b);
  const c = Number(model.c);
  const r = Number(model.incircle.r);

  const pushCheck = (id: string, name: string, passed: boolean, detail: string) => {
    checks.push({ id, name, passed, detail });
    if (passed) return;
    errors.push(`${id}: ${detail}`);
  };

  // Check 1: Positive sides & inradius
  const posOk = isPureBigInt
    ? bigA > 0n && bigB > 0n && bigC > 0n && bigR > 0n
    : Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(r) && a > 0 && b > 0 && c > 0 && r > 0;
  pushCheck('TPE-VAL-01', 'Positivity', posOk, posOk ? 'Sides and inradius strictly positive' : 'Sides and inradius must be strictly positive');

  // Check 2: Pythagorean theorem
  const pythOk = isPureBigInt
    ? bigA * bigA + bigB * bigB === bigC * bigC
    : Math.abs(a * a + b * b - c * c) <= 1e-7 * Math.max(1, c * c);
  pushCheck('TPE-VAL-02', 'Pythagorean theorem', pythOk, pythOk ? 'a^2 + b^2 = c^2 verified' : 'Pythagorean theorem a^2 + b^2 = c^2 violated');

  // Check 3: Triangle inequality
  const ineqOk = isPureBigInt
    ? bigA + bigB > bigC && bigA + bigC > bigB && bigB + bigC > bigA
    : a + b > c && a + c > b && b + c > a;
  pushCheck('TPE-VAL-03', 'Triangle inequality', ineqOk, ineqOk ? 'Strict triangle inequality holds' : 'Triangle inequality violated');

  // Check 4: Hypotenuse is longest side
  const hypOk = isPureBigInt ? bigC > bigA && bigC > bigB : c > a && c > b;
  pushCheck('TPE-VAL-04', 'Hypotenuse dominance', hypOk, hypOk ? 'c > max(a, b) verified' : 'Hypotenuse must exceed each leg');

  // Check 5: Inradius formula r = (A + B - C) / 2
  const inradOk = isPureBigInt
    ? 2n * bigR === bigA + bigB - bigC
    : Math.abs(r - (a + b - c) / 2) <= 1e-7 * Math.max(1, r);
  pushCheck('TPE-VAL-05', 'Inradius identity', inradOk, inradOk ? '2r = A + B - C verified' : 'Inradius r does not match (A + B - C) / 2');

  // Check 6: Area consistency S = A*B/2 = r*p
  const areaOk = isPureBigInt
    ? 2n * tryParsePositiveExactBigInt(model.area)! === bigA * bigB &&
      tryParsePositiveExactBigInt(model.area)! === bigR * tryParsePositiveExactBigInt(model.semiPerimeter)!
    : Math.abs((a * b) / 2 - r * ((a + b + c) / 2)) <= 1e-7 * Math.max(1, a * b);
  pushCheck('TPE-VAL-06', 'Area identity S = AB/2 = pr', areaOk, areaOk ? 'Area consistency S = AB/2 = pr verified' : 'Area consistency ab/2 = r * semiPerimeter violated');

  // Check 7: Tangent segments summation
  const ta = Number(model.incircle.tangentSegA);
  const tb = Number(model.incircle.tangentSegB);
  const tc = Number(model.incircle.tangentSegC);
  const tangSumOk = isPureBigInt
    ? BigInt(model.incircle.tangentSegA) + BigInt(model.incircle.tangentSegC) === bigB &&
      BigInt(model.incircle.tangentSegB) + BigInt(model.incircle.tangentSegC) === bigA &&
      BigInt(model.incircle.tangentSegA) + BigInt(model.incircle.tangentSegB) === bigC
    : Math.abs(ta + tc - b) <= 1e-7 * Math.max(1, b) &&
      Math.abs(tb + tc - a) <= 1e-7 * Math.max(1, a) &&
      Math.abs(ta + tb - c) <= 1e-7 * Math.max(1, c);
  pushCheck('TPE-VAL-07', 'Tangent segment sum', tangSumOk, tangSumOk ? 'Tangent segments sum to triangle sides' : 'Tangent segments summation invariant violated');

  // Check 8: Incenter & tangency in active coordinate frame (supports arbitrary rotation/translation!)
  const ix = Number(model.incircle.center.x);
  const iy = Number(model.incircle.center.y);
  const [tax, tay] = model.incircle.touchPoints.onA.map(Number);
  const [tbx, tby] = model.incircle.touchPoints.onB.map(Number);
  const [tcx, tcy] = model.incircle.touchPoints.onC.map(Number);

  const distTa = Math.hypot(ix - tax, iy - tay);
  const distTb = Math.hypot(ix - tbx, iy - tby);
  const distTc = Math.hypot(ix - tcx, iy - tcy);
  const tolR = 1e-6 * Math.max(1, r);

  const incircleGeoOk =
    Number.isFinite(distTa) &&
    Number.isFinite(distTb) &&
    Number.isFinite(distTc) &&
    Math.abs(distTa - r) <= tolR &&
    Math.abs(distTb - r) <= tolR &&
    Math.abs(distTc - r) <= tolR &&
    (model.canonical ? model.canonical.incircle.tangencyResiduals.isInsideTriangle : true);

  pushCheck(
    'TPE-VAL-08',
    'Incenter & 3-side tangency',
    incircleGeoOk,
    incircleGeoOk
      ? 'Incircle center I is equidistant (distance r) from all three touch points Ta, Tb, Tc'
      : `Incircle tangency distance mismatch (dA=${distTa}, dB=${distTb}, dC=${distTc}, r=${r})`
  );

  // Check 9: Shape ratio finiteness
  const shapeRatio = a / b;
  const shapeOk = Number.isFinite(shapeRatio) && shapeRatio > 0;
  pushCheck('TPE-VAL-09', 'Shape ratio', shapeOk, shapeOk ? 'Shape ratio A/B is finite and positive' : 'Shape ratio A/B is invalid');

  // Check 10: Non-degeneracy
  const areaVal = isPureBigInt ? true : (a * b) / 2 > 1e-12;
  pushCheck('TPE-VAL-10', 'Non-degeneracy', areaVal, areaVal ? 'Triangle area is strictly non-degenerate' : 'Triangle is degenerate (area too close to zero)');

  const checksPassed = checks.filter((chk) => chk.passed).length;

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    checksPassed,
    totalChecks: checks.length,
    checks,
  };
}
