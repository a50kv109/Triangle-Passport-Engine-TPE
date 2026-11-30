/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  exactRationalAdd,
  exactRationalEquals,
  exactRationalMul,
  formatExactInt,
  gcdBigInt,
  isCanonicalIntString,
  makeExactRational,
  parseExactInt,
  parseExactRational,
  parsePositiveExactInt,
} from './exactMath.ts';
import type {
  TgpDiscreteClassification,
  TgpDiscreteGeometry,
  TgpDiscreteIncircle,
  TgpDiscretePassport,
  TgpInvariantCheck,
} from './types.ts';

/**
 * Pure BigInt + ExactRational discrete geometry builder and invariant validator.
 * ZERO Math.*, ZERO Number(), ZERO parseFloat, ZERO Float64.
 */

export function buildDiscreteGeometryAndIncircle(
  a: bigint,
  b: bigint,
  c: bigint,
  r: bigint
): {
  readonly geometry: TgpDiscreteGeometry;
  readonly incircle: TgpDiscreteIncircle;
} {
  const perimeter = a + b + c;
  const semiPerimeter = perimeter / 2n;
  const areaS = (a * b) / 2n;

  const subtriangleAreaA = makeExactRational(a * r, 2n);
  const subtriangleAreaB = makeExactRational(b * r, 2n);
  const subtriangleAreaC = makeExactRational(c * r, 2n);

  const D = 2n * r;
  const twoRSquared = 2n * r * r;
  const x = c - b;
  const y = c - a;
  const tangentSegA = semiPerimeter - a;
  const tangentSegB = semiPerimeter - b;
  const tangentSegC = r;

  const shapeRatio = makeExactRational(a, b);
  const formT = makeExactRational(b, a);
  const asymQ = makeExactRational(b - a, a + b);
  const sinA = makeExactRational(a, c);
  const cosA = makeExactRational(b, c);
  const tanA = makeExactRational(a, b);
  const tanHalfA = makeExactRational(r, r + y);
  const tanHalfB = makeExactRational(r, r + x);

  const rSq = r * r;
  const normS = makeExactRational(areaS, rSq);
  const normP = makeExactRational(perimeter, r);

  const geometry: TgpDiscreteGeometry = Object.freeze({
    a: formatExactInt(a),
    b: formatExactInt(b),
    c: formatExactInt(c),
    legOrdering: 'A_LT_B',
    perimeter: formatExactInt(perimeter),
    semiPerimeter: formatExactInt(semiPerimeter),
    areaS: formatExactInt(areaS),
    subtriangleAreaA,
    subtriangleAreaB,
    subtriangleAreaC,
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

  const incircle: TgpDiscreteIncircle = Object.freeze({
    r: formatExactInt(r),
    D: formatExactInt(D),
    twoRSquared: formatExactInt(twoRSquared),
    x: formatExactInt(x),
    y: formatExactInt(y),
    tangentSegA: formatExactInt(tangentSegA),
    tangentSegB: formatExactInt(tangentSegB),
    tangentSegC: formatExactInt(tangentSegC),
    normS,
    normP,
  });

  return { geometry, incircle };
}

function validateDiscreteClassification(
  cls: TgpDiscreteClassification,
  a: bigint,
  b: bigint,
  c: bigint,
  r: bigint,
  D: bigint,
  x: bigint,
  y: bigint,
  errors: string[]
): void {
  if (cls.taxonomy !== 'M1_M5_PYTHAGOREAN_INRADIUS') {
    errors.push(`Unsupported discrete classification taxonomy "${String(cls.taxonomy)}"`);
  }

  const expectedClassId = `CL-R${r.toString()}-D${D.toString()}`;
  if (cls.classId !== expectedClassId) {
    errors.push(`Classification classId "${cls.classId}" does not match "${expectedClassId}"`);
  }

  let kVal = 0n;
  let r0Val = 0n;
  try {
    kVal = parsePositiveExactInt(cls.k, 'classification.k');
    r0Val = parsePositiveExactInt(cls.primitiveRadius, 'classification.primitiveRadius');
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
    return;
  }

  const expectedTripleId = `PT-R${r.toString()}-K${kVal.toString()}-X${x.toString()}`;
  if (cls.tripleId !== expectedTripleId) {
    errors.push(`Classification tripleId "${cls.tripleId}" does not match "${expectedTripleId}"`);
  }

  if (kVal * r0Val !== r) {
    errors.push(
      `Classification scale mismatch: k * primitiveRadius = ${(kVal * r0Val).toString()} != r (${r.toString()})`
    );
  }

  const expectedPrimitive = kVal === 1n;
  if (cls.isPrimitive !== expectedPrimitive) {
    errors.push(
      `Classification isPrimitive=${String(cls.isPrimitive)} contradicts k=${kVal.toString()}`
    );
  }

  const gcdSide = gcdBigInt(gcdBigInt(a, b), c);
  if (gcdSide !== kVal) {
    errors.push(
      `Classification k=${kVal.toString()} does not match gcd(a,b,c)=${gcdSide.toString()}`
    );
  }

  const x0 = x / kVal;
  const y0 = y / kVal;
  const expectedPrimId = `PT-R${r0Val.toString()}-K1-X${x0.toString()}`;
  if (cls.primId !== expectedPrimId) {
    errors.push(`Classification primId "${cls.primId}" does not match "${expectedPrimId}"`);
  }

  // Validate M1-M5 Euclid parameters: m > n >= 1, gcd(m,n)=1, m+n odd, u=n, v=m-n, r=k*u*v
  try {
    const m = parsePositiveExactInt(cls.euclid.m, 'classification.euclid.m');
    const n = parsePositiveExactInt(cls.euclid.n, 'classification.euclid.n');
    const u = parsePositiveExactInt(cls.euclid.u, 'classification.euclid.u');
    const v = parsePositiveExactInt(cls.euclid.v, 'classification.euclid.v');

    if (n !== u || m !== u + v || m <= n || gcdBigInt(m, n) !== 1n || ((m + n) & 1n) !== 1n) {
      errors.push(
        `Classification Euclid parameters (m=${m.toString()}, n=${n.toString()}, u=${u.toString()}, v=${v.toString()}) violate M1-M5 Euclid invariants`
      );
    }

    const rFromUv = kVal * u * v;
    if (rFromUv !== r) {
      errors.push(
        `Classification Euclid inradius k*u*v=${rFromUv.toString()} != r=${r.toString()}`
      );
    }

    const vSq = v * v;
    const twoUSq = 2n * u * u;
    const matchesShifts = (x0 === vSq && y0 === twoUSq) || (x0 === twoUSq && y0 === vSq);
    if (!matchesShifts) {
      errors.push(
        `Classification Euclid shifts (v^2=${vSq.toString()}, 2u^2=${twoUSq.toString()}) do not match primitive shifts (x0=${x0.toString()}, y0=${y0.toString()})`
      );
    }

    const leg1 = kVal * (m * m - n * n);
    const leg2 = 2n * kVal * m * n;
    const hyp = kVal * (m * m + n * n);
    const sortedLegA = leg1 < leg2 ? leg1 : leg2;
    const sortedLegB = leg1 < leg2 ? leg2 : leg1;
    if (sortedLegA !== a || sortedLegB !== b || hyp !== c) {
      errors.push('Classification Euclid parameters (m, n) do not reconstruct (a, b, c)');
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  if (cls.sporn) {
    try {
      const sx = parseExactRational(cls.sporn.spornX, 'classification.sporn.spornX');
      const sy = parseExactRational(cls.sporn.spornY, 'classification.sporn.spornY');
      const r0Sporn = parsePositiveExactInt(cls.sporn.rayBaseR0, 'classification.sporn.rayBaseR0');
      if (r0Sporn !== r0Val) {
        errors.push('Classification sporn.rayBaseR0 does not match primitiveRadius');
      }
      const expSx = makeExactRational(x, r);
      const expSy = makeExactRational(y, r);
      if (sx.num !== BigInt(expSx.num) || sx.den !== BigInt(expSx.den)) {
        errors.push('Classification sporn.spornX does not equal x / r');
      }
      if (sy.num !== BigInt(expSy.num) || sy.den !== BigInt(expSy.den)) {
        errors.push('Classification sporn.spornY does not equal y / r');
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (cls.berggren) {
    if (!isCanonicalIntString(cls.berggren.treeDepth)) {
      errors.push('Classification berggren.treeDepth must be a canonical integer string');
    } else {
      const depth = parseExactInt(cls.berggren.treeDepth, 'classification.berggren.treeDepth');
      if (depth < 0n) {
        errors.push('Classification berggren.treeDepth cannot be negative');
      }
      if (BigInt(cls.berggren.canonWord.length) !== depth) {
        errors.push('Classification berggren.treeDepth does not equal canonWord.length');
      }
    }
  }
}

export function evaluateDiscreteInvariants(
  passport: Pick<
    TgpDiscretePassport,
    'metadata' | 'identification' | 'tolerance' | 'geometry' | 'incircle' | 'classification'
  >,
  tgpIdCheck: TgpInvariantCheck
): {
  readonly checks: readonly TgpInvariantCheck[];
  readonly structuralErrors: readonly string[];
} {
  const structuralErrors: string[] = [];

  if (passport.metadata.exactness !== 'EXACT_INTEGER_STRING') {
    structuralErrors.push(
      `DISCRETE passport exactness must be "EXACT_INTEGER_STRING", got "${String(passport.metadata.exactness)}"`
    );
  }
  if (passport.tolerance !== null && passport.tolerance !== undefined) {
    structuralErrors.push('DISCRETE passport must have tolerance = null');
  }

  const g = passport.geometry;
  const inc = passport.incircle;

  let a = 0n;
  let b = 0n;
  let c = 0n;
  let perimeter = 0n;
  let semiPerimeter = 0n;
  let areaS = 0n;
  let r = 0n;
  let D = 0n;
  let twoRSquared = 0n;
  let x = 0n;
  let y = 0n;
  let tangentSegA = 0n;
  let tangentSegB = 0n;
  let tangentSegC = 0n;

  let parseOk = true;
  try {
    a = parsePositiveExactInt(g.a, 'geometry.a');
    b = parsePositiveExactInt(g.b, 'geometry.b');
    c = parsePositiveExactInt(g.c, 'geometry.c');
    perimeter = parsePositiveExactInt(g.perimeter, 'geometry.perimeter');
    semiPerimeter = parsePositiveExactInt(g.semiPerimeter, 'geometry.semiPerimeter');
    areaS = parsePositiveExactInt(g.areaS, 'geometry.areaS');
    r = parsePositiveExactInt(inc.r, 'incircle.r');
    D = parsePositiveExactInt(inc.D, 'incircle.D');
    twoRSquared = parsePositiveExactInt(inc.twoRSquared, 'incircle.twoRSquared');
    x = parsePositiveExactInt(inc.x, 'incircle.x');
    y = parsePositiveExactInt(inc.y, 'incircle.y');
    tangentSegA = parsePositiveExactInt(inc.tangentSegA, 'incircle.tangentSegA');
    tangentSegB = parsePositiveExactInt(inc.tangentSegB, 'incircle.tangentSegB');
    tangentSegC = parsePositiveExactInt(inc.tangentSegC, 'incircle.tangentSegC');
  } catch (err) {
    parseOk = false;
    structuralErrors.push(err instanceof Error ? err.message : String(err));
  }

  let subA = { num: 0n, den: 1n };
  let subB = { num: 0n, den: 1n };
  let subC = { num: 0n, den: 1n };
  let shapeRatio = { num: 0n, den: 1n };
  let formT = { num: 0n, den: 1n };
  let asymQ = { num: 0n, den: 1n };
  let sinA = { num: 0n, den: 1n };
  let cosA = { num: 0n, den: 1n };
  let tanA = { num: 0n, den: 1n };
  let tanHalfA = { num: 0n, den: 1n };
  let tanHalfB = { num: 0n, den: 1n };
  let normS = { num: 0n, den: 1n };
  let normP = { num: 0n, den: 1n };

  try {
    subA = parseExactRational(g.subtriangleAreaA, 'geometry.subtriangleAreaA');
    subB = parseExactRational(g.subtriangleAreaB, 'geometry.subtriangleAreaB');
    subC = parseExactRational(g.subtriangleAreaC, 'geometry.subtriangleAreaC');
    shapeRatio = parseExactRational(g.shapeRatio, 'geometry.shapeRatio');
    formT = parseExactRational(g.formT, 'geometry.formT');
    asymQ = parseExactRational(g.asymQ, 'geometry.asymQ');
    sinA = parseExactRational(g.sinA, 'geometry.sinA');
    cosA = parseExactRational(g.cosA, 'geometry.cosA');
    tanA = parseExactRational(g.tanA, 'geometry.tanA');
    tanHalfA = parseExactRational(g.tanHalfA, 'geometry.tanHalfA');
    tanHalfB = parseExactRational(g.tanHalfB, 'geometry.tanHalfB');
    normS = parseExactRational(inc.normS, 'incircle.normS');
    normP = parseExactRational(inc.normP, 'incircle.normP');
  } catch (err) {
    parseOk = false;
    structuralErrors.push(err instanceof Error ? err.message : String(err));
  }

  // TGP-INV-01
  const inv01Ok =
    parseOk && a + b > c && a + c > b && b + c > a && c > a && c > b;
  const inv01: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-01',
    name: 'Positivity and strict triangle inequality',
    passed: inv01Ok,
    detail: inv01Ok
      ? 'Exact positive integers satisfy strict triangle inequality'
      : 'Failed exact integer positivity or triangle inequality',
    residual: inv01Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-02
  const pythRes = a * a + b * b - c * c;
  const inv02Ok = parseOk && pythRes === 0n;
  const inv02: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-02',
    name: 'Exact Pythagorean identity (a^2 + b^2 = c^2)',
    passed: inv02Ok,
    detail: inv02Ok
      ? 'Exact BigInt check a^2 + b^2 === c^2 passed'
      : `Exact Pythagorean residual ${(pythRes < 0n ? -pythRes : pythRes).toString()} != 0`,
    residual: parseOk ? (pythRes < 0n ? -pythRes : pythRes).toString() : 'PARSE_ERROR',
  });

  // TGP-INV-03
  const inradRes = 2n * r - (a + b - c);
  const inv03Ok = parseOk && inradRes === 0n && r * (a + b + c) === a * b;
  const inv03: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-03',
    name: 'Exact inradius identity (2r = a + b - c)',
    passed: inv03Ok,
    detail: inv03Ok
      ? 'Exact BigInt check 2r === a + b - c and r(a+b+c) === ab passed'
      : 'Exact inradius mismatch',
    residual: parseOk ? (inradRes < 0n ? -inradRes : inradRes).toString() : 'PARSE_ERROR',
  });

  // TGP-INV-04
  const inv04Ok =
    parseOk &&
    D === 2n * r &&
    twoRSquared === 2n * r * r &&
    x === c - b &&
    y === c - a &&
    x === a - 2n * r &&
    y === b - 2n * r &&
    x * y === twoRSquared;
  const inv04: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-04',
    name: 'Exact hyperbola shifts & diameter (D = 2r, xy = 2r^2)',
    passed: inv04Ok,
    detail: inv04Ok
      ? 'Exact BigInt shifts x, y and xy === 2r^2 verified'
      : 'Exact diameter or hyperbola shift mismatch',
    residual: inv04Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-05
  const inv05Ok =
    parseOk &&
    perimeter === a + b + c &&
    perimeter === 2n * semiPerimeter &&
    semiPerimeter === 3n * r + x + y &&
    tangentSegA === semiPerimeter - a &&
    tangentSegB === semiPerimeter - b &&
    tangentSegC === r;
  const inv05: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-05',
    name: 'Exact perimeter, semi-perimeter & tangent segments',
    passed: inv05Ok,
    detail: inv05Ok
      ? 'Exact P=2p and vertex tangent segments (p-a, p-b, r) verified'
      : 'Exact perimeter or tangent segment mismatch',
    residual: inv05Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-06
  const sumSub = exactRationalAdd(exactRationalAdd(subA, subB), subC);
  const expSubA = makeExactRational(a * r, 2n);
  const expSubB = makeExactRational(b * r, 2n);
  const expSubC = makeExactRational(c * r, 2n);
  const inv06Ok =
    parseOk &&
    2n * areaS === a * b &&
    areaS === semiPerimeter * r &&
    exactRationalEquals(subA, { num: BigInt(expSubA.num), den: BigInt(expSubA.den) }) &&
    exactRationalEquals(subB, { num: BigInt(expSubB.num), den: BigInt(expSubB.den) }) &&
    exactRationalEquals(subC, { num: BigInt(expSubC.num), den: BigInt(expSubC.den) }) &&
    sumSub.den === 1n &&
    sumSub.num === areaS;
  const inv06: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-06',
    name: 'Exact area & subtriangle partition (S = ab/2 = pr = S_A+S_B+S_C)',
    passed: inv06Ok,
    detail: inv06Ok
      ? 'Exact integer area matches subtriangle rational sum'
      : 'Exact area partition mismatch',
    residual: inv06Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-07
  const sinSq = exactRationalMul(sinA, sinA);
  const cosSq = exactRationalMul(cosA, cosA);
  const pythUnit = exactRationalAdd(sinSq, cosSq);
  const expSin = makeExactRational(a, c);
  const expCos = makeExactRational(b, c);
  const expTan = makeExactRational(a, b);
  const expForm = makeExactRational(b, a);
  const expAsym = makeExactRational(b - a, a + b);
  const expThA = makeExactRational(r, r + y);
  const expThB = makeExactRational(r, r + x);

  const inv07Ok =
    parseOk &&
    g.shapeRatioDefinition === 'a / b' &&
    pythUnit.num === 1n &&
    pythUnit.den === 1n &&
    exactRationalEquals(sinA, { num: BigInt(expSin.num), den: BigInt(expSin.den) }) &&
    exactRationalEquals(cosA, { num: BigInt(expCos.num), den: BigInt(expCos.den) }) &&
    exactRationalEquals(tanA, { num: BigInt(expTan.num), den: BigInt(expTan.den) }) &&
    exactRationalEquals(shapeRatio, { num: BigInt(expTan.num), den: BigInt(expTan.den) }) &&
    exactRationalEquals(formT, { num: BigInt(expForm.num), den: BigInt(expForm.den) }) &&
    exactRationalEquals(asymQ, { num: BigInt(expAsym.num), den: BigInt(expAsym.den) }) &&
    exactRationalEquals(tanHalfA, { num: BigInt(expThA.num), den: BigInt(expThA.den) }) &&
    exactRationalEquals(tanHalfB, { num: BigInt(expThB.num), den: BigInt(expThB.den) });
  const inv07: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-07',
    name: 'Exact rational trigonometric & shapeRatio invariants',
    passed: inv07Ok,
    detail: inv07Ok
      ? 'Exact rational sinA^2 + cosA^2 === 1 and shapeRatio === a/b verified'
      : 'Exact rational trigonometric or shapeRatio mismatch',
    residual: inv07Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-08
  const expNormS = makeExactRational(areaS, r * r);
  const expNormP = makeExactRational(perimeter, r);
  const twoTimesNormS = exactRationalMul({ num: 2n, den: 1n }, normS);
  const inv08Ok =
    parseOk &&
    exactRationalEquals(normS, { num: BigInt(expNormS.num), den: BigInt(expNormS.den) }) &&
    exactRationalEquals(normP, { num: BigInt(expNormP.num), den: BigInt(expNormP.den) }) &&
    exactRationalEquals(normP, twoTimesNormS);
  const inv08: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-08',
    name: 'Exact normalized Sporn coupling (normP = 2 * normS)',
    passed: inv08Ok,
    detail: inv08Ok
      ? 'Exact rational normP === 2 * normS verified'
      : 'Exact Sporn coupling mismatch',
    residual: inv08Ok ? '0' : 'NONZERO',
  });

  // TGP-INV-09: Canonical discrete ordering (0 < a < b < c) & optional classification consistency
  if (parseOk && !(0n < a && a < b && b < c)) {
    structuralErrors.push(
      `DISCRETE canonical leg order requires 0 < a < b < c, got (${a.toString()}, ${b.toString()}, ${c.toString()})`
    );
  }
  if (g.legOrdering !== 'A_LT_B') {
    structuralErrors.push(`DISCRETE geometry.legOrdering must be "A_LT_B", got "${String(g.legOrdering)}"`);
  }
  if (parseOk && passport.classification !== null && passport.classification !== undefined) {
    validateDiscreteClassification(
      passport.classification,
      a,
      b,
      c,
      r,
      D,
      x,
      y,
      structuralErrors
    );
  }

  const inv09Ok =
    parseOk &&
    passport.identification.domain === 'DISCRETE' &&
    passport.metadata.exactness === 'EXACT_INTEGER_STRING' &&
    passport.tolerance === null &&
    g.legOrdering === 'A_LT_B' &&
    0n < a &&
    a < b &&
    b < c &&
    structuralErrors.length === 0;
  const inv09: TgpInvariantCheck = Object.freeze({
    id: 'TGP-INV-09',
    name: 'Discrete ordering (a < b < c), domain purity & M1-M5 classification consistency',
    passed: inv09Ok,
    detail: inv09Ok
      ? 'Exact integer canonical ordering and classification (if present) verified'
      : 'Discrete ordering, domain purity, or classification check failed',
    residual: inv09Ok ? '0' : 'NONZERO',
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
