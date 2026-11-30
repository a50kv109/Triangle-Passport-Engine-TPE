/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { classifyRadius } from '../core/classification/index.ts';
import {
  exactSqrtBigInt,
  solvePositiveBigIntQuadratic,
  tryParseExactBigInt,
  tryParseFloatValue,
  tryParsePositiveExactBigInt,
} from './exactHelpers.ts';
import type {
  AngleUnit,
  ComputationMode,
  ContradictionDiagnostic,
  ExactTriangleValues,
  FamilySearchConstraints,
  FamilySearchResult,
  NumericInput,
  PartialTriangleInput,
  Point2D,
  SolveTriangleResult,
  SuggestedCorrection,
  TriangleInput,
  TriangleInputSides,
  TriangleInputVertices,
  TriangleSolution,
} from './types.ts';

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;
const DEFAULT_ABS_TOL = 1e-9;
const DEFAULT_REL_TOL = 1e-9;

function withinTol(actual: number, expected: number, absTol = DEFAULT_ABS_TOL, relTol = DEFAULT_REL_TOL): boolean {
  const diff = Math.abs(actual - expected);
  const scale = Math.max(1, Math.abs(actual), Math.abs(expected));
  return Number.isFinite(diff) && diff <= Math.max(absTol, relTol * scale);
}

function getLegOrdering(A: number, B: number, absTol = DEFAULT_ABS_TOL): 'A_LT_B' | 'A_EQ_B' | 'A_GT_B' {
  if (Math.abs(A - B) <= absTol * Math.max(1, A, B)) {
    return 'A_EQ_B';
  }
  return A < B ? 'A_LT_B' : 'A_GT_B';
}

function getLegOrderingBigInt(A: bigint, B: bigint): 'A_LT_B' | 'A_EQ_B' | 'A_GT_B' {
  if (A < B) return 'A_LT_B';
  if (A > B) return 'A_GT_B';
  return 'A_EQ_B';
}

function buildExactSolution(
  A: bigint,
  B: bigint,
  C: bigint,
  knownParameters: string[],
  worldVertices?: { A: Point2D; B: Point2D; C: Point2D },
  externalRef?: string | null,
  origin?: string
): TriangleSolution {
  const r = (A + B - C) / 2n;
  const S = (A * B) / 2n;
  const P = A + B + C;
  const p = P / 2n;

  const aNum = Number(A);
  const bNum = Number(B);
  const cNum = Number(C);
  const alphaRad = Math.atan2(aNum, bNum);
  const betaRad = Math.atan2(bNum, aNum);
  const alphaDeg = alphaRad * RAD2DEG;
  const betaDeg = betaRad * RAD2DEG;

  const allParams = ['A', 'B', 'C', 'alpha', 'beta', 'gamma', 'r', 'S', 'P', 'p'];
  const reconstructedParameters = allParams.filter((k) => !knownParameters.includes(k));

  const exactValues: ExactTriangleValues = {
    A: A.toString(),
    B: B.toString(),
    C: C.toString(),
    r: r.toString(),
    S: S.toString(),
    P: P.toString(),
    p: p.toString(),
  };

  return {
    A: aNum,
    B: bNum,
    C: cNum,
    alphaDeg,
    alphaRad,
    betaDeg,
    betaRad,
    gammaDeg: 90,
    gammaRad: Math.PI / 2,
    r: Number(r),
    S: Number(S),
    P: Number(P),
    p: Number(p),
    mode: 'EXACT',
    isExact: true,
    exactValues,
    legOrdering: getLegOrderingBigInt(A, B),
    knownParameters,
    reconstructedParameters,
    worldVertices,
    externalRef: externalRef ?? null,
    origin,
  };
}

function buildApproxSolution(
  A: number,
  B: number,
  C: number,
  knownParameters: string[],
  worldVertices?: { A: Point2D; B: Point2D; C: Point2D },
  externalRef?: string | null,
  origin?: string
): TriangleSolution {
  const P = A + B + C;
  const p = P / 2;
  // Cancellation-free inradius formula from canonicalFourCircles
  const r = (A / P) * B;
  const S = 0.5 * A * B;
  const alphaRad = Math.atan2(A, B);
  const betaRad = Math.atan2(B, A);
  const alphaDeg = alphaRad * RAD2DEG;
  const betaDeg = betaRad * RAD2DEG;

  const allParams = ['A', 'B', 'C', 'alpha', 'beta', 'gamma', 'r', 'S', 'P', 'p'];
  const reconstructedParameters = allParams.filter((k) => !knownParameters.includes(k));

  return {
    A,
    B,
    C,
    alphaDeg,
    alphaRad,
    betaDeg,
    betaRad,
    gammaDeg: 90,
    gammaRad: Math.PI / 2,
    r,
    S,
    P,
    p,
    mode: 'APPROXIMATE',
    isExact: false,
    legOrdering: getLegOrdering(A, B),
    knownParameters,
    reconstructedParameters,
    worldVertices,
    externalRef: externalRef ?? null,
    origin,
  };
}

function isTriangleInputSides(input: TriangleInput): input is TriangleInputSides {
  return (input as TriangleInputSides).mode === 'SIDES';
}

function isTriangleInputVertices(input: TriangleInput): input is TriangleInputVertices {
  return (input as TriangleInputVertices).mode === 'VERTICES';
}

export function normalizeToPartialInput(input: TriangleInput): {
  partial: PartialTriangleInput;
  originalSnapshot: Record<string, unknown>;
} {
  if (isTriangleInputSides(input)) {
    const partial: PartialTriangleInput = {
      mode: 'PARTIAL',
      A: input.a,
      B: input.b,
      C: input.c,
      r: input.r,
      externalRef: input.externalRef,
      origin: 'LEGACY_SIDES_INPUT',
    };
    return {
      partial,
      originalSnapshot: { mode: 'SIDES', a: input.a, b: input.b, c: input.c, r: input.r },
    };
  }
  if (isTriangleInputVertices(input)) {
    const partial: PartialTriangleInput = {
      mode: 'PARTIAL',
      vertices: {
        A: input.A as [NumericInput, NumericInput],
        B: input.B as [NumericInput, NumericInput],
        C: input.C as [NumericInput, NumericInput],
      },
      externalRef: input.externalRef,
      origin: 'VERTICES_INPUT',
    };
    return {
      partial,
      originalSnapshot: { mode: 'VERTICES', A: input.A, B: input.B, C: input.C },
    };
  }
  return {
    partial: { ...input, mode: 'PARTIAL' },
    originalSnapshot: { ...input } as Record<string, unknown>,
  };
}

interface ParsedPartialParams {
  A: number | null;
  B: number | null;
  C: number | null;
  r: number | null;
  S: number | null;
  P: number | null;
  p: number | null;
  alphaRad: number | null;
  betaRad: number | null;
  gammaRad: number | null;
  bigA: bigint | null;
  bigB: bigint | null;
  bigC: bigint | null;
  bigR: bigint | null;
  bigS: bigint | null;
  bigP: bigint | null;
  bigp: bigint | null;
  angleUnit: AngleUnit;
  knownParameters: string[];
  absTol: number;
  relTol: number;
}

