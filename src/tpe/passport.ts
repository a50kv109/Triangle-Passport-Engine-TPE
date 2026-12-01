/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import {
  createContinuousTgpPassport,
  createDiscreteTgpPassport,
  sha256Hex,
  verifyTgpPassport,
} from '../tgp/index.ts';
import type { TgpPassport, TgpValidationReport } from '../tgp/types.ts';
import { buildCanonicalGeometry } from './canonicalAdapter.ts';
import { classifyTriangle } from './classification.ts';
import { buildGeometryModelFromSolution } from './geometry.ts';
import { normalizeToPartialInput, solveTriangle } from './solver.ts';
import {
  TPE_ENGINE_VERSION,
  TPE_MATH_MODEL_VERSION,
  type AngleUnit,
  type SolveTriangleResult,
  type TpeEngineResult,
  type TpeTrianglePassport,
  type TriangleInput,
  type TriangleSolution,
} from './types.ts';
import { validateTriangleGeometry } from './validation.ts';

function canonicalStringify(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    const normalized = Object.is(value, -0) ? 0 : value;
    return JSON.stringify(normalized);
  }
  if (typeof value === 'bigint') return JSON.stringify(value.toString());
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((k) => record[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(record[k])}`).join(',')}}`;
  }
  return JSON.stringify(String(value));
}

function isTriangleSolution(val: TriangleInput | TriangleSolution): val is TriangleSolution {
  return (
    typeof val === 'object' &&
    val !== null &&
    'A' in val &&
    'B' in val &&
    'C' in val &&
    'alphaDeg' in val &&
    'mode' in val &&
    (val.mode === 'EXACT' || val.mode === 'APPROXIMATE')
  );
}

export function isTpeTrianglePassport(val: unknown): val is TpeTrianglePassport {
  return (
    typeof val === 'object' &&
    val !== null &&
    'tpeVersion' in val &&
    'tgpPassport' in val &&
    'canonicalGeometry' in val &&
    'reconstruction' in val
  );
}

