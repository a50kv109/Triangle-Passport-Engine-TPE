/**
 * @license
 * SPDX-License-Identifier: MIT
 */

/**
 * TGP 1.0 — Triangle Geometry Passport
 * Standalone, stand-independent data contract for right triangles with incircles.
 */

export const TGP_SCHEMA_ID = 'tgp.triangle-geometry-passport' as const;
export const TGP_SPEC_VERSION = '1.0.0' as const;
export const TGP_SUPPORTED_MAJOR = 1 as const;

/**
 * Semantic version tuple parsed from specVersion (MAJOR.MINOR.PATCH).
 */
export interface TgpSemver {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly raw: string;
}

/**
 * Strict domain separation between continuous Euclidean geometry (R^2, float64)
 * and discrete integer Pythagorean arithmetic (Z, exact integers/rationals).
 */
export type TgpDomain = 'CONTINUOUS' | 'DISCRETE';

export type TgpExactnessMode = 'APPROXIMATE_FLOAT64' | 'EXACT_INTEGER_STRING';

export type TgpLegOrdering = 'A_LT_B' | 'A_EQ_B' | 'A_GT_B';

/**
 * Canonical decimal integer string: "0", "-5", "1234567890123456789012345".
 * Never scientific notation, never decimal points, never leading zeros (except "0").
 */
export type TgpExactIntString = string;

/**
 * Canonical normalized exact rational p/q as lossless decimal strings:
 * - den > 0 strictly
 * - gcd(|num|, den) === 1
 * - zero is { num: "0", den: "1" }
 */
export interface TgpExactRational {
  readonly num: TgpExactIntString;
  readonly den: TgpExactIntString;
}

export interface TgpFormatMetadata {
  readonly schema: typeof TGP_SCHEMA_ID;
  readonly specVersion: string;
  readonly exactness: TgpExactnessMode;
}

export interface TgpIdentification {
  /** Deterministic content-derived passport identifier: TGP1-C-<hash> or TGP1-D-<hash> */
  readonly tgpId: string;
  readonly domain: TgpDomain;
  readonly externalRef?: string | null;
}

/**
 * Continuous tolerance specification used strictly in CONTINUOUS domain.
 */
export interface TgpToleranceSpec {
  readonly absTol: number;
  readonly relTol: number;
}

/**
 * Continuous right triangle geometry in IEEE-754 float64.
 * Side naming follows opposite-vertex convention:
 * - a (sideA): leg opposite vertex A (alpha)
 * - b (sideB): leg opposite vertex B (beta)
 * - c (sideC): hypotenuse opposite right vertex C (gamma = 90 deg)
 */
export interface TgpContinuousGeometry {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly legOrdering: TgpLegOrdering;
  readonly perimeter: number;
  readonly semiPerimeter: number;
  readonly areaS: number;
  readonly subtriangleAreaA: number;
  readonly subtriangleAreaB: number;
  readonly subtriangleAreaC: number;
  readonly angleAlphaRad: number;
  readonly angleBetaRad: number;
  readonly angleAlphaDeg: number;
  readonly angleBetaDeg: number;
  /** Canonical spectral shape ratio rho = a / b = tan(alpha) */
  readonly shapeRatio: number;
  readonly shapeRatioDefinition: 'a / b';
  /** Reciprocal aspect ratio b / a = cot(alpha) */
  readonly formT: number;
  /** Signed asymmetry ratio (b - a) / (a + b) */
  readonly asymQ: number;
  readonly sinA: number;
  readonly cosA: number;
  readonly tanA: number;
  readonly tanHalfA: number;
  readonly tanHalfB: number;
}

export interface TgpContinuousIncircle {
  readonly r: number;
  readonly D: number;
  readonly twoRSquared: number;
  /** Hyperbola shift x = c - b = a - 2r = tangentSegB - r */
  readonly x: number;
  /** Hyperbola shift y = c - a = b - 2r = tangentSegA - r */
  readonly y: number;
  /** Tangent segment from A: p - a = b - r = r + y */
  readonly tangentSegA: number;
  /** Tangent segment from B: p - b = a - r = r + x */
  readonly tangentSegB: number;
  /** Tangent segment from C: p - c = r */
  readonly tangentSegC: number;
  /** Normalized area S / r^2 */
  readonly normS: number;
  /** Normalized perimeter P / r = 2 * normS */
  readonly normP: number;
}

