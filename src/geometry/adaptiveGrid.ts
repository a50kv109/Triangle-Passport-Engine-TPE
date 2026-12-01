/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import type { Point2D } from '../types/geometry.ts';
import type { CanonicalGeometryModel } from '../tpe/types.ts';

export type GridStepMode = 'auto' | 'manual';

export interface BoundingBox2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly width: number;
  readonly height: number;
}

export interface ViewScaleTransform {
  readonly scale: number;
  readonly origin: Point2D;
}

export interface ViewportPadding {
  readonly top?: number;
  readonly right?: number;
  readonly bottom?: number;
  readonly left?: number;
}

export interface AdaptiveGridScaleOptions {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly scale: number; // View scale: pixels per 1 mathematical unit
  readonly origin?: Point2D;
  readonly objectBounds?: BoundingBox2D;
  readonly mode?: GridStepMode;
  readonly manualGridStep?: number;
  readonly targetDivisions?: number; // Aim for ~5–10 divisions on visible axis (default 7)
  readonly minLabelSpacingPx?: number; // Floor spacing to prevent label overlap
  readonly unitLabel?: string;
}

export interface AdaptiveGridScaleResult {
  readonly gridStep: number; // Spacing between major grid lines in math units
  readonly stepPx: number; // Spacing between major grid lines in screen pixels
  readonly labelStride: number; // Draw tick label every Nth grid line (>= 1)
  readonly lineStride: number; // Draw grid line every Nth step if manual step is ultra-dense
  readonly displayPrecision: number;
  readonly useScientific: boolean;
  readonly visibleDivisionsX: number;
  readonly visibleDivisionsY: number;
  readonly mode: GridStepMode;
  readonly presetSteps: readonly number[];
}

export const MIN_VIEW_SCALE = 1e-6;
export const MAX_VIEW_SCALE = 1e8;

const NICE_MANTISSAS = [1, 2, 5] as const;

/**
 * Computes decimal precision needed to represent a nice grid step cleanly without rounding error.
 */
export function computeStepPrecision(step: number): { precision: number; useScientific: boolean } {
  if (!Number.isFinite(step) || step <= 0) {
    return { precision: 2, useScientific: false };
  }
  const abs = Math.abs(step);
  if (abs < 1e-4 || abs >= 1e7) {
    return { precision: 2, useScientific: true };
  }
  const exp = Math.floor(Math.log10(abs));
  if (exp >= 0) {
    // Handles 1, 2, 5, 10, 20, 50, ... cleanly; check fractional tail if manual step
    const rounded = Math.round(abs);
    if (Math.abs(abs - rounded) <= 1e-9) {
      return { precision: 0, useScientific: false };
    }
    return { precision: 2, useScientific: false };
  }
  const decimals = Math.min(8, Math.max(0, -exp));
  // Check if mantissa is e.g. 2.5 * 10^-2 -> needs one extra digit
  const scaled = abs * Math.pow(10, decimals);
  if (Math.abs(scaled - Math.round(scaled)) > 1e-6) {
    return { precision: Math.min(8, decimals + 1), useScientific: false };
  }
  return { precision: decimals, useScientific: false };
}

/**
 * Formats a coordinate or grid tick cleanly without "-0" or float representation noise.
 */
export function formatGridNumber(value: number, precision: number, useScientific = false): string {
  if (!Number.isFinite(value)) return String(value);
  const clean = Math.abs(value) < 1e-12 ? 0 : value;
  if (clean === 0) return '0';
  if (useScientific || Math.abs(clean) < 1e-4 || Math.abs(clean) >= 1e7) {
    return clean.toExponential(Math.min(3, Math.max(1, precision))).replace(/\.?0+e/, 'e');
  }
  const fixed = clean.toFixed(Math.min(8, Math.max(0, precision)));
  // Strip trailing fractional zeros while keeping integer digits
  if (fixed.includes('.')) {
    return fixed.replace(/\.?0+$/, '');
  }
  return fixed;
}

/**
 * Formats a mathematical coordinate / length for HUD display according to active magnitude/grid precision
 * without altering the underlying mathematical number.
 */
