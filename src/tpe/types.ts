/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import type { TgpDiscreteClassification, TgpPassport } from '../tgp/types.ts';

export const TPE_ENGINE_VERSION = '1.1.0' as const;
export const TPE_MATH_MODEL_VERSION = 'CANONICAL_OPPOSITE_SIDE_V1' as const;

export type TriangleInputMode = 'SIDES' | 'VERTICES' | 'EXTERNAL' | 'PARTIAL';

export type AngleUnit = 'deg' | 'rad';

export type LengthUnit = 'unit' | 'mm' | 'cm' | 'm' | (string & {});

export type SolverStatus =
  | 'UNIQUE'
  | 'MULTIPLE'
  | 'INSUFFICIENT_DATA'
  | 'NO_SOLUTION'
  | 'INVALID_INPUT';

export type ComputationMode = 'EXACT' | 'APPROXIMATE';

export type M1M5ApplicabilityStatus = 'APPLICABLE' | 'NOT_APPLICABLE';

export type NumericInput = number | string | bigint;

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Legacy / direct side input (kept for 100% backward compatibility).
 */
export interface TriangleInputSides {
  mode: 'SIDES';
  a: NumericInput;
  b: NumericInput;
  c?: NumericInput;
  r?: NumericInput;
  externalRef?: string;
}

/**
 * Direct 2D vertex coordinate input.
 */
export interface TriangleInputVertices {
  mode: 'VERTICES';
  A: [number, number] | [NumericInput, NumericInput];
  B: [number, number] | [NumericInput, NumericInput];
  C: [number, number] | [NumericInput, NumericInput];
  externalRef?: string;
}

/**
 * Partial geometric parameter input for TriangleSolver.
 * Uses canonical notation:
 * - A: first leg (opposite vertex A, angle alpha)
 * - B: second leg (opposite vertex B, angle beta)
 * - C: hypotenuse (opposite right vertex C, gamma = 90 deg)
 */
export interface PartialTriangleInput {
  mode?: 'PARTIAL';
  A?: NumericInput;
  B?: NumericInput;
  C?: NumericInput;
  alpha?: number;
  beta?: number;
  gamma?: number;
  angleUnit?: AngleUnit;
  r?: NumericInput;
  S?: NumericInput;
  P?: NumericInput;
  p?: NumericInput;
  vertices?: {
    A: [NumericInput, NumericInput];
    B: [NumericInput, NumericInput];
    C: [NumericInput, NumericInput];
  };
  tolerance?: {
    absTol?: number;
    relTol?: number;
  };
  lengthUnit?: LengthUnit;
  externalRef?: string;
  origin?: string;
}

export type TriangleInput = TriangleInputSides | TriangleInputVertices | PartialTriangleInput;

export interface ExactTriangleValues {
  readonly A: string;
  readonly B: string;
  readonly C: string;
  readonly r: string;
  readonly S: string;
  readonly P: string;
  readonly p: string;
}

export interface TriangleSolution {
  readonly A: number;
  readonly B: number;
  readonly C: number;
  readonly alphaDeg: number;
  readonly alphaRad: number;
  readonly betaDeg: number;
  readonly betaRad: number;
  readonly gammaDeg: 90;
  readonly gammaRad: number;
  readonly r: number;
  readonly S: number;
  readonly P: number;
  readonly p: number;
  readonly mode: ComputationMode;
  readonly isExact: boolean;
  readonly exactValues?: ExactTriangleValues;
  readonly legOrdering: 'A_LT_B' | 'A_EQ_B' | 'A_GT_B';
  readonly knownParameters: readonly string[];
  readonly reconstructedParameters: readonly string[];
  readonly worldVertices?: {
    readonly A: Point2D;
    readonly B: Point2D;
    readonly C: Point2D;
  };
  readonly externalRef?: string | null;
  readonly origin?: string;
}

export interface SuggestedCorrection {
  readonly field: string;
  readonly originalValue: unknown;
  readonly suggestedValue: string | number;
  readonly reason: string;
}

export interface ContradictionDiagnostic {
  readonly violatedCondition: string;
  readonly message: string;
  readonly originalInput: Record<string, unknown>;
  readonly suggestedCorrections: readonly SuggestedCorrection[];
}

export interface FamilyDescription {
  readonly parameter: 'r';
  readonly radius: number;
  readonly formula: string;
  readonly domainCondition: string;
  readonly degreesOfFreedom: number;
  readonly suggestedParameters: readonly string[];
  readonly parametricSamples: readonly TriangleSolution[];
}

export interface SolveTriangleResult {
  readonly status: SolverStatus;
  readonly explanation: string;
  readonly solution?: TriangleSolution;
  readonly solutions?: readonly TriangleSolution[];
  readonly familyDescription?: FamilyDescription;
  readonly contradictions?: readonly ContradictionDiagnostic[];
  readonly missingDegreesOfFreedom?: number;
  readonly recommendedParameters?: readonly string[];
  readonly originalInput: Record<string, unknown>;
}

export interface FamilySearchConstraints {
  readonly r: NumericInput;
  readonly minA?: number;
  readonly maxA?: number;
  readonly minB?: number;
  readonly maxB?: number;
  readonly minC?: number;
  readonly maxC?: number;
  readonly minAlphaDeg?: number;
  readonly maxAlphaDeg?: number;
  readonly integerOnly?: boolean;
  readonly primitiveOnly?: boolean;
  readonly classId?: string;
  readonly sampleCount?: number;
}

export interface FamilySearchResult {
  readonly status: 'FOUND' | 'EMPTY' | 'INVALID_INPUT';
  readonly explanation: string;
  readonly r: number;
  readonly constraints: FamilySearchConstraints;
  readonly formula: string;
  readonly domainCondition: string;
  readonly solutions: readonly TriangleSolution[];
}