export interface ConstraintValidationResult {
  valid: boolean;
  error?: string;
  parsed?: ParsedPartialParams;
}

export function validateTriangleConstraints(input: TriangleInput): ConstraintValidationResult {
  if (typeof input !== 'object' || input === null) {
    return { valid: false, error: 'Input must be a non-null object' };
  }

  const { partial } = normalizeToPartialInput(input);
  const angleUnit: AngleUnit = partial.angleUnit ?? 'deg';
  if (angleUnit !== 'deg' && angleUnit !== 'rad') {
    return { valid: false, error: `Unsupported angleUnit "${String(angleUnit)}"; expected "deg" or "rad"` };
  }

  const absTol = partial.tolerance?.absTol ?? DEFAULT_ABS_TOL;
  const relTol = partial.tolerance?.relTol ?? DEFAULT_REL_TOL;
  if (!Number.isFinite(absTol) || absTol <= 0 || !Number.isFinite(relTol) || relTol <= 0) {
    return { valid: false, error: 'Tolerances absTol and relTol must be positive finite numbers' };
  }

  const knownParameters: string[] = [];

  const parseScalar = (val: NumericInput | undefined, name: string): { f: number | null; b: bigint | null; err?: string } => {
    if (val === undefined) return { f: null, b: null };
    const f = tryParseFloatValue(val);
    if (f === null || f <= 0) {
      return { f: null, b: null, err: `Parameter ${name} must be a strictly positive finite number, got ${String(val)}` };
    }
    knownParameters.push(name);
    const b = tryParsePositiveExactBigInt(val);
    return { f, b };
  };

  const pA = parseScalar(partial.A, 'A');
  if (pA.err) return { valid: false, error: pA.err };
  const pB = parseScalar(partial.B, 'B');
  if (pB.err) return { valid: false, error: pB.err };
  const pC = parseScalar(partial.C, 'C');
  if (pC.err) return { valid: false, error: pC.err };
  const pR = parseScalar(partial.r, 'r');
  if (pR.err) return { valid: false, error: pR.err };
  const pS = parseScalar(partial.S, 'S');
  if (pS.err) return { valid: false, error: pS.err };
  const pP = parseScalar(partial.P, 'P');
  if (pP.err) return { valid: false, error: pP.err };
  const pp = parseScalar(partial.p, 'p');
  if (pp.err) return { valid: false, error: pp.err };

  const parseAngle = (val: number | undefined, name: 'alpha' | 'beta'): { rad: number | null; err?: string } => {
    if (val === undefined) return { rad: null };
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return { rad: null, err: `Angle ${name} must be a finite number` };
    }
    const rad = angleUnit === 'deg' ? val * DEG2RAD : val;
    if (rad <= 0 || rad >= Math.PI / 2) {
      return {
        rad: null,
        err: `Acute angle ${name} must be strictly between 0 and ${angleUnit === 'deg' ? '90°' : 'π/2 rad'}, got ${val}`,
      };
    }
    knownParameters.push(name);
    return { rad };
  };

  const pAlpha = parseAngle(partial.alpha, 'alpha');
  if (pAlpha.err) return { valid: false, error: pAlpha.err };
  const pBeta = parseAngle(partial.beta, 'beta');
  if (pBeta.err) return { valid: false, error: pBeta.err };

  let gammaRad: number | null = null;
  if (partial.gamma !== undefined) {
    if (typeof partial.gamma !== 'number' || !Number.isFinite(partial.gamma)) {
      return { valid: false, error: 'Angle gamma must be a finite number' };
    }
    gammaRad = angleUnit === 'deg' ? partial.gamma * DEG2RAD : partial.gamma;
    knownParameters.push('gamma');
  }

  return {
    valid: true,
    parsed: {
      A: pA.f,
      B: pB.f,
      C: pC.f,
      r: pR.f,
      S: pS.f,
      P: pP.f,
      p: pp.f,
      alphaRad: pAlpha.rad,
      betaRad: pBeta.rad,
      gammaRad,
      bigA: pA.b,
      bigB: pB.b,
      bigC: pC.b,
      bigR: pR.b,
      bigS: pS.b,
      bigP: pP.b,
      bigp: pp.b,
      angleUnit,
      knownParameters,
      absTol,
      relTol,
    },
  };
}