export function formatMathDisplayValue(value: number, referenceStep?: number): string {
  if (!Number.isFinite(value)) return String(value);
  const clean = Math.abs(value) < 1e-15 ? 0 : value;
  if (clean === 0) return '0';

  const abs = Math.abs(clean);
  if (abs < 1e-4 || abs >= 1e7) {
    return clean.toPrecision(5).replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  }

  if (referenceStep !== undefined && Number.isFinite(referenceStep) && referenceStep > 0) {
    const { precision } = computeStepPrecision(referenceStep);
    const extraDigits = Math.min(8, precision + 2);
    const rounded = Number(clean.toFixed(extraDigits));
    return String(rounded);
  }

  return Number(clean.toPrecision(6)).toString();
}

/**
 * Estimates minimum pixel spacing between adjacent axis labels so text never overlaps.
 */
function estimateMinLabelSpacingPx(
  sampleValue: number,
  precision: number,
  useScientific: boolean,
  unitLabel?: string,
  baseMinPx = 54
): number {
  const txt = formatGridNumber(sampleValue, precision, useScientific);
  const unitChars = unitLabel && unitLabel !== 'unit' ? unitLabel.length + 1 : 0;
  // ~6.8px per JetBrains Mono 10px char + generous horizontal clearance
  const estimatedWidth = (txt.length + unitChars * 0.5) * 7.2 + 24;
  return Math.max(baseMinPx, estimatedWidth);
}

/**
 * Generates nice {1, 2, 5} * 10^k candidate steps around an exponent.
 */
function buildNiceCandidates(centerExp: number): number[] {
  const candidates: number[] = [];
  for (let exp = centerExp - 2; exp <= centerExp + 2; exp++) {
    const pow = Math.pow(10, exp);
    for (const m of NICE_MANTISSAS) {
      const val = Number((m * pow).toPrecision(6));
      if (Number.isFinite(val) && val > 0) {
        candidates.push(val);
      }
    }
  }
  return candidates;
}

/**
 * AdaptiveGridScale:
 * Computes grid spacing (in math units) independently from mathematical coordinates and view scale.
 * Aims for ~5–10 readable major divisions on the visible axis while preventing label collisions.
 */
