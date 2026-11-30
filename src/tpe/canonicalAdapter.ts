/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { calculateCanonicalFourCircles } from '../canonical/canonicalFourCircles.ts';
import type {
  CanonicalGeometryModel,
  CanonicalIncircleModel,
  Point2D,
  TriangleSolution,
} from './types.ts';
import { TpeGeometricError } from './errors.ts';

function dist(p: Point2D, q: Point2D): number {
  return Math.hypot(p.x - q.x, p.y - q.y);
}

function dot(u: Point2D, v: Point2D): number {
  return u.x * v.x + u.y * v.y;
}

function sub(p: Point2D, q: Point2D): Point2D {
  return { x: p.x - q.x, y: p.y - q.y };
}

function add(p: Point2D, q: Point2D): Point2D {
  return { x: p.x + q.x, y: p.y + q.y };
}

function scale(v: Point2D, s: number): Point2D {
  return { x: v.x * s, y: v.y * s };
}

/**
 * TPE Canonical Geometry Adapter.
 * Bridges TriangleSolver solutions to the canonical opposite-side model
 * (`CANONICAL_OPPOSITE_SIDE_V1` from `src/canonical/canonicalFourCircles.ts`),
 * while supporting arbitrary world-frame translations, rotations, and reflections.
 */
export function buildCanonicalGeometry(solution: TriangleSolution): CanonicalGeometryModel {
  const { A, B } = solution;
  if (!Number.isFinite(A) || !Number.isFinite(B) || A <= 0 || B <= 0) {
    throw new TpeGeometricError(`Invalid legs for canonical geometry: A=${A}, B=${B}`);
  }

  // Reuse canonical stand core directly for canonical frame properties
  const canon = calculateCanonicalFourCircles(A, B);

  const canonicalVertices = {
    A: canon.triangle.vertexA, // (0, B)
    B: canon.triangle.vertexB, // (A, 0)
    C: canon.triangle.vertexC, // (0, 0)
  };

  const hasWorldFrame = solution.worldVertices !== undefined;
  const vertices = hasWorldFrame
    ? {
        A: solution.worldVertices!.A,
        B: solution.worldVertices!.B,
        C: solution.worldVertices!.C,
      }
    : canonicalVertices;

  const sideA = canon.triangle.sideA;
  const sideB = canon.triangle.sideB;
  const sideC = canon.triangle.sideC;
  const perimeter = canon.triangle.perimeter;
  const semiperimeter = canon.triangle.semiperimeter;
  const r = canon.incircleKi.radius;

  // Compute incenter and tangency points in active frame
  let incenter: Point2D;
  let Ta: Point2D;
  let Tb: Point2D;
  let Tc: Point2D;

  if (!hasWorldFrame) {
    incenter = canon.incircleKi.center;
    Ta = canon.incircleKi.tangencySideA;
    Tb = canon.incircleKi.tangencySideB;
    Tc = canon.incircleKi.tangencySideC;
  } else {
    // Exact barycentric incenter formula valid for ANY 2D rigid transformation / reflection:
    // I = (A * V_A + B * V_B + C * V_C) / (A + B + C)
    const vA = vertices.A;
    const vB = vertices.B;
    const vC = vertices.C;
    incenter = {
      x: (sideA * vA.x + sideB * vB.x + sideC * vC.x) / perimeter,
      y: (sideA * vA.y + sideB * vB.y + sideC * vC.y) / perimeter,
    };

    // Unit vectors along sides from right-angle vertex C and vertex A
    const dirCB = scale(sub(vB, vC), 1 / sideA);
    const dirCA = scale(sub(vA, vC), 1 / sideB);
    const dirAB = scale(sub(vB, vA), 1 / sideC);

    // Tangent point on side A (BC): distance r from C toward B
    Ta = add(vC, scale(dirCB, r));
    // Tangent point on side B (AC): distance r from C toward A
    Tb = add(vC, scale(dirCA, r));
    // Tangent point on hypotenuse C (AB): distance tangentSegA = p - A = B - r from A toward B
    const tangentSegA = canon.incenterPartition.tangentSegA;
    Tc = add(vA, scale(dirAB, tangentSegA));
  }

  // Tangency & perpendicularity residual verification
  const distA = Math.abs(dist(incenter, Ta) - r);
  const distB = Math.abs(dist(incenter, Tb) - r);
  const distC = Math.abs(dist(incenter, Tc) - r);

  const dirCBUnit = scale(sub(vertices.B, vertices.C), 1 / sideA);
  const dirCAUnit = scale(sub(vertices.A, vertices.C), 1 / sideB);
  const dirABUnit = scale(sub(vertices.B, vertices.A), 1 / sideC);

  const perpA = Math.abs(dot(sub(incenter, Ta), dirCBUnit));
  const perpB = Math.abs(dot(sub(incenter, Tb), dirCAUnit));
  const perpC = Math.abs(dot(sub(incenter, Tc), dirABUnit));
  const maxPerpResidual = Math.max(perpA, perpB, perpC);

  // Strict interior check: barycentric weights (A/P, B/P, C/P) > 0 and area > 0
  const cross =
    (vertices.B.x - vertices.C.x) * (vertices.A.y - vertices.C.y) -
    (vertices.B.y - vertices.C.y) * (vertices.A.x - vertices.C.x);
  const tolR = 1e-7 * Math.max(1, r);
  const isInsideTriangle = r > 0 && Math.abs(cross) > 1e-12 && distA <= tolR && distB <= tolR && distC <= tolR;

  const incircle: CanonicalIncircleModel = {
    id: 'Ki',
    r,
    diameter: canon.incircleKi.diameter,
    center: incenter,
    area: canon.incircleKi.area,
    circumference: canon.incircleKi.circumference,
    touchPoints: { Ta, Tb, Tc },
    tangentSegA: canon.incenterPartition.tangentSegA,
    tangentSegB: canon.incenterPartition.tangentSegB,
    tangentSegC: canon.incenterPartition.tangentSegC,
    tangencyResiduals: {
      distA,
      distB,
      distC,
      maxPerpResidual,
      isInsideTriangle,
    },
  };

  const part = canon.incenterPartition;
  const partitionResidual = Math.max(
    Math.abs(part.subtriangleAreaSum - canon.triangle.triangleArea),
    Math.abs(semiperimeter * r - canon.triangle.triangleArea)
  );

  return {
    notationStandard: 'CANONICAL_OPPOSITE_SIDE_V1',
    frameType: hasWorldFrame ? 'WORLD_TRANSFORMED' : 'CANONICAL_STANDARD',
    A: sideA,
    B: sideB,
    C: sideC,
    alphaDeg: canon.triangle.angleAlphaDeg,
    alphaRad: canon.triangle.angleAlphaRad,
    betaDeg: canon.triangle.angleBetaDeg,
    betaRad: canon.triangle.angleBetaRad,
    gammaDeg: 90,
    gammaRad: Math.PI / 2,
    perimeter,
    semiperimeter,
    area: canon.triangle.triangleArea,
    shapeRatio: canon.triangle.shapeRatio,
    legOrdering: solution.legOrdering,
    vertices,
    canonicalVertices,
    incircle,
    incenterPartition: {
      subtriangleAreaA: part.subtriangleAreaA,
      subtriangleAreaB: part.subtriangleAreaB,
      subtriangleAreaC: part.subtriangleAreaC,
      areaSum: part.subtriangleAreaSum,
      productPR: semiperimeter * r,
      arcAngleADeg: part.arcAngleADeg,
      arcAngleBDeg: part.arcAngleBDeg,
      arcAngleCDeg: part.arcAngleCDeg,
      partitionResidual,
    },
    legacyOabMapping: {
      O: canonicalVertices.C,
      A_legacy: canonicalVertices.A,
      B_legacy: canonicalVertices.B,
      legOA: sideB,
      legOB: sideA,
      note: 'Legacy OAB frame maps O->C(0,0), legOA=|OA|=sideB, legOB=|OB|=sideA.',
    },
    isExact: solution.isExact,
    exactValues: solution.exactValues,
  };
}

/**
 * Extracts / builds the canonical Incircle model from a CanonicalGeometryModel or TriangleSolution.
 */
export function buildIncircle(geometryOrSolution: CanonicalGeometryModel | TriangleSolution): CanonicalIncircleModel {
  if ('incircle' in geometryOrSolution) {
    return geometryOrSolution.incircle;
  }
  return buildCanonicalGeometry(geometryOrSolution).incircle;
}