/**
 * Discrete right triangle geometry using strictly lossless decimal strings and exact rationals.
 * Canonical discrete convention enforces sorted legs: 0 < a < b < c.
 */
export interface TgpDiscreteGeometry {
  readonly a: TgpExactIntString;
  readonly b: TgpExactIntString;
  readonly c: TgpExactIntString;
  readonly legOrdering: 'A_LT_B';
  readonly perimeter: TgpExactIntString;
  readonly semiPerimeter: TgpExactIntString;
  readonly areaS: TgpExactIntString;
  /** Exact 2 * S_X = side * r (since r*(a+b+c) or side*r may be half-integer; 1/2 * side * r exact rational) */
  readonly subtriangleAreaA: TgpExactRational;
  readonly subtriangleAreaB: TgpExactRational;
  readonly subtriangleAreaC: TgpExactRational;
  /** Canonical spectral shape ratio rho = a / b = tan(alpha) */
  readonly shapeRatio: TgpExactRational;
  readonly shapeRatioDefinition: 'a / b';
  /** Reciprocal aspect ratio b / a = cot(alpha) */
  readonly formT: TgpExactRational;
  /** Signed asymmetry ratio (b - a) / (a + b) > 0 for a < b */
  readonly asymQ: TgpExactRational;
  readonly sinA: TgpExactRational;
  readonly cosA: TgpExactRational;
  readonly tanA: TgpExactRational;
  readonly tanHalfA: TgpExactRational;
  readonly tanHalfB: TgpExactRational;
}

export interface TgpDiscreteIncircle {
  readonly r: TgpExactIntString;
  readonly D: TgpExactIntString;
  readonly twoRSquared: TgpExactIntString;
  readonly x: TgpExactIntString;
  readonly y: TgpExactIntString;
  readonly tangentSegA: TgpExactIntString;
  readonly tangentSegB: TgpExactIntString;
  readonly tangentSegC: TgpExactIntString;
  readonly normS: TgpExactRational;
  readonly normP: TgpExactRational;
}

/**
 * Optional M1-M5 discrete classification extension.
 * MUST be null/absent when domain === 'CONTINUOUS'.
 */
export type TgpSpornZone = 'Z0_ROOT' | 'Z1_A1' | 'Z3_A3' | 'Z2_A2';
export type TgpSpornParityCase = 'X0_ODD' | 'X0_EVEN';
export type TgpBerggrenOperator = 'A1' | 'A2' | 'A3';

export interface TgpDiscreteEuclidClassification {
  readonly m: TgpExactIntString;
  readonly n: TgpExactIntString;
  readonly u: TgpExactIntString;
  readonly v: TgpExactIntString;
}

export interface TgpDiscreteSpornClassification {
  readonly spornX: TgpExactRational;
  readonly spornY: TgpExactRational;
  readonly spornZone: TgpSpornZone;
  readonly rayBaseR0: TgpExactIntString;
  readonly parityCase: TgpSpornParityCase;
}

export interface TgpDiscreteBerggrenClassification {
  readonly appliesToPrimitiveAncestor: boolean;
  readonly isRoot: boolean;
  readonly canonWord: readonly TgpBerggrenOperator[];
  readonly rawWord: readonly TgpBerggrenOperator[];
  readonly treeDepth: TgpExactIntString;
  readonly parentOperator: TgpBerggrenOperator | null;
  readonly parentId?: string | null;
}

export interface TgpDiscreteClassContext {
  readonly classPassportSpecVersion: string;
  readonly status: 'COMPLETE' | 'INCOMPLETE';
  readonly certificationStatus: string;
  readonly totalClassCountN: TgpExactIntString | null;
  readonly primitiveClassCountT: TgpExactIntString | null;
  readonly omegaStar: TgpExactIntString | null;
  readonly tauR: TgpExactIntString | null;
}