export function computeAdaptiveGridScale(options: AdaptiveGridScaleOptions): AdaptiveGridScaleResult {
  const width = Math.max(100, options.viewportWidth || 720);
  const height = Math.max(100, options.viewportHeight || 480);
  const scale = Number.isFinite(options.scale) && options.scale > 0 ? options.scale : 50;
  const targetDivisions = Math.max(3, Math.min(12, options.targetDivisions ?? 7));
  const baseMinPx = options.minLabelSpacingPx ?? 54;
  const mode: GridStepMode = options.mode ?? 'auto';

  const visibleSpanX = width / scale;
  const visibleSpanY = height / scale;
  const constrainingSpan = Math.min(visibleSpanX, visibleSpanY);
  const widerSpan = Math.max(visibleSpanX, visibleSpanY);

  // Target ideal step aiming for ~targetDivisions on the constraining viewport axis
  const targetDivisionsEffective = Math.max(4, Math.min(targetDivisions, Math.floor(Math.min(width, height) / baseMinPx)));
  const idealStep = constrainingSpan / targetDivisionsEffective;
  const centerExp = Math.floor(Math.log10(Math.max(1e-12, idealStep)));
  const candidates = buildNiceCandidates(centerExp);

  // Determine the auto grid step first (used both in auto mode and for preset step list)
  const targetPxPerCell = Math.max(baseMinPx, Math.min(width, height) / targetDivisionsEffective);
  let bestAutoStep = candidates[Math.floor(candidates.length / 2)] ?? 1;
  let bestScore = Number.POSITIVE_INFINITY;

  const refMaxCoord = options.objectBounds
    ? Math.max(
        Math.abs(options.objectBounds.minX),
        Math.abs(options.objectBounds.maxX),
        Math.abs(options.objectBounds.minY),
        Math.abs(options.objectBounds.maxY),
        widerSpan
      )
    : widerSpan;

  for (const cand of candidates) {
    const stepPx = cand * scale;
    const { precision, useScientific } = computeStepPrecision(cand);
    const minSpacingPx = estimateMinLabelSpacingPx(refMaxCoord, precision, useScientific, options.unitLabel, baseMinPx);

    if (stepPx < minSpacingPx * 0.92) {
      continue; // Would cause label crowding / collision
    }

    const divsMinAxis = constrainingSpan / cand;
    const divsMaxAxis = widerSpan / cand;

    let penalty = Math.abs(Math.log(stepPx / targetPxPerCell));
    // Gently reward steps producing 5–10 divisions on the visible axes
    if (divsMinAxis < 3.5) penalty += (3.5 - divsMinAxis) * 0.6;
    if (divsMaxAxis > 12) penalty += (divsMaxAxis - 12) * 0.2;

    if (penalty < bestScore) {
      bestScore = penalty;
      bestAutoStep = cand;
    }
  }

  // Fallback if all candidates were tighter than minSpacingPx (pick largest candidate >= minSpacing)
  if (!Number.isFinite(bestScore)) {
    const fallback = candidates.find((c) => c * scale >= baseMinPx) ?? candidates[candidates.length - 1] ?? 1;
    bestAutoStep = fallback;
  }

  const autoIdx = candidates.indexOf(bestAutoStep);
  const presetStart = Math.max(0, (autoIdx >= 0 ? autoIdx : 3) - 3);
  const presetEnd = Math.min(candidates.length, presetStart + 7);
  const presetSteps = candidates.slice(presetStart, presetEnd);

  const chosenStep =
    mode === 'manual' &&
    options.manualGridStep !== undefined &&
    Number.isFinite(options.manualGridStep) &&
    options.manualGridStep > 0
      ? options.manualGridStep
      : bestAutoStep;

  const stepPx = chosenStep * scale;
  const { precision, useScientific } = computeStepPrecision(chosenStep);
  const requiredLabelPx = estimateMinLabelSpacingPx(
    refMaxCoord,
    precision,
    useScientific,
    options.unitLabel,
    baseMinPx
  );

  // In manual mode, if user picks a very fine step and zooms out, prevent SVG lag & label overlap
  const lineStride = stepPx < 6 ? Math.max(1, Math.ceil(12 / Math.max(0.05, stepPx))) : 1;
  const effectiveLinePx = stepPx * lineStride;
  const labelStride =
    effectiveLinePx < requiredLabelPx
      ? Math.max(1, Math.ceil(requiredLabelPx / Math.max(1, stepPx)))
      : lineStride;

  return {
    gridStep: chosenStep,
    stepPx,
    labelStride,
    lineStride,
    displayPrecision: precision,
    useScientific,
    visibleDivisionsX: visibleSpanX / chosenStep,
    visibleDivisionsY: visibleSpanY / chosenStep,
    mode,
    presetSteps,
  };
}

/**
 * Computes exact mathematical bounding box of a CanonicalGeometryModel,
 * including vertices, incircle Ki, touch points, and optionally Thales circumcircle Ko.
 */
export function computeCanonicalBoundingBox(
  model: CanonicalGeometryModel,
  options?: { includeCircumcircle?: boolean }
): BoundingBox2D {
  const r = model.incircle.r;
  const ix = model.incircle.center.x;
  const iy = model.incircle.center.y;

  const xs = [
    model.vertices.A.x,
    model.vertices.B.x,
    model.vertices.C.x,
    ix - r,
    ix + r,
    model.incircle.touchPoints.Ta.x,
    model.incircle.touchPoints.Tb.x,
    model.incircle.touchPoints.Tc.x,
  ];
  const ys = [
    model.vertices.A.y,
    model.vertices.B.y,
    model.vertices.C.y,
    iy - r,
    iy + r,
    model.incircle.touchPoints.Ta.y,
    model.incircle.touchPoints.Tb.y,
    model.incircle.touchPoints.Tc.y,
  ];

  if (options?.includeCircumcircle) {
    const kox = (model.vertices.A.x + model.vertices.B.x) / 2;
    const koy = (model.vertices.A.y + model.vertices.B.y) / 2;
    const ro = model.C / 2;
    xs.push(kox - ro, kox + ro);
    ys.push(koy - ro, koy + ro);
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(maxX - minX, 1e-12),
    height: Math.max(maxY - minY, 1e-12),
  };
}