function sanitizeRawSnapshot(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    if (typeof value === 'bigint') {
      out[key] = value.toString();
    } else if (Array.isArray(value)) {
      out[key] = value.map((item) => (typeof item === 'bigint' ? item.toString() : item));
    } else if (typeof value === 'object' && value !== null) {
      out[key] = sanitizeRawSnapshot(value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

function computeTpeDigest(payload: {
  tgpId: string;
  inputProvenance: TpeTrianglePassport['inputProvenance'];
  reconstruction: TpeTrianglePassport['reconstruction'];
  canonicalGeometry: TpeTrianglePassport['canonicalGeometry'];
  classification: TpeTrianglePassport['classification'];
  verification: TpeTrianglePassport['verification'];
}): string {
  return sha256Hex(canonicalStringify(payload));
}

export function createTrianglePassport(inputOrSolution: TriangleInput | TriangleSolution): TpeEngineResult {
  try {
    let sol: TriangleSolution;
    let solverResult: SolveTriangleResult | undefined;
    let rawInput: Record<string, unknown>;
    let angleUnit: AngleUnit = 'deg';

    if (isTriangleSolution(inputOrSolution)) {
      sol = inputOrSolution;
      rawInput = sanitizeRawSnapshot({
        mode: 'SOLUTION',
        A: sol.exactValues?.A ?? sol.A,
        B: sol.exactValues?.B ?? sol.B,
        C: sol.exactValues?.C ?? sol.C,
      });
    } else {
      const { partial, originalSnapshot } = normalizeToPartialInput(inputOrSolution);
      angleUnit = partial.angleUnit ?? 'deg';
      rawInput = sanitizeRawSnapshot(originalSnapshot);
      solverResult = solveTriangle(inputOrSolution);

      if (solverResult.status === 'INVALID_INPUT' || solverResult.status === 'NO_SOLUTION' || solverResult.status === 'INSUFFICIENT_DATA') {
        return {
          success: false,
          solverResult,
          error: solverResult.explanation,
        };
      }
      if (!solverResult.solution) {
        return {
          success: false,
          solverResult,
          error: solverResult.explanation,
        };
      }
      sol = solverResult.solution;
    }

    const canonicalGeometry = buildCanonicalGeometry(sol);
    const geometryModel = buildGeometryModelFromSolution(sol, canonicalGeometry);
    const validationReport = validateTriangleGeometry(geometryModel);

    if (!validationReport.isValid) {
      return {
        success: false,
        solverResult,
        geometryModel,
        canonicalGeometry,
        validationReport,
        error: `Triangle validation failed: ${validationReport.errors.join('; ')}`,
      };
    }

    const classificationResult = classifyTriangle(sol);

    let tgpPassport: TgpPassport;
    let orientationNote: string | null = null;
    if (sol.mode === 'EXACT' && sol.exactValues) {
      const bigA = BigInt(sol.exactValues.A);
      const bigB = BigInt(sol.exactValues.B);
      const bigC = BigInt(sol.exactValues.C);
      const bigR = BigInt(sol.exactValues.r);

      const leg1 = bigA < bigB ? bigA : bigB;
      const leg2 = bigA < bigB ? bigB : bigA;
      orientationNote =
        bigA > bigB
          ? `Original orientation A=${bigA.toString()}, B=${bigB.toString()} (A_GT_B) normalized to TGP canonical order a=${leg1.toString()} < b=${leg2.toString()}.`
          : null;

      tgpPassport = createDiscreteTgpPassport({
        a: leg1,
        b: leg2,
        c: bigC,
        r: bigR,
        classification:
          classificationResult.status === 'APPLICABLE'
            ? classificationResult.classification
            : null,
        externalRef: sol.externalRef ?? null,
        provenance: {
          producer: 'tpe-engine',
          constructionMethod:
            classificationResult.status === 'APPLICABLE' ? 'M1_M5_ADAPTER' : 'DISCRETE_TRIPLE',
          notes: null,
        },
      });
    } else {
      tgpPassport = createContinuousTgpPassport({
        a: sol.A,
        b: sol.B,
        c: sol.C,
        r: sol.r,
        externalRef: sol.externalRef ?? null,
        provenance: {
          producer: 'tpe-engine',
          constructionMethod: 'CONTINUOUS_LEGS',
          notes: null,
        },
      });
    }

    const lengthUnit =
      'lengthUnit' in inputOrSolution && typeof inputOrSolution.lengthUnit === 'string' && inputOrSolution.lengthUnit.trim() !== ''
        ? inputOrSolution.lengthUnit.trim()
        : undefined;

    const inputProvenance: TpeTrianglePassport['inputProvenance'] = {
      rawInput,
      knownParameters: [...sol.knownParameters],
      reconstructedParameters: [...sol.reconstructedParameters],
      units: lengthUnit ? { angleUnit, lengthUnit } : { angleUnit },
      origin: orientationNote ? `${sol.origin ?? 'TPE_SOLVER'} | ${orientationNote}` : (sol.origin ?? 'TPE_SOLVER'),
    };

    const verification: TpeTrianglePassport['verification'] = {
      isValid: validationReport.isValid,
      mode: sol.mode,
      checksPassed: validationReport.checksPassed,
      totalChecks: validationReport.totalChecks,
      errors: [...validationReport.errors],
      warnings: [...validationReport.warnings],
    };

    const deterministicDigest = computeTpeDigest({
      tgpId: tgpPassport.identification.tgpId,
      inputProvenance,
      reconstruction: sol,
      canonicalGeometry,
      classification: classificationResult,
      verification,
    });

    const tpePassport: TpeTrianglePassport = {
      tpeVersion: TPE_ENGINE_VERSION,
      tgpVersion: tgpPassport.metadata.specVersion,
      identification: {
        tgpId: tgpPassport.identification.tgpId,
        deterministicDigest,
        domain: tgpPassport.identification.domain,
        mode: sol.mode,
        modelVersion: TPE_MATH_MODEL_VERSION,
      },
      inputProvenance,
      reconstruction: sol,
      canonicalGeometry,
      classification: classificationResult,
      verification,
      reproducibility: {
        algorithmId: `TPE_SOLVER_${TPE_ENGINE_VERSION}`,
        mathModelVersion: TPE_MATH_MODEL_VERSION,
        deterministicDigest,
      },
      tgpPassport,
    };

    return {
      success: true,
      passport: tgpPassport,
      tpePassport,
      solverResult,
      geometryModel,
      canonicalGeometry,
      classificationResult,
      validationReport,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface TpePassportVerificationResult {
  readonly isValid: boolean;
  readonly passportType: 'TGP_1_0' | 'TPE_1_1';
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly tgpReport: TgpValidationReport;
  readonly digestMatches?: boolean;
  readonly canonicalResidualsOk?: boolean;
}

export function verifyTrianglePassport(
  passport: TgpPassport | TpeTrianglePassport
): TpePassportVerificationResult {
  if (!isTpeTrianglePassport(passport)) {
    const tgpVerified = verifyTgpPassport(passport);
    return {
      isValid: tgpVerified.report.isValid,
      passportType: 'TGP_1_0',
      errors: tgpVerified.report.errors,
      warnings: tgpVerified.report.warnings,
      tgpReport: tgpVerified.report,
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  const tgpVerified = verifyTgpPassport(passport.tgpPassport);
  if (!tgpVerified.report.isValid) {
    errors.push(...tgpVerified.report.errors);
  }
  warnings.push(...tgpVerified.report.warnings);

  const expectedDigest = computeTpeDigest({
    tgpId: passport.tgpPassport.identification.tgpId,
    inputProvenance: passport.inputProvenance,
    reconstruction: passport.reconstruction,
    canonicalGeometry: passport.canonicalGeometry,
    classification: passport.classification,
    verification: passport.verification,
  });

  const digestMatches =
    passport.identification.deterministicDigest === expectedDigest &&
    passport.reproducibility.deterministicDigest === expectedDigest &&
    passport.identification.tgpId === passport.tgpPassport.identification.tgpId;

  if (!digestMatches) {
    errors.push(
      `TPE deterministic digest mismatch: expected "${expectedDigest}", got "${passport.identification.deterministicDigest}".`
    );
  }

  const res = passport.canonicalGeometry.incircle.tangencyResiduals;
  const r = passport.canonicalGeometry.incircle.r;
  const tolR = 1e-6 * Math.max(1, r);
  const canonicalResidualsOk =
    res.isInsideTriangle &&
    res.distA <= tolR &&
    res.distB <= tolR &&
    res.distC <= tolR;

  if (!canonicalResidualsOk) {
    errors.push(
      `Canonical incircle tangency residual check failed (dA=${res.distA}, dB=${res.distB}, dC=${res.distC}, inside=${res.isInsideTriangle}).`
    );
  }

  // Verify M1-M5 classification discipline
  if (
    passport.tgpPassport.identification.domain === 'CONTINUOUS' &&
    (passport.classification.status === 'APPLICABLE' ||
      passport.classification.classification !== null ||
      passport.tgpPassport.classification !== null)
  ) {
    errors.push('M1-M5 classification cannot be APPLICABLE on a CONTINUOUS passport.');
  }

  return {
    isValid: errors.length === 0,
    passportType: 'TPE_1_1',
    errors,
    warnings,
    tgpReport: tgpVerified.report,
    digestMatches,
    canonicalResidualsOk,
  };
}