export interface TgpDiscreteClassification {
  readonly taxonomy: 'M1_M5_PYTHAGOREAN_INRADIUS';
  readonly classId: string;
  readonly tripleId: string;
  readonly primId: string;
  readonly k: TgpExactIntString;
  readonly isPrimitive: boolean;
  readonly primitiveRadius: TgpExactIntString;
  readonly euclid: TgpDiscreteEuclidClassification;
  readonly sporn?: TgpDiscreteSpornClassification | null;
  readonly berggren?: TgpDiscreteBerggrenClassification | null;
  readonly classContext?: TgpDiscreteClassContext | null;
}

export type TgpInvariantId =
  | 'TGP-INV-01'
  | 'TGP-INV-02'
  | 'TGP-INV-03'
  | 'TGP-INV-04'
  | 'TGP-INV-05'
  | 'TGP-INV-06'
  | 'TGP-INV-07'
  | 'TGP-INV-08'
  | 'TGP-INV-09'
  | 'TGP-INV-10';

export interface TgpInvariantCheck {
  readonly id: TgpInvariantId;
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
  /** Maximum residual in CONTINUOUS mode, or "0" in DISCRETE exact mode */
  readonly residual: string;
}

export interface TgpInvariantsSummary {
  readonly allPassed: boolean;
  readonly checks: readonly TgpInvariantCheck[];
}

export type TgpConstructionMethod =
  | 'CONTINUOUS_LEGS'
  | 'CONTINUOUS_LEG_HYPOTENUSE'
  | 'CONTINUOUS_SCALE_ANGLE'
  | 'DISCRETE_TRIPLE'
  | 'DISCRETE_INCIRCLE_SHIFTS'
  | 'M1_M5_ADAPTER'
  | 'EXTERNAL_IMPORT';

export interface TgpProvenance {
  readonly producer: string;
  readonly constructionMethod: TgpConstructionMethod;
  readonly sourceStandard: string;
  readonly sourceIds: readonly string[];
  readonly notes?: string | null;
}

export type TgpValidationStatus = 'VALID' | 'INVALID';

export interface TgpValidationReport {
  readonly status: TgpValidationStatus;
  readonly isValid: boolean;
  readonly schemaCompatible: boolean;
  readonly versionCompatible: boolean;
  readonly domain: TgpDomain;
  readonly exactness: TgpExactnessMode;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly invariantCount: number;
  readonly passedInvariantCount: number;
}

export interface TgpContinuousPassport {
  readonly metadata: TgpFormatMetadata & { readonly exactness: 'APPROXIMATE_FLOAT64' };
  readonly identification: TgpIdentification & { readonly domain: 'CONTINUOUS' };
  readonly tolerance: TgpToleranceSpec;
  readonly geometry: TgpContinuousGeometry;
  readonly incircle: TgpContinuousIncircle;
  readonly classification: null;
  readonly invariants: TgpInvariantsSummary;
  readonly provenance: TgpProvenance;
  readonly validation: TgpValidationReport;
}

export interface TgpDiscretePassport {
  readonly metadata: TgpFormatMetadata & { readonly exactness: 'EXACT_INTEGER_STRING' };
  readonly identification: TgpIdentification & { readonly domain: 'DISCRETE' };
  readonly tolerance: null;
  readonly geometry: TgpDiscreteGeometry;
  readonly incircle: TgpDiscreteIncircle;
  readonly classification: TgpDiscreteClassification | null;
  readonly invariants: TgpInvariantsSummary;
  readonly provenance: TgpProvenance;
  readonly validation: TgpValidationReport;
}

export type TgpPassport = TgpContinuousPassport | TgpDiscretePassport;

export interface CreateContinuousPassportInput {
  readonly a: number;
  readonly b: number;
  readonly c?: number;
  readonly r?: number;
  readonly tolerance?: Partial<TgpToleranceSpec>;
  readonly externalRef?: string | null;
  readonly provenance?: Partial<TgpProvenance>;
}

export interface CreateDiscretePassportInput {
  readonly a: bigint | string;
  readonly b: bigint | string;
  readonly c?: bigint | string;
  readonly r?: bigint | string;
  readonly classification?: TgpDiscreteClassification | null;
  readonly externalRef?: string | null;
  readonly provenance?: Partial<TgpProvenance>;
}

export interface SerializeTgpOptions {
  readonly pretty?: boolean;
}