function solveFromVertices(
  vertices: NonNullable<PartialTriangleInput['vertices']>,
  originalSnapshot: Record<string, unknown>,
  absTol: number,
  relTol: number,
  externalRef?: string | null,
  origin?: string
): SolveTriangleResult {
  const coords = [vertices.A, vertices.B, vertices.C];
  const parsedFloat: [Point2D, Point2D, Point2D] = [
    { x: tryParseFloatValue(coords[0][0]) ?? NaN, y: tryParseFloatValue(coords[0][1]) ?? NaN },
    { x: tryParseFloatValue(coords[1][0]) ?? NaN, y: tryParseFloatValue(coords[1][1]) ?? NaN },
    { x: tryParseFloatValue(coords[2][0]) ?? NaN, y: tryParseFloatValue(coords[2][1]) ?? NaN },
  ];

  for (const pt of parsedFloat) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
      return {
        status: 'INVALID_INPUT',
        explanation: 'All vertex coordinates (x, y) must be finite numbers.',
        originalInput: originalSnapshot,
      };
    }
  }

  const [pA, pB, pC] = parsedFloat;
  const lenAB2 = (pB.x - pA.x) ** 2 + (pB.y - pA.y) ** 2;
  const lenBC2 = (pC.x - pB.x) ** 2 + (pC.y - pB.y) ** 2;
  const lenCA2 = (pA.x - pC.x) ** 2 + (pA.y - pC.y) ** 2;

  if (lenAB2 <= absTol * absTol || lenBC2 <= absTol * absTol || lenCA2 <= absTol * absTol) {
    return {
      status: 'NO_SOLUTION',
      explanation: 'Vertices are degenerate (two or more vertices coincide).',
      originalInput: originalSnapshot,
    };
  }

  // Determine which vertex carries the 90-degree angle
  let rightVertexRole: 'A' | 'B' | 'C' | null = null;
  if (withinTol(lenAB2 + lenBC2, lenCA2, absTol, relTol)) {
    rightVertexRole = 'B';
  } else if (withinTol(lenBC2 + lenCA2, lenAB2, absTol, relTol)) {
    rightVertexRole = 'C';
  } else if (withinTol(lenCA2 + lenAB2, lenBC2, absTol, relTol)) {
    rightVertexRole = 'A';
  }

  if (rightVertexRole === null) {
    return {
      status: 'NO_SOLUTION',
      explanation: 'The provided 2D vertices do not form a right-angled triangle (Pythagorean condition failed).',
      originalInput: originalSnapshot,
      contradictions: [
        {
          violatedCondition: 'RIGHT_ANGLE_AT_VERTEX',
          message: `Squared edge lengths (|AB|^2=${lenAB2.toFixed(4)}, |BC|^2=${lenBC2.toFixed(4)}, |CA|^2=${lenCA2.toFixed(4)}) do not satisfy a^2 + b^2 = c^2.`,
          originalInput: originalSnapshot,
          suggestedCorrections: [],
        },
      ],
    };
  }

  // Map vertices into canonical opposite-side roles (V_C = right vertex, sideA = |V_B V_C|, sideB = |V_A V_C|)
  let vA: Point2D;
  let vB: Point2D;
  let vC: Point2D;
  let legAIdx: [0 | 1 | 2, 0 | 1 | 2];
  let legBIdx: [0 | 1 | 2, 0 | 1 | 2];
  let hypIdx: [0 | 1 | 2, 0 | 1 | 2];

  if (rightVertexRole === 'C') {
    vA = pA;
    vB = pB;
    vC = pC;
    legAIdx = [1, 2]; // |BC|
    legBIdx = [0, 2]; // |AC|
    hypIdx = [0, 1]; // |AB|
  } else if (rightVertexRole === 'B') {
    vC = pB;
    vA = pC;
    vB = pA;
    legAIdx = [0, 1]; // |AB|
    legBIdx = [1, 2]; // |BC|
    hypIdx = [0, 2]; // |AC|
  } else {
    vC = pA;
    vA = pB;
    vB = pC;
    legAIdx = [0, 2]; // |AC|
    legBIdx = [0, 1]; // |AB|
    hypIdx = [1, 2]; // |BC|
  }

  // Strict exactness check: ONLY if all 6 coordinates are exact integers AND BigInt squared distances are perfect squares AND (A+B-C) is positive even
  const bigCoords = coords.map(([x, y]) => [tryParseExactBigInt(x), tryParseExactBigInt(y)] as const);
  const allCoordsInt = bigCoords.every(([bx, by]) => bx !== null && by !== null);

  if (allCoordsInt) {
    const bigSqDist = (i: 0 | 1 | 2, j: 0 | 1 | 2): bigint => {
      const dx = bigCoords[i][0]! - bigCoords[j][0]!;
      const dy = bigCoords[i][1]! - bigCoords[j][1]!;
      return dx * dx + dy * dy;
    };
    const sqA = bigSqDist(legAIdx[0], legAIdx[1]);
    const sqB = bigSqDist(legBIdx[0], legBIdx[1]);
    const sqC = bigSqDist(hypIdx[0], hypIdx[1]);

    if (sqA + sqB === sqC) {
      const sideA = exactSqrtBigInt(sqA);
      const sideB = exactSqrtBigInt(sqB);
      const sideC = exactSqrtBigInt(sqC);
      if (sideA !== null && sideB !== null && sideC !== null) {
        const twoR = sideA + sideB - sideC;
        if (twoR > 0n && (twoR & 1n) === 0n) {
          const sol = buildExactSolution(
            sideA,
            sideB,
            sideC,
            ['vertices'],
            { A: vA, B: vB, C: vC },
            externalRef,
            origin ?? 'VERTICES_EXACT'
          );
          return {
            status: 'UNIQUE',
            explanation: `Reconstructed exact right triangle from integer 2D coordinates (right angle at input vertex ${rightVertexRole}).`,
            solution: sol,
            originalInput: originalSnapshot,
          };
        }
      }
    }
  }

  const sideAFloat = Math.hypot(vB.x - vC.x, vB.y - vC.y);
  const sideBFloat = Math.hypot(vA.x - vC.x, vA.y - vC.y);
  const sideCFloat = Math.hypot(vB.x - vA.x, vB.y - vA.y);

  const sol = buildApproxSolution(
    sideAFloat,
    sideBFloat,
    sideCFloat,
    ['vertices'],
    { A: vA, B: vB, C: vC },
    externalRef,
    origin ?? 'VERTICES_CONTINUOUS'
  );

  return {
    status: 'UNIQUE',
    explanation: `Reconstructed continuous right triangle from 2D coordinates (right angle at input vertex ${rightVertexRole}).`,
    solution: sol,
    originalInput: originalSnapshot,
  };
}

function checkContradictions(
  candidate: TriangleSolution,
  parsed: ParsedPartialParams,
  originalSnapshot: Record<string, unknown>
): ContradictionDiagnostic[] {
  const contradictions: ContradictionDiagnostic[] = [];
  const { absTol, relTol } = parsed;

  if (parsed.A !== null && !withinTol(parsed.A, candidate.A, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'SIDE_A_CONSISTENCY',
      message: `Given leg A=${parsed.A} contradicts reconstructed A=${candidate.A}.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'A', originalValue: parsed.A, suggestedValue: candidate.A, reason: 'Consistent leg A for remaining constraints' }],
    });
  }
  if (parsed.B !== null && !withinTol(parsed.B, candidate.B, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'SIDE_B_CONSISTENCY',
      message: `Given leg B=${parsed.B} contradicts reconstructed B=${candidate.B}.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'B', originalValue: parsed.B, suggestedValue: candidate.B, reason: 'Consistent leg B for remaining constraints' }],
    });
  }
  if (parsed.C !== null && !withinTol(parsed.C, candidate.C, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'PYTHAGOREAN_HYPOTENUSE',
      message: `For legs A=${candidate.A} and B=${candidate.B}, hypotenuse must be C=${candidate.C}. Given C=${parsed.C} violates A^2 + B^2 = C^2.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'C', originalValue: parsed.C, suggestedValue: candidate.C, reason: 'sqrt(A^2 + B^2)' }],
    });
  }
  if (parsed.r !== null && !withinTol(parsed.r, candidate.r, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'INCIRCLE_RADIUS_IDENTITY',
      message: `For triangle (${candidate.A}, ${candidate.B}, ${candidate.C}), inradius must be r=${candidate.r}. Given r=${parsed.r} violates r = (A + B - C)/2.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'r', originalValue: parsed.r, suggestedValue: candidate.r, reason: '(A + B - C) / 2' }],
    });
  }
  if (parsed.S !== null && !withinTol(parsed.S, candidate.S, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'AREA_CONSISTENCY',
      message: `Given area S=${parsed.S} contradicts reconstructed area S=${candidate.S} = A*B/2.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'S', originalValue: parsed.S, suggestedValue: candidate.S, reason: 'A * B / 2' }],
    });
  }
  if (parsed.P !== null && !withinTol(parsed.P, candidate.P, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'PERIMETER_CONSISTENCY',
      message: `Given perimeter P=${parsed.P} contradicts reconstructed P=${candidate.P} = A + B + C.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'P', originalValue: parsed.P, suggestedValue: candidate.P, reason: 'A + B + C' }],
    });
  }
  if (parsed.p !== null && !withinTol(parsed.p, candidate.p, absTol, relTol)) {
    contradictions.push({
      violatedCondition: 'SEMIPERIMETER_CONSISTENCY',
      message: `Given semiperimeter p=${parsed.p} contradicts reconstructed p=${candidate.p} = (A + B + C)/2.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'p', originalValue: parsed.p, suggestedValue: candidate.p, reason: '(A + B + C) / 2' }],
    });
  }
  if (parsed.alphaRad !== null && !withinTol(parsed.alphaRad, candidate.alphaRad, absTol, relTol)) {
    const valShown = parsed.angleUnit === 'deg' ? parsed.alphaRad * RAD2DEG : parsed.alphaRad;
    const expShown = parsed.angleUnit === 'deg' ? candidate.alphaDeg : candidate.alphaRad;
    contradictions.push({
      violatedCondition: 'ANGLE_ALPHA_CONSISTENCY',
      message: `Given alpha=${valShown}${parsed.angleUnit} contradicts reconstructed alpha=${expShown}${parsed.angleUnit}.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'alpha', originalValue: valShown, suggestedValue: expShown, reason: 'atan2(A, B)' }],
    });
  }
  if (parsed.betaRad !== null && !withinTol(parsed.betaRad, candidate.betaRad, absTol, relTol)) {
    const valShown = parsed.angleUnit === 'deg' ? parsed.betaRad * RAD2DEG : parsed.betaRad;
    const expShown = parsed.angleUnit === 'deg' ? candidate.betaDeg : candidate.betaRad;
    contradictions.push({
      violatedCondition: 'ANGLE_BETA_CONSISTENCY',
      message: `Given beta=${valShown}${parsed.angleUnit} contradicts reconstructed beta=${expShown}${parsed.angleUnit}.`,
      originalInput: originalSnapshot,
      suggestedCorrections: [{ field: 'beta', originalValue: valShown, suggestedValue: expShown, reason: 'atan2(B, A)' }],
    });
  }

  return contradictions;
}