/**
 * AutoFit:
 * Computes isotropic view scale (X and Y scales equal so angles & circles stay undistorted)
 * and screen origin offset to center the object bounding box within padded viewport bounds.
 * Never alters mathematical coordinates.
 */
export function computeAutoFitTransform(
  bounds: BoundingBox2D,
  viewportWidth: number,
  viewportHeight: number,
  padding: ViewportPadding = {}
): ViewScaleTransform {
  const padTop = padding.top ?? 64;
  const padRight = padding.right ?? 48;
  const padBottom = padding.bottom ?? 58;
  const padLeft = padding.left ?? 58;

  const usableW = Math.max(80, viewportWidth - padLeft - padRight);
  const usableH = Math.max(80, viewportHeight - padTop - padBottom);

  const scaleX = usableW / Math.max(bounds.width, 1e-12);
  const scaleY = usableH / Math.max(bounds.height, 1e-12);
  const scale = Math.min(MAX_VIEW_SCALE, Math.max(MIN_VIEW_SCALE, Math.min(scaleX, scaleY)));

  const centerMathX = (bounds.minX + bounds.maxX) / 2;
  const centerMathY = (bounds.minY + bounds.maxY) / 2;
  const centerScreenX = padLeft + usableW / 2;
  const centerScreenY = padTop + usableH / 2;

  return {
    scale,
    origin: {
      x: centerScreenX - centerMathX * scale,
      y: centerScreenY + centerMathY * scale,
    },
  };
}

/**
 * Zooms cleanly around an anchor screen point without accumulating coordinate drift.
 */
export function zoomAroundPoint(
  currentScale: number,
  currentOrigin: Point2D,
  anchorScreen: Point2D,
  zoomFactor: number,
  minScale = MIN_VIEW_SCALE,
  maxScale = MAX_VIEW_SCALE
): ViewScaleTransform {
  const newScale = Math.min(maxScale, Math.max(minScale, currentScale * zoomFactor));
  const ratio = newScale / currentScale;
  return {
    scale: newScale,
    origin: {
      x: anchorScreen.x - (anchorScreen.x - currentOrigin.x) * ratio,
      y: anchorScreen.y - (anchorScreen.y - currentOrigin.y) * ratio,
    },
  };
}

/**
 * Computes human-readable scale & display metrics separated from mathematical coordinates.
 */
export function computeDisplayScaleInfo(scalePxPerUnit: number, gridStep: number): {
  pxPerUnitLabel: string;
  pxPerCell: number;
  ratioDisplay: string;
} {
  const pxPerUnitLabel =
    scalePxPerUnit >= 100
      ? scalePxPerUnit.toFixed(0)
      : scalePxPerUnit >= 1
      ? scalePxPerUnit.toFixed(2)
      : scalePxPerUnit >= 0.01
      ? scalePxPerUnit.toFixed(4)
      : scalePxPerUnit.toExponential(2);

  // Express screen-to-math scale relative to 96 CSS px/unit baseline (~1 unit = 96px -> 1:1)
  const baselinePx = 96;
  const rawRatio = scalePxPerUnit / baselinePx;
  let ratioDisplay = '1 : 1';
  if (rawRatio >= 1.05) {
    const mult = rawRatio >= 10 ? Math.round(rawRatio) : Number(rawRatio.toPrecision(2));
    ratioDisplay = `${mult} : 1`;
  } else if (rawRatio <= 0.95) {
    const inv = 1 / Math.max(1e-12, rawRatio);
    const denom = inv >= 10 ? Math.round(inv) : Number(inv.toPrecision(2));
    ratioDisplay = `1 : ${denom}`;
  }

  return {
    pxPerUnitLabel,
    pxPerCell: gridStep * scalePxPerUnit,
    ratioDisplay,
  };
}
