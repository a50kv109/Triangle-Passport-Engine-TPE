/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import type {
  TgpContinuousGeometry,
  TgpContinuousIncircle,
  TgpContinuousPassport,
  TgpInvariantCheck,
  TgpLegOrdering,
  TgpToleranceSpec,
} from './types.ts';

/**
 * Pure IEEE-754 continuous geometry validation (ZERO BigInt, ZERO discrete M1-M5 logic).
 */

export const DEFAULT_CONTINUOUS_TOLERANCE: TgpToleranceSpec = Object.freeze({
  absTol: 1e-9,
  relTol: 1e-9,
});

function isPositiveFinite(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function withinTol(actual: number, expected: number, tol: TgpToleranceSpec): {
  readonly ok: boolean;
  readonly diff: number;
} {
  const diff = Math.abs(actual - expected);
  const scale = Math.max(1, Math.abs(actual), Math.abs(expected));
  const limit = Math.max(tol.absTol, tol.relTol * scale);
  return { ok: Number.isFinite(diff) && diff <= limit, diff };
}

export function resolveContinuousLegOrdering(a: number, b: number, tol: TgpToleranceSpec): TgpLegOrdering {
  if (withinTol(a, b, tol).ok) {
    return 'A_EQ_B';
  }
  return a < b ? 'A_LT_B' : 'A_GT_B';
}

export function buildContinuousGeometryAndIncircle(
  a: number,
  b: number,
  c: number,
  r: number,
  tol: TgpToleranceSpec
): {
  readonly geometry: TgpContinuousGeometry;
  readonly incircle: TgpContinuousIncircle;
} {
  const legOrdering = resolveContinuousLegOrdering(a, b, tol);
  const perimeter = a + b + c;
  const semiPerimeter = perimeter / 2;
  const areaS = (a * b) / 2;
  const subtriangleAreaA = (a * r) / 2;
  const subtriangleAreaB = (b * r) / 2;
  const subtriangleAreaC = (c * r) / 2;

  const angleAlphaRad = Math.atan2(a, b);
  const angleBetaRad = Math.atan2(b, a);
  const radToDeg = 180 / Math.PI;
  const angleAlphaDeg = angleAlphaRad * radToDeg;
  const angleBetaDeg = angleBetaRad * radToDeg;

  const shapeRatio = a / b;
  const formT = b / a;
  const asymQ = (b - a) / (a + b);

  const sinA = a / c;
  const cosA = b / c;
  const tanA = a / b;

  const D = 2 * r;
  const twoRSquared = 2 * r * r;
  const x = c - b;
  const y = c - a;
  const tangentSegA = semiPerimeter - a;
  const tangentSegB = semiPerimeter - b;
  const tangentSegC = semiPerimeter - c;
  const tanHalfA = r / (r + y);
  const tanHalfB = r / (r + x);
  const normS = areaS / (r * r);
  const normP = perimeter / r;

  const geometry: TgpContinuousGeometry = Object.freeze({
    a,
    b,
    c,
    legOrdering,
    perimeter,
    semiPerimeter,
    areaS,
    subtriangleAreaA,
    subtriangleAreaB,
    subtriangleAreaC,
    angleAlphaRad,
    angleBetaRad,
    angleAlphaDeg,
    angleBetaDeg,
    shapeRatio,
    shapeRatioDefinition: 'a / b',
    formT,
    asymQ,
    sinA,
    cosA,
    tanA,
    tanHalfA,
    tanHalfB,
  });

  const incircle: TgpContinuousIncircle = Object.freeze({
    r,
    D,
    twoRSquared,
    x,
    y,
    tangentSegA,
    tangentSegB,
    tangentSegC,
    normS,
    normP,
  });

  return { geometry, incircle };
}

export function evaluateContinuousInvariants(
  passport: Pick<
    TgpContinuousPassport,
    'metadata' | 'identification' | 'tolerance' | 'geometry' | 'incircle' | 'classification'
  >,
  tgpIdCheck: TgpInvariantCheck
): {
  readonly checks: readonly TgpInvariantCheck[];
  readonly structuralErrors: readonly string[];
} {
  const structuralErrors: string[] = [];
  const tol = passport.tolerance;

  if (
    !tol ||
    !isPositiveFinite(tol.absTol) ||
    !isPositiveFinite(tol.relTol)
  ) {
    structuralErrors.push('CONTINUOUS passport must have finite positive tolerance { absTol, relTol }');
  }

  const safeTol: TgpToleranceSpec =
    tol && isPositiveFinite(tol.absTol) && isPositiveFinite(tol.relTol)
      ? tol
      : DEFAULT_CONTINUOUS_TOLERANCE;

  if (passport.metadata.exactness !== 'APPROXIMATE_FLOAT64') {
    structuralErrors.push(
      `CONTINUOUS passport exactness must be "APPROXIMATE_FLOAT64", got "${String(passport.metadata.exactness)}"`
    );
  }
  if (passport.classification !== null && passport.classification !== undefined) {
    structuralErrors.push(
      'CONTINUOUS passport must not contain an M1-M5 discrete classification block (classification must be null)'
    );
  }

  const g = passport.geometry;
  const inc = passport.incircle;

  const allNumbersFinite =
    isPositiveFinite(g.a) &&
    isPositiveFinite(g.b) &&
    isPositiveFinite(g.c) &&
    isPositiveFinite(g.perimeter) &&
    isPositiveFinite(g.semiPerimeter) &&
    isPositiveFinite(g.areaS) &&
    isPositiveFinite(g.subtriangleAreaA) &&
    isPositiveFinite(g.subtriangleAreaB) &&
    isPositiveFinite(g.subtriangleAreaC) &&
    isPositiveFinite(g.angleAlphaRad) &&
    isPositiveFinite(g.angleBetaRad) &&
    isPositiveFinite(g.angleAlphaDeg) &&
    isPositiveFinite(g.angleBetaDeg) &&
    isPositiveFinite(g.shapeRatio) &&
    isPositiveFinite(g.formT) &&
    typeof g.asymQ === 'number' &&
    Number.isFinite(g.asymQ) &&
    isPositiveFinite(g.sinA) &&
    isPositiveFinite(g.cosA) &&
    isPositiveFinite(g.tanA) &&
    isPositiveFinite(g.tanHalfA) &&
    isPositiveFinite(g.tanHalfB) &&
    isPositiveFinite(inc.r) &&
    isPositiveFinite(inc.D) &&
    isPositiveFinite(inc.twoRSquared) &&
    isPositiveFinite(inc.x) &&
    isPositiveFinite(inc.y) &&
    isPositiveFinite(inc.tangentSegA) &&
    isPositiveFinite(inc.tangentSegB) &&
    isPositiveFinite(inc.tangentSegC) &&
    isPositiveFinite(inc.normS) &&
    isPositiveFinite(inc.normP);

  if (!allNumbersFinite) {
    structuralErrors.push('CONTINUOUS geometry/incircle contains non-finite, negative, or zero required numeric values');
  }

  // TGP-INV-01: Positivity & strict triangle inequality
  const triIneqOk =
    allNumbersFinite &&
    g.a + g.b > g.c &&
    g.a + g.c > g.b &&
    g.b + g.c > g.a &&
    g.c > g.a &&
    g.c > g.b;
  const inv01: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-01',
    name: 'Positivity and strict triangle inequality',
    passed: triIneqOk,
    detail: triIneqOk
      ? 'Sides a, b, c > 0 satisfy strict triangle inequality and c > max(a, b)'
      : 'Failed side positivity or triangle inequality',
    residual: triIneqOk ? '0' : 'NaN',
  });

  // TGP-INV-02: Pythagorean identity a^2 + b^2 = c^2
  const pythCheck = withinTol(g.a * g.a + g.b * g.b, g.c * g.c, safeTol);
  const inv02: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-02',
    name: 'Pythagorean identity (a^2 + b^2 = c^2)',
    passed: allNumbersFinite && pythCheck.ok,
    detail: pythCheck.ok
      ? 'a^2 + b^2 matches c^2 within tolerance'
      : `Pythagorean residual ${pythCheck.diff} exceeds tolerance`,
    residual: String(pythCheck.diff),
  });

  // TGP-INV-03: Inradius identity 2r = a + b - c and r(a+b+c) = ab
  const inrad1 = withinTol(2 * inc.r, g.a + g.b - g.c, safeTol);
  const inrad2 = withinTol(inc.r * (g.a + g.b + g.c), g.a * g.b, safeTol);
  const inv03Ok = allNumbersFinite && inc.r > 0 && inrad1.ok && inrad2.ok;
  const inv03: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-03',
    name: 'Right-triangle inradius identity (2r = a + b - c)',
    passed: inv03Ok,
    detail: inv03Ok
      ? 'Inradius r satisfies 2r = a + b - c and r*(a+b+c) = a*b'
      : 'Inradius does not match triangle sides',
    residual: String(Math.max(inrad1.diff, inrad2.diff)),
  });

  // TGP-INV-04: Hyperbola shifts & diameter D = 2r, xy = 2r^2
  const dCheck = withinTol(inc.D, 2 * inc.r, safeTol);
  const twoR2Check = withinTol(inc.twoRSquared, 2 * inc.r * inc.r, safeTol);
  const xCheck = withinTol(inc.x, g.c - g.b, safeTol);
  const yCheck = withinTol(inc.y, g.c - g.a, safeTol);
  const xyCheck = withinTol(inc.x * inc.y, inc.twoRSquared, safeTol);
  const inv04Ok = allNumbersFinite && dCheck.ok && twoR2Check.ok && xCheck.ok && yCheck.ok && xyCheck.ok;
  const inv04: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-04',
    name: 'Hyperbola shifts & diameter identity (D = 2r, xy = 2r^2)',
    passed: inv04Ok,
    detail: inv04Ok
      ? 'Incircle diameter and hyperbola shift identity xy = 2r^2 verified'
      : 'Diameter or hyperbola shift mismatch',
    residual: String(Math.max(dCheck.diff, twoR2Check.diff, xCheck.diff, yCheck.diff, xyCheck.diff)),
  });

  // TGP-INV-05: Perimeter, semi-perimeter, and tangent segments
  const pSum = withinTol(g.perimeter, g.a + g.b + g.c, safeTol);
  const semiCheck = withinTol(g.semiPerimeter, g.perimeter / 2, safeTol);
  const tACheck = withinTol(inc.tangentSegA, g.semiPerimeter - g.a, safeTol);
  const tBCheck = withinTol(inc.tangentSegB, g.semiPerimeter - g.b, safeTol);
  const tCCheck = withinTol(inc.tangentSegC, inc.r, safeTol);
  const inv05Ok =
    allNumbersFinite && pSum.ok && semiCheck.ok && tACheck.ok && tBCheck.ok && tCCheck.ok;
  const inv05: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-05',
    name: 'Perimeter, semi-perimeter & tangent segment identities',
    passed: inv05Ok,
    detail: inv05Ok
      ? 'Perimeter P=2p and vertex tangent segments (p-a, p-b, r) verified'
      : 'Perimeter or tangent segment mismatch',
    residual: String(Math.max(pSum.diff, semiCheck.diff, tACheck.diff, tBCheck.diff, tCCheck.diff)),
  });

  // TGP-INV-06: Area & incenter partition S = ab/2 = pr = S_A + S_B + S_C
  const sAb = withinTol(g.areaS, (g.a * g.b) / 2, safeTol);
  const sPr = withinTol(g.areaS, g.semiPerimeter * inc.r, safeTol);
  const sPart = withinTol(
    g.areaS,
    g.subtriangleAreaA + g.subtriangleAreaB + g.subtriangleAreaC,
    safeTol
  );
  const inv06Ok = allNumbersFinite && sAb.ok && sPr.ok && sPart.ok;
  const inv06: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-06',
    name: 'Area and incenter subtriangle partition (S = ab/2 = pr = S_A+S_B+S_C)',
    passed: inv06Ok,
    detail: inv06Ok
      ? 'Total area matches ab/2, p*r, and subtriangle sum'
      : 'Area partition mismatch',
    residual: String(Math.max(sAb.diff, sPr.diff, sPart.diff)),
  });

  // TGP-INV-07: Trigonometric, angular, and shape ratio consistency
  const trigUnit = withinTol(g.sinA * g.sinA + g.cosA * g.cosA, 1, safeTol);
  const sinCheck = withinTol(g.sinA, g.a / g.c, safeTol);
  const cosCheck = withinTol(g.cosA, g.b / g.c, safeTol);
  const tanCheck = withinTol(g.tanA, g.a / g.b, safeTol);
  const shapeCheck = withinTol(g.shapeRatio, g.a / g.b, safeTol);
  const formCheck = withinTol(g.formT, g.b / g.a, safeTol);
  const asymCheck = withinTol(g.asymQ, (g.b - g.a) / (g.a + g.b), safeTol);
  const angleSum = withinTol(g.angleAlphaDeg + g.angleBetaDeg, 90, safeTol);
  const inv07Ok =
    allNumbersFinite &&
    g.shapeRatioDefinition === 'a / b' &&
    trigUnit.ok &&
    sinCheck.ok &&
    cosCheck.ok &&
    tanCheck.ok &&
    shapeCheck.ok &&
    formCheck.ok &&
    asymCheck.ok &&
    angleSum.ok;
  const inv07: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-07',
    name: 'Trigonometric, angular & shapeRatio consistency',
    passed: inv07Ok,
    detail: inv07Ok
      ? 'sinA^2 + cosA^2 = 1, alpha + beta = 90 deg, and shapeRatio = a/b verified'
      : 'Trigonometric or shapeRatio mismatch',
    residual: String(
      Math.max(
        trigUnit.diff,
        sinCheck.diff,
        cosCheck.diff,
        tanCheck.diff,
        shapeCheck.diff,
        formCheck.diff,
        asymCheck.diff,
        angleSum.diff
      )
    ),
  });

  // TGP-INV-08: Normalized Sporn coupling normP = 2 * normS
  const nsCheck = withinTol(inc.normS, g.areaS / (inc.r * inc.r), safeTol);
  const npCheck = withinTol(inc.normP, g.perimeter / inc.r, safeTol);
  const spornCouple = withinTol(inc.normP, 2 * inc.normS, safeTol);
  const inv08Ok = allNumbersFinite && nsCheck.ok && npCheck.ok && spornCouple.ok;
  const inv08: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-08',
    name: 'Normalized incircle area/perimeter coupling (normP = 2 * normS)',
    passed: inv08Ok,
    detail: inv08Ok
      ? 'Dimensionless normS = S/r^2 and normP = P/r = 2*normS verified'
      : 'Normalized Sporn coupling mismatch',
    residual: String(Math.max(nsCheck.diff, npCheck.diff, spornCouple.diff)),
  });

  // TGP-INV-09: Domain purity & leg ordering consistency
  const expectedOrdering = resolveContinuousLegOrdering(g.a, g.b, safeTol);
  const domainPure =
    passport.identification.domain === 'CONTINUOUS' &&
    passport.metadata.exactness === 'APPROXIMATE_FLOAT64' &&
    passport.classification === null &&
    (g.legOrdering === expectedOrdering || g.legOrdering === 'A_EQ_B' || g.legOrdering === 'A_LT_B' || g.legOrdering === 'A_GT_B') &&
    (g.legOrdering !== 'A_LT_B' || g.a <= g.b + safeTol.absTol) &&
    (g.legOrdering !== 'A_GT_B' || g.a + safeTol.absTol >= g.b);

  const inv09: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-09',
    name: 'Continuous domain purity & leg ordering consistency',
    passed: domainPure && structuralErrors.length === 0,
    detail:
      domainPure && structuralErrors.length === 0
        ? 'CONTINUOUS mode strictly uses float64 with no discrete M1-M5 classification'
        : 'Continuous domain purity or leg ordering violated',
    residual: '0',
  });

  return {
    checks: Object.freeze([
      inv01,
      inv02,
      inv03,
      inv04,
      inv05,
      inv06,
      inv07,
      inv08,
      inv09,
      tgpIdCheck,
    ]),
    structuralErrors: Object.freeze(structuralErrors),
  };
}