/**
 * TriangleSolver: reconstructs a right triangle from full or partial geometric evidence.
 */
export function solveTriangle(input: TriangleInput): SolveTriangleResult {
  const { partial, originalSnapshot } = normalizeToPartialInput(input);

  // 1. Validate raw input types & domains
  const validation = validateTriangleConstraints(input);
  if (!validation.valid || !validation.parsed) {
    return {
      status: 'INVALID_INPUT',
      explanation: validation.error ?? 'Invalid triangle input parameters.',
      originalInput: originalSnapshot,
    };
  }

  const parsed = validation.parsed;
  const { absTol, relTol } = parsed;

  // 2. Check gamma = 90 deg if explicitly supplied
  if (parsed.gammaRad !== null && !withinTol(parsed.gammaRad, Math.PI / 2, absTol, relTol)) {
    const givenGamma = parsed.angleUnit === 'deg' ? parsed.gammaRad * RAD2DEG : parsed.gammaRad;
    const expectedGamma = parsed.angleUnit === 'deg' ? 90 : Math.PI / 2;
    return {
      status: 'NO_SOLUTION',
      explanation: `TPE solves right-angled triangles where gamma = ${expectedGamma} ${parsed.angleUnit}. Received gamma = ${givenGamma} ${parsed.angleUnit}.`,
      originalInput: originalSnapshot,
      contradictions: [
        {
          violatedCondition: 'RIGHT_ANGLE_GAMMA',
          message: `gamma must equal ${expectedGamma} ${parsed.angleUnit}.`,
          originalInput: originalSnapshot,
          suggestedCorrections: [{ field: 'gamma', originalValue: givenGamma, suggestedValue: expectedGamma, reason: 'Right triangle axiom' }],
        },
      ],
    };
  }

  // 3. Coordinate input takes precedence if provided
  if (partial.vertices) {
    const vRes = solveFromVertices(
      partial.vertices,
      originalSnapshot,
      absTol,
      relTol,
      partial.externalRef,
      partial.origin
    );
    if (vRes.status !== 'UNIQUE' || !vRes.solution) {
      return vRes;
    }
    const contradictions = checkContradictions(vRes.solution, parsed, originalSnapshot);
    if (contradictions.length > 0) {
      return {
        status: 'NO_SOLUTION',
        explanation: contradictions.map((c) => c.message).join(' '),
        contradictions,
        originalInput: originalSnapshot,
      };
    }
    return vRes;
  }

  // 4. Check P vs p consistency if both provided
  let effP = parsed.P;
  let effBigP = parsed.bigP;
  if (parsed.P !== null && parsed.p !== null) {
    if (!withinTol(parsed.P, 2 * parsed.p, absTol, relTol)) {
      return {
        status: 'NO_SOLUTION',
        explanation: `Given perimeter P=${parsed.P} contradicts semiperimeter p=${parsed.p} (must satisfy P = 2p).`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'PERIMETER_SEMIPERIMETER',
            message: `P must equal 2*p = ${2 * parsed.p}`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'P', originalValue: parsed.P, suggestedValue: 2 * parsed.p, reason: 'P = 2 * p' }],
          },
        ],
      };
    }
  } else if (parsed.P === null && parsed.p !== null) {
    effP = 2 * parsed.p;
    if (parsed.bigp !== null) {
      effBigP = 2n * parsed.bigp;
    }
  }

  // 5. Check alpha vs beta consistency if both provided
  let effAlphaRad = parsed.alphaRad;
  if (parsed.alphaRad !== null && parsed.betaRad !== null) {
    if (!withinTol(parsed.alphaRad + parsed.betaRad, Math.PI / 2, absTol, relTol)) {
      const aShown = parsed.angleUnit === 'deg' ? parsed.alphaRad * RAD2DEG : parsed.alphaRad;
      const bShown = parsed.angleUnit === 'deg' ? parsed.betaRad * RAD2DEG : parsed.betaRad;
      const bSuggested = parsed.angleUnit === 'deg' ? 90 - aShown : Math.PI / 2 - aShown;
      return {
        status: 'NO_SOLUTION',
        explanation: `Acute angles alpha=${aShown} and beta=${bShown} do not sum to ${parsed.angleUnit === 'deg' ? '90°' : 'π/2 rad'}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'ACUTE_ANGLES_COMPLEMENTARY',
            message: `alpha + beta must equal ${parsed.angleUnit === 'deg' ? '90°' : 'π/2 rad'}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'beta', originalValue: bShown, suggestedValue: bSuggested, reason: 'beta = 90 deg - alpha' }],
          },
        ],
      };
    }
  } else if (effAlphaRad === null && parsed.betaRad !== null) {
    effAlphaRad = Math.PI / 2 - parsed.betaRad;
  }

  const candidates: TriangleSolution[] = [];
  const contradictions: ContradictionDiagnostic[] = [];
  const known = parsed.knownParameters;
  const extRef = partial.externalRef ?? null;
  const origin = partial.origin ?? 'TRIANGLE_SOLVER';

  // Helper to push exact or approx solution
  const makeCandidate = (A: number, B: number, C: number, big?: [bigint, bigint, bigint]): TriangleSolution => {
    if (big) {
      return buildExactSolution(big[0], big[1], big[2], known, undefined, extRef, origin);
    }
    return buildApproxSolution(A, B, C, known, undefined, extRef, origin);
  };

  // --- Pair Resolution Strategy ---
  // Priority 1: A & B known
  if (parsed.A !== null && parsed.B !== null) {
    if (parsed.bigA !== null && parsed.bigB !== null) {
      const cSq = parsed.bigA * parsed.bigA + parsed.bigB * parsed.bigB;
      const bigC = exactSqrtBigInt(cSq);
      if (bigC !== null) {
        candidates.push(makeCandidate(parsed.A, parsed.B, Number(bigC), [parsed.bigA, parsed.bigB, bigC]));
      } else {
        candidates.push(makeCandidate(parsed.A, parsed.B, Math.hypot(parsed.A, parsed.B)));
      }
    } else {
      candidates.push(makeCandidate(parsed.A, parsed.B, Math.hypot(parsed.A, parsed.B)));
    }
  }
  // Priority 2: A & C known
  else if (parsed.A !== null && parsed.C !== null) {
    if (parsed.C <= parsed.A) {
      return {
        status: 'NO_SOLUTION',
        explanation: `Hypotenuse C=${parsed.C} must be strictly greater than leg A=${parsed.A}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'HYPOTENUSE_GT_LEG',
            message: `C must exceed A=${parsed.A}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'C', originalValue: parsed.C, suggestedValue: `> ${parsed.A}`, reason: 'Hypotenuse is the longest side' }],
          },
        ],
      };
    }
    if (parsed.bigA !== null && parsed.bigC !== null) {
      const bSq = parsed.bigC * parsed.bigC - parsed.bigA * parsed.bigA;
      const bigB = exactSqrtBigInt(bSq);
      if (bigB !== null) {
        candidates.push(makeCandidate(parsed.A, Number(bigB), parsed.C, [parsed.bigA, bigB, parsed.bigC]));
      } else {
        candidates.push(makeCandidate(parsed.A, Math.sqrt(parsed.C * parsed.C - parsed.A * parsed.A), parsed.C));
      }
    } else {
      candidates.push(makeCandidate(parsed.A, Math.sqrt(parsed.C * parsed.C - parsed.A * parsed.A), parsed.C));
    }
  }
  // Priority 3: B & C known
  else if (parsed.B !== null && parsed.C !== null) {
    if (parsed.C <= parsed.B) {
      return {
        status: 'NO_SOLUTION',
        explanation: `Hypotenuse C=${parsed.C} must be strictly greater than leg B=${parsed.B}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'HYPOTENUSE_GT_LEG',
            message: `C must exceed B=${parsed.B}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'C', originalValue: parsed.C, suggestedValue: `> ${parsed.B}`, reason: 'Hypotenuse is the longest side' }],
          },
        ],
      };
    }
    if (parsed.bigB !== null && parsed.bigC !== null) {
      const aSq = parsed.bigC * parsed.bigC - parsed.bigB * parsed.bigB;
      const bigA = exactSqrtBigInt(aSq);
      if (bigA !== null) {
        candidates.push(makeCandidate(Number(bigA), parsed.B, parsed.C, [bigA, parsed.bigB, parsed.bigC]));
      } else {
        candidates.push(makeCandidate(Math.sqrt(parsed.C * parsed.C - parsed.B * parsed.B), parsed.B, parsed.C));
      }
    } else {
      candidates.push(makeCandidate(Math.sqrt(parsed.C * parsed.C - parsed.B * parsed.B), parsed.B, parsed.C));
    }
  }
  // Priority 4: r & A known
  else if (parsed.r !== null && parsed.A !== null) {
    if (parsed.A <= 2 * parsed.r) {
      return {
        status: 'NO_SOLUTION',
        explanation: `For inradius r=${parsed.r}, leg A must be strictly greater than diameter 2r=${2 * parsed.r}. Got A=${parsed.A}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'INCIRCLE_DIAMETER_BOUND',
            message: `Leg A must satisfy A > 2r = ${2 * parsed.r}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'A', originalValue: parsed.A, suggestedValue: `> ${2 * parsed.r}`, reason: 'B = 2r(A - r) / (A - 2r) requires A > 2r' }],
          },
        ],
      };
    }
    let solvedExact = false;
    if (parsed.bigR !== null && parsed.bigA !== null) {
      const denom = parsed.bigA - 2n * parsed.bigR;
      const num = 2n * parsed.bigR * (parsed.bigA - parsed.bigR);
      if (denom > 0n && num % denom === 0n) {
        const bigB = num / denom;
        const bigC = exactSqrtBigInt(parsed.bigA * parsed.bigA + bigB * bigB);
        if (bigC !== null) {
          candidates.push(makeCandidate(parsed.A, Number(bigB), Number(bigC), [parsed.bigA, bigB, bigC]));
          solvedExact = true;
        }
      }
    }
    if (!solvedExact) {
      const B = (2 * parsed.r * (parsed.A - parsed.r)) / (parsed.A - 2 * parsed.r);
      const C = Math.hypot(parsed.A, B);
      candidates.push(makeCandidate(parsed.A, B, C));
    }
  }
  // Priority 5: r & B known
  else if (parsed.r !== null && parsed.B !== null) {
    if (parsed.B <= 2 * parsed.r) {
      return {
        status: 'NO_SOLUTION',
        explanation: `For inradius r=${parsed.r}, leg B must be strictly greater than diameter 2r=${2 * parsed.r}. Got B=${parsed.B}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'INCIRCLE_DIAMETER_BOUND',
            message: `Leg B must satisfy B > 2r = ${2 * parsed.r}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'B', originalValue: parsed.B, suggestedValue: `> ${2 * parsed.r}`, reason: 'A = 2r(B - r) / (B - 2r) requires B > 2r' }],
          },
        ],
      };
    }
    let solvedExact = false;
    if (parsed.bigR !== null && parsed.bigB !== null) {
      const denom = parsed.bigB - 2n * parsed.bigR;
      const num = 2n * parsed.bigR * (parsed.bigB - parsed.bigR);
      if (denom > 0n && num % denom === 0n) {
        const bigA = num / denom;
        const bigC = exactSqrtBigInt(bigA * bigA + parsed.bigB * parsed.bigB);
        if (bigC !== null) {
          candidates.push(makeCandidate(Number(bigA), parsed.B, Number(bigC), [bigA, parsed.bigB, bigC]));
          solvedExact = true;
        }
      }
    }
    if (!solvedExact) {
      const A = (2 * parsed.r * (parsed.B - parsed.r)) / (parsed.B - 2 * parsed.r);
      const C = Math.hypot(A, parsed.B);
      candidates.push(makeCandidate(A, parsed.B, C));
    }
  }
  // Priority 6: r & C known
  else if (parsed.r !== null && parsed.C !== null) {
    const r = parsed.r;
    const C = parsed.C;
    const minC = (2 + 2 * Math.SQRT2) * r;
    const sum = C + 2 * r;
    const prod = 2 * r * (C + r);
    const disc = sum * sum - 4 * prod; // C^2 - 4rC - 4r^2
    if (disc < -absTol * Math.max(1, C * C)) {
      return {
        status: 'NO_SOLUTION',
        explanation: `No right triangle exists with inradius r=${r} and hypotenuse C=${C}. Minimum admissible hypotenuse is (2 + 2*sqrt(2))*r ≈ ${minC.toFixed(6)}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'MIN_HYPOTENUSE_FOR_INCIRCLE',
            message: `C must satisfy C >= (2 + 2*sqrt(2))*r ≈ ${minC.toFixed(6)}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'C', originalValue: C, suggestedValue: `>= ${minC.toFixed(6)}`, reason: 'Isosceles limit A = B = (2+sqrt(2))r' }],
          },
        ],
      };
    }
    let solvedExact = false;
    if (parsed.bigR !== null && parsed.bigC !== null) {
      const roots = solvePositiveBigIntQuadratic(parsed.bigC + 2n * parsed.bigR, 2n * parsed.bigR * (parsed.bigC + parsed.bigR));
      if (roots) {
        const [leg1, leg2] = roots;
        candidates.push(makeCandidate(Number(leg1), Number(leg2), C, [leg1, leg2, parsed.bigC]));
        if (leg1 !== leg2) {
          candidates.push(makeCandidate(Number(leg2), Number(leg1), C, [leg2, leg1, parsed.bigC]));
        }
        solvedExact = true;
      }
    }
    if (!solvedExact) {
      const sqrtDisc = Math.sqrt(Math.max(0, disc));
      const leg1 = (sum - sqrtDisc) / 2;
      const leg2 = (sum + sqrtDisc) / 2;
      candidates.push(makeCandidate(leg1, leg2, C));
      if (!withinTol(leg1, leg2, absTol, relTol)) {
        candidates.push(makeCandidate(leg2, leg1, C));
      }
    }
  }
  // Priority 7: r & S (or r & P) known
  else if (parsed.r !== null && (parsed.S !== null || effP !== null)) {
    const r = parsed.r;
    const S = parsed.S ?? (effP! / 2) * r;
    const pVal = S / r;
    const C = pVal - r;
    const minS = (3 + 2 * Math.SQRT2) * r * r;
    const sum = pVal + r;
    const prod = 2 * S;
    const disc = sum * sum - 4 * prod;

    if (C <= 0 || disc < -absTol * Math.max(1, S * S)) {
      return {
        status: 'NO_SOLUTION',
        explanation: `No right triangle exists with inradius r=${r} and area S=${S}. Minimum area for inradius r is (3 + 2*sqrt(2))*r^2 ≈ ${minS.toFixed(6)}.`,
        originalInput: originalSnapshot,
        contradictions: [
          {
            violatedCondition: 'MIN_AREA_FOR_INCIRCLE',
            message: `Area S must satisfy S >= (3 + 2*sqrt(2))*r^2 ≈ ${minS.toFixed(6)}.`,
            originalInput: originalSnapshot,
            suggestedCorrections: [{ field: 'S', originalValue: S, suggestedValue: `>= ${minS.toFixed(6)}`, reason: 'Isosceles minimum area for given inradius' }],
          },
        ],
      };
    }

    let solvedExact = false;
    if (parsed.bigR !== null) {
      const bigS = parsed.bigS ?? (effBigP !== null && (effBigP & 1n) === 0n ? (effBigP / 2n) * parsed.bigR : null);
      if (bigS !== null && bigS % parsed.bigR === 0n) {
        const bigP_half = bigS / parsed.bigR;
        const bigC = bigP_half - parsed.bigR;
        const roots = solvePositiveBigIntQuadratic(bigP_half + parsed.bigR, 2n * bigS);
        if (roots && bigC > 0n) {
          const [leg1, leg2] = roots;
          candidates.push(makeCandidate(Number(leg1), Number(leg2), Number(bigC), [leg1, leg2, bigC]));
          if (leg1 !== leg2) {
            candidates.push(makeCandidate(Number(leg2), Number(leg1), Number(bigC), [leg2, leg1, bigC]));
          }
          solvedExact = true;
        }
      }
    }
    if (!solvedExact) {
      const sqrtDisc = Math.sqrt(Math.max(0, disc));
      const leg1 = (sum - sqrtDisc) / 2;
      const leg2 = (sum + sqrtDisc) / 2;
      candidates.push(makeCandidate(leg1, leg2, C));
      if (!withinTol(leg1, leg2, absTol, relTol)) {
        candidates.push(makeCandidate(leg2, leg1, C));
      }
    }
  }
  // Priority 8: Angle (alpha/beta) + 1 scalar
  else if (effAlphaRad !== null) {
    const alpha = effAlphaRad;
    const beta = Math.PI / 2 - alpha;
    if (parsed.A !== null) {
      const A = parsed.A;
      const B = A / Math.tan(alpha);
      const C = A / Math.sin(alpha);
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.B !== null) {
      const B = parsed.B;
      const A = B * Math.tan(alpha);
      const C = B / Math.cos(alpha);
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.C !== null) {
      const C = parsed.C;
      const A = C * Math.sin(alpha);
      const B = C * Math.cos(alpha);
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.r !== null) {
      const r = parsed.r;
      const A = r * (1 + 1 / Math.tan(beta / 2));
      const B = r * (1 + 1 / Math.tan(alpha / 2));
      const C = Math.hypot(A, B);
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.S !== null) {
      const S = parsed.S;
      const A = Math.sqrt(2 * S * Math.tan(alpha));
      const B = Math.sqrt((2 * S) / Math.tan(alpha));
      const C = Math.hypot(A, B);
      candidates.push(makeCandidate(A, B, C));
    } else if (effP !== null) {
      const C = effP / (1 + Math.sin(alpha) + Math.cos(alpha));
      const A = C * Math.sin(alpha);
      const B = C * Math.cos(alpha);
      candidates.push(makeCandidate(A, B, C));
    } else {
      // Only angle(s) provided -> scale missing
      return {
        status: 'INSUFFICIENT_DATA',
        explanation:
          'Acute angle(s) determine the triangle shape (ratio A/B = tan(alpha)), but at least one linear or area scale parameter is required to determine a unique triangle.',
        missingDegreesOfFreedom: 1,
        recommendedParameters: ['A', 'B', 'C', 'r', 'S', 'P'],
        originalInput: originalSnapshot,
      };
    }
  }
  // Priority 9: S + A / B / C / P
  else if (parsed.S !== null) {
    const S = parsed.S;
    if (parsed.A !== null) {
      const B = (2 * S) / parsed.A;
      let solvedExact = false;
      if (parsed.bigS !== null && parsed.bigA !== null && (2n * parsed.bigS) % parsed.bigA === 0n) {
        const bigB = (2n * parsed.bigS) / parsed.bigA;
        const bigC = exactSqrtBigInt(parsed.bigA * parsed.bigA + bigB * bigB);
        if (bigC !== null) {
          candidates.push(makeCandidate(parsed.A, Number(bigB), Number(bigC), [parsed.bigA, bigB, bigC]));
          solvedExact = true;
        }
      }
      if (!solvedExact) {
        candidates.push(makeCandidate(parsed.A, B, Math.hypot(parsed.A, B)));
      }
    } else if (parsed.B !== null) {
      const A = (2 * S) / parsed.B;
      let solvedExact = false;
      if (parsed.bigS !== null && parsed.bigB !== null && (2n * parsed.bigS) % parsed.bigB === 0n) {
        const bigA = (2n * parsed.bigS) / parsed.bigB;
        const bigC = exactSqrtBigInt(bigA * bigA + parsed.bigB * parsed.bigB);
        if (bigC !== null) {
          candidates.push(makeCandidate(Number(bigA), parsed.B, Number(bigC), [bigA, parsed.bigB, bigC]));
          solvedExact = true;
        }
      }
      if (!solvedExact) {
        candidates.push(makeCandidate(A, parsed.B, Math.hypot(A, parsed.B)));
      }
    } else if (parsed.C !== null) {
      const C = parsed.C;
      const diffSq = C * C - 4 * S;
      if (diffSq < -absTol * Math.max(1, C * C)) {
        return {
          status: 'NO_SOLUTION',
          explanation: `No right triangle exists with hypotenuse C=${C} and area S=${S}. Maximum area for hypotenuse C is C^2/4 = ${(C * C) / 4}.`,
          originalInput: originalSnapshot,
          contradictions: [
            {
              violatedCondition: 'MAX_AREA_FOR_HYPOTENUSE',
              message: `S must satisfy S <= C^2 / 4 = ${(C * C) / 4}.`,
              originalInput: originalSnapshot,
              suggestedCorrections: [{ field: 'S', originalValue: S, suggestedValue: `<= ${(C * C) / 4}`, reason: 'Isosceles maximum area for hypotenuse C' }],
            },
          ],
        };
      }
      const sum = Math.sqrt(C * C + 4 * S);
      const diff = Math.sqrt(Math.max(0, diffSq));
      const leg1 = (sum - diff) / 2;
      const leg2 = (sum + diff) / 2;
      candidates.push(makeCandidate(leg1, leg2, C));
      if (!withinTol(leg1, leg2, absTol, relTol)) {
        candidates.push(makeCandidate(leg2, leg1, C));
      }
    } else if (effP !== null) {
      // P & S -> r = 2S / P, C = (P^2 - 4S) / (2P)
      const r = (2 * S) / effP;
      const C = effP / 2 - r;
      if (C <= 0) {
        return {
          status: 'NO_SOLUTION',
          explanation: `Incompatible perimeter P=${effP} and area S=${S}: semiperimeter p=${effP / 2} must exceed r=${r}.`,
          originalInput: originalSnapshot,
        };
      }
      const sum = C + 2 * r;
      const disc = sum * sum - 8 * S;
      if (disc < -absTol * Math.max(1, effP * effP)) {
        return {
          status: 'NO_SOLUTION',
          explanation: `Area S=${S} exceeds isoperimetric maximum for right triangle with perimeter P=${effP}.`,
          originalInput: originalSnapshot,
        };
      }
      const sqrtDisc = Math.sqrt(Math.max(0, disc));
      const leg1 = (sum - sqrtDisc) / 2;
      const leg2 = (sum + sqrtDisc) / 2;
      candidates.push(makeCandidate(leg1, leg2, C));
      if (!withinTol(leg1, leg2, absTol, relTol)) {
        candidates.push(makeCandidate(leg2, leg1, C));
      }
    }
  }
  // Priority 10: P + A / B / C
  else if (effP !== null) {
    const P = effP;
    if (parsed.A !== null) {
      const A = parsed.A;
      if (P <= 2 * A) {
        return {
          status: 'NO_SOLUTION',
          explanation: `Perimeter P=${P} must be strictly greater than 2*A=${2 * A} by the triangle inequality.`,
          originalInput: originalSnapshot,
        };
      }
      const rem = P - A;
      const B = (rem - (A * A) / rem) / 2;
      const C = rem - B;
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.B !== null) {
      const B = parsed.B;
      if (P <= 2 * B) {
        return {
          status: 'NO_SOLUTION',
          explanation: `Perimeter P=${P} must be strictly greater than 2*B=${2 * B} by the triangle inequality.`,
          originalInput: originalSnapshot,
        };
      }
      const rem = P - B;
      const A = (rem - (B * B) / rem) / 2;
      const C = rem - A;
      candidates.push(makeCandidate(A, B, C));
    } else if (parsed.C !== null) {
      const C = parsed.C;
      const minP = 2 * C;
      const maxP = C * (1 + Math.SQRT2);
      if (P <= minP || P > maxP + absTol * C) {
        return {
          status: 'NO_SOLUTION',
          explanation: `For hypotenuse C=${C}, perimeter P must satisfy 2C (${minP}) < P <= C(1+sqrt(2)) (${maxP.toFixed(6)}). Got P=${P}.`,
          originalInput: originalSnapshot,
        };
      }
      const r = P / 2 - C;
      const sum = C + 2 * r;
      const prod = 2 * r * (C + r);
      const disc = Math.max(0, sum * sum - 4 * prod);
      const sqrtDisc = Math.sqrt(disc);
      const leg1 = (sum - sqrtDisc) / 2;
      const leg2 = (sum + sqrtDisc) / 2;
      candidates.push(makeCandidate(leg1, leg2, C));
      if (!withinTol(leg1, leg2, absTol, relTol)) {
        candidates.push(makeCandidate(leg2, leg1, C));
      }
    }
  }

  // 6. If no pair resolved, handle single-parameter insufficient/family cases
  if (candidates.length === 0) {
    if (parsed.r !== null) {
      const r = parsed.r;
      const familyRes = findTriangleFamily({ r, sampleCount: 5 });
      return {
        status: 'MULTIPLE',
        explanation: `Inradius r=${r} defines a 1-parameter infinite family of right triangles parameterized by B = 2r(A - r) / (A - 2r) for A > 2r = ${2 * r}. Provide one additional independent parameter (e.g. A, B, C, alpha, S, or P) to select a unique triangle.`,
        solutions: familyRes.solutions,
        familyDescription: {
          parameter: 'r',
          radius: r,
          formula: 'B = 2r(A - r) / (A - 2r)',
          domainCondition: `A > ${2 * r}`,
          degreesOfFreedom: 1,
          suggestedParameters: ['A', 'B', 'C', 'alpha', 'beta', 'S', 'P'],
          parametricSamples: familyRes.solutions,
        },
        missingDegreesOfFreedom: 1,
        recommendedParameters: ['A', 'B', 'C', 'alpha', 'beta', 'S', 'P'],
        originalInput: originalSnapshot,
      };
    }

    if (known.length === 0) {
      return {
        status: 'INSUFFICIENT_DATA',
        explanation: 'No geometric parameters were provided. Supply at least 2 independent parameters (e.g., A and B, A and C, r and A, or A and alpha).',
        missingDegreesOfFreedom: 2,
        recommendedParameters: ['A', 'B', 'C', 'r', 'alpha'],
        originalInput: originalSnapshot,
      };
    }

    return {
      status: 'INSUFFICIENT_DATA',
      explanation: `Only parameter (${known.join(', ')}) was provided. One additional independent parameter is required to uniquely determine a right triangle.`,
      missingDegreesOfFreedom: 1,
      recommendedParameters: ['A', 'B', 'C', 'r', 'alpha', 'S', 'P'].filter((p) => !known.includes(p)),
      originalInput: originalSnapshot,
    };
  }

  // 7. Filter candidates against ALL user-supplied parameters (detect overdetermined contradictions)
  const validCandidates: TriangleSolution[] = [];
  for (const cand of candidates) {
    const candContras = checkContradictions(cand, parsed, originalSnapshot);
    if (candContras.length === 0) {
      validCandidates.push(cand);
    } else {
      contradictions.push(...candContras);
    }
  }

  if (validCandidates.length === 0) {
    return {
      status: 'NO_SOLUTION',
      explanation: contradictions.map((c) => c.message).join(' '),
      contradictions,
      originalInput: originalSnapshot,
    };
  }

  if (validCandidates.length === 1) {
    const sol = validCandidates[0];
    return {
      status: 'UNIQUE',
      explanation: `Successfully reconstructed unique ${sol.mode === 'EXACT' ? 'exact discrete' : 'continuous'} right triangle (A=${sol.A}, B=${sol.B}, C=${sol.C}, r=${sol.r}).`,
      solution: sol,
      originalInput: originalSnapshot,
    };
  }

  return {
    status: 'MULTIPLE',
    explanation: `Found ${validCandidates.length} valid symmetric solutions satisfying the constraints (leg-swap symmetry A <-> B).`,
    solution: validCandidates[0],
    solutions: validCandidates,
    originalInput: originalSnapshot,
  };
}