export interface CanonicalIncircleModel {
  readonly id: 'Ki';
  readonly r: number;
  readonly diameter: number;
  readonly center: Point2D;
  readonly area: number;
  readonly circumference: number;
  readonly touchPoints: {
    readonly Ta: Point2D; // on side A (BC)
    readonly Tb: Point2D; // on side B (AC)
    readonly Tc: Point2D; // on hypotenuse C (AB)
  };
  readonly tangentSegA: number; // p - A = B - r
  readonly tangentSegB: number; // p - B = A - r
  readonly tangentSegC: number; // p - C = r
  readonly tangencyResiduals: {
    readonly distA: number;
    readonly distB: number;
    readonly distC: number;
    readonly maxPerpResidual: number;
    readonly isInsideTriangle: boolean;
  };
}

export interface CanonicalGeometryModel {
  readonly notationStandard: typeof TPE_MATH_MODEL_VERSION;
  readonly frameType: 'CANONICAL_STANDARD' | 'WORLD_TRANSFORMED';
  readonly A: number;
  readonly B: number;
  readonly C: number;
  readonly alphaDeg: number;
  readonly alphaRad: number;
  readonly betaDeg: number;
  readonly betaRad: number;
  readonly gammaDeg: 90;
  readonly gammaRad: number;
  readonly perimeter: number;
  readonly semiperimeter: number;
  readonly area: number;
  readonly shapeRatio: number;
  readonly legOrdering: 'A_LT_B' | 'A_EQ_B' | 'A_GT_B';
  readonly vertices: {
    readonly A: Point2D;
    readonly B: Point2D;
    readonly C: Point2D;
  };
  readonly canonicalVertices: {
    readonly A: Point2D;
    readonly B: Point2D;
    readonly C: Point2D;
  };
  readonly incircle: CanonicalIncircleModel;
  readonly incenterPartition: {
    readonly subtriangleAreaA: number;
    readonly subtriangleAreaB: number;
    readonly subtriangleAreaC: number;
    readonly areaSum: number;
    readonly productPR: number;
    readonly arcAngleADeg: number;
    readonly arcAngleBDeg: number;
    readonly arcAngleCDeg: number;
    readonly partitionResidual: number;
  };
  readonly legacyOabMapping: {
    readonly O: Point2D;
    readonly A_legacy: Point2D;
    readonly B_legacy: Point2D;
    readonly legOA: number;
    readonly legOB: number;
    readonly note: string;
  };
  readonly isExact: boolean;
  readonly exactValues?: ExactTriangleValues;
}

export interface TpeClassificationResult {
  readonly status: M1M5ApplicabilityStatus;
  readonly reason: string;
  readonly classification: TgpDiscreteClassification | null;
}

/**
 * Legacy-compatible IncircleGeometry & TriangleGeometryModel kept for existing consumers.
 */
export interface IncircleGeometry {
  r: string;
  diameter: string;
  center: { x: string; y: string };
  tangentSegA: string;
  tangentSegB: string;
  tangentSegC: string;
  touchPoints: {
    onA: [string, string];
    onB: [string, string];
    onC: [string, string];
  };
}

export interface TriangleGeometryModel {
  a: string;
  b: string;
  c: string;
  perimeter: string;
  semiPerimeter: string;
  area: string;
  legOrdering: 'A_LT_B' | 'A_EQ_B' | 'A_GT_B';
  vertices: {
    A: [number, number];
    B: [number, number];
    C: [number, number];
  };
  incircle: IncircleGeometry;
  isExact: boolean;
  canonical?: CanonicalGeometryModel;
}

export interface TpeInvariantCheck {
  readonly id: string;
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface TpeValidationReport {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  checksPassed: number;
  totalChecks: number;
  checks?: readonly TpeInvariantCheck[];
}

export interface TpeTrianglePassport {
  readonly tpeVersion: typeof TPE_ENGINE_VERSION;
  readonly tgpVersion: string;
  readonly identification: {
    readonly tgpId: string;
    readonly deterministicDigest: string;
    readonly domain: 'DISCRETE' | 'CONTINUOUS';
    readonly mode: ComputationMode;
    readonly modelVersion: typeof TPE_MATH_MODEL_VERSION;
  };
  readonly inputProvenance: {
    readonly rawInput: Record<string, unknown>;
    readonly knownParameters: readonly string[];
    readonly reconstructedParameters: readonly string[];
    readonly units: {
      readonly angleUnit: AngleUnit;
      readonly lengthUnit?: LengthUnit;
    };
    readonly origin: string;
  };
  readonly reconstruction: TriangleSolution;
  readonly canonicalGeometry: CanonicalGeometryModel;
  readonly classification: TpeClassificationResult;
  readonly verification: {
    readonly isValid: boolean;
    readonly mode: ComputationMode;
    readonly checksPassed: number;
    readonly totalChecks: number;
    readonly errors: readonly string[];
    readonly warnings: readonly string[];
  };
  readonly reproducibility: {
    readonly algorithmId: string;
    readonly mathModelVersion: typeof TPE_MATH_MODEL_VERSION;
    readonly deterministicDigest: string;
  };
  readonly tgpPassport: TgpPassport;
}

export interface TpeEngineResult {
  success: boolean;
  passport?: TgpPassport;
  tpePassport?: TpeTrianglePassport;
  solverResult?: SolveTriangleResult;
  geometryModel?: TriangleGeometryModel;
  canonicalGeometry?: CanonicalGeometryModel;
  classificationResult?: TpeClassificationResult;
  validationReport?: TpeValidationReport;
  error?: string;
}

export interface PassportComparisonResult {
  match: boolean;
  tgpIdA: string;
  tgpIdB: string;
  differences: string[];
}