export function reconstructTriangle(input: TriangleInput): SolveTriangleResult {
  return solveTriangle(input);
}

/**
 * Incircle-First Reconstruction:
 * Explores the family of right triangles having a specified inradius `r`
 * under optional side, angle, or integer/primitive/class constraints.
 */
export function findTriangleFamily(constraints: FamilySearchConstraints): FamilySearchResult {
  const rFloat = tryParseFloatValue(constraints.r);
  if (rFloat === null || rFloat <= 0) {
    return {
      status: 'INVALID_INPUT',
      explanation: `Inradius r must be a positive finite number, got ${String(constraints.r)}.`,
      r: NaN,
      constraints,
      formula: 'B = 2r(A - r) / (A - 2r)',
      domainCondition: 'A > 2r',
      solutions: [],
    };
  }

  const bigR = tryParsePositiveExactBigInt(constraints.r);
  const solutions: TriangleSolution[] = [];

  const matchesFilters = (sol: TriangleSolution): boolean => {
    if (constraints.minA !== undefined && sol.A < constraints.minA) return false;
    if (constraints.maxA !== undefined && sol.A > constraints.maxA) return false;
    if (constraints.minB !== undefined && sol.B < constraints.minB) return false;
    if (constraints.maxB !== undefined && sol.B > constraints.maxB) return false;
    if (constraints.minC !== undefined && sol.C < constraints.minC) return false;
    if (constraints.maxC !== undefined && sol.C > constraints.maxC) return false;
    if (constraints.minAlphaDeg !== undefined && sol.alphaDeg < constraints.minAlphaDeg) return false;
    if (constraints.maxAlphaDeg !== undefined && sol.alphaDeg > constraints.maxAlphaDeg) return false;
    return true;
  };

  // Discrete M1-M5 family if integerOnly / primitiveOnly / classId requested OR when bigR is provided for integer triples
  if (constraints.integerOnly || constraints.primitiveOnly || constraints.classId) {
    if (bigR === null) {
      return {
        status: 'EMPTY',
        explanation: `Integer/primitive/class search requires an integer inradius r, got ${String(constraints.r)}.`,
        r: rFloat,
        constraints,
        formula: 'xy = 2r^2, A = 2r + x, B = 2r + y, C = 2r + x + y',
        domainCondition: 'x, y in Z+, x*y = 2r^2',
        solutions: [],
      };
    }

    const cls = classifyRadius(bigR);
    const resolvedClassId = cls.allTriples[0]?.classId ?? `CL-R${bigR.toString()}`;
    if (constraints.classId && resolvedClassId !== constraints.classId) {
      return {
        status: 'EMPTY',
        explanation: `Requested classId "${constraints.classId}" does not match radius r=${bigR.toString()} (expected "${resolvedClassId}").`,
        r: rFloat,
        constraints,
        formula: 'xy = 2r^2',
        domainCondition: `classId = ${resolvedClassId}`,
        solutions: [],
      };
    }

    for (const triple of cls.allTriples) {
      if (constraints.primitiveOnly && !triple.isPrimitive) continue;
      const sol = buildExactSolution(triple.a, triple.b, triple.c, ['r'], undefined, triple.tripleId, 'M1_M5_FAMILY_SEARCH');
      if (matchesFilters(sol)) {
        solutions.push(sol);
      }
    }

    return {
      status: solutions.length > 0 ? 'FOUND' : 'EMPTY',
      explanation:
        solutions.length > 0
          ? `Found ${solutions.length} integer Pythagorean triangle(s) in class ${resolvedClassId} matching constraints.`
          : `No integer Pythagorean triangles in class ${resolvedClassId} matched the given constraints.`,
      r: rFloat,
      constraints,
      formula: 'xy = 2r^2, A = 2r + x, B = 2r + y, C = 2r + x + y',
      domainCondition: `r = ${bigR.toString()} (${resolvedClassId})`,
      solutions,
    };
  }

  // Continuous family B = (A * r) / (A - 2r), A > 2r
  // Include any integer triples first if bigR exists, plus canonical continuous samples
  const seenKeys = new Set<string>();
  if (bigR !== null && bigR <= 100000n) {
    try {
      const cls = classifyRadius(bigR);
      for (const triple of cls.allTriples) {
        const sol = buildExactSolution(triple.a, triple.b, triple.c, ['r'], undefined, triple.tripleId, 'M1_M5_INCIRCLE_FAMILY');
        if (matchesFilters(sol)) {
          const key = `${sol.A.toFixed(9)}:${sol.B.toFixed(9)}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            solutions.push(sol);
          }
        }
      }
    } catch {
      // ignore if factorization exceeds bounds
    }
  }

  const targetSamples = constraints.sampleCount ?? 6;
  const isoLeg = (2 + Math.SQRT2) * rFloat;
  const minA = Math.max(2 * rFloat + 1e-3 * rFloat, constraints.minA ?? 2.25 * rFloat);
  const maxA = constraints.maxA ?? 8 * rFloat;

  const candidateAs: number[] = [isoLeg];
  for (let i = 0; i < targetSamples; i++) {
    const t = targetSamples > 1 ? i / (targetSamples - 1) : 0.5;
    candidateAs.push(minA + t * Math.max(0, maxA - minA));
  }

  for (const A of candidateAs) {
    if (A <= 2 * rFloat) continue;
    const B = (2 * rFloat * (A - rFloat)) / (A - 2 * rFloat);
    const C = Math.hypot(A, B);
    const sol = buildApproxSolution(A, B, C, ['r'], undefined, null, 'CONTINUOUS_INCIRCLE_FAMILY');
    if (matchesFilters(sol)) {
      const key = `${sol.A.toFixed(9)}:${sol.B.toFixed(9)}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        solutions.push(sol);
      }
    }
  }

  return {
    status: solutions.length > 0 ? 'FOUND' : 'EMPTY',
    explanation:
      solutions.length > 0
        ? `Generated ${solutions.length} representative triangles in the r=${rFloat} incircle family (B = 2r(A - r) / (A - 2r), A > 2r).`
        : `No triangles in the r=${rFloat} family satisfied the specified bounds.`,
    r: rFloat,
    constraints,
    formula: 'B = 2r(A - r) / (A - 2r)',
    domainCondition: `A > ${2 * rFloat}`,
    solutions,
  };
}
