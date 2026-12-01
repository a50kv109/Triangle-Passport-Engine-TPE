/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import {
  computeAdaptiveGridScale,
  computeAutoFitTransform,
  computeCanonicalBoundingBox,
  formatGridNumber,
  formatMathDisplayValue,
  zoomAroundPoint,
} from '../geometry/adaptiveGrid.ts';
import { toMath, toScreen } from '../geometry/transforms.ts';
import {
  createTrianglePassport,
  tryParseExactRationalString,
  verifyTrianglePassport,
} from '../tpe/index.ts';

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  [PASS] AdaptiveGrid: ${name}`);
  } catch (err) {
    console.error(`  [FAIL] AdaptiveGrid: ${name}`);
    throw err;
  }
}

function assertClose(actual: number, expected: number, tol = 1e-9, msg?: string): void {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    msg ?? `Expected ${actual} to be within ${tol} of ${expected}`
  );
}

console.log('Running Adaptive Coordinate Grid & Scale Management Test Suite...');

// 1–5. Multi-scale Canonical Triangles: 3-4, 30-40, 300-400, 3000-4000, 0.003-0.004
const scaleScenarios = [
  { A: 3, B: 4, expectedStep: 1, label: 'Small (3, 4, 5)' },
  { A: 30, B: 40, expectedStep: 10, label: 'Medium (30, 40, 50)' },
  { A: 300, B: 400, expectedStep: 100, label: 'Large (300, 400, 500)' },
  { A: 3000, B: 4000, expectedStep: 1000, label: 'Very Large (3000, 4000, 5000)' },
  { A: 0.003, B: 0.004, expectedStep: 0.001, label: 'Micro (0.003, 0.004, 0.005)' },
];

for (const sc of scaleScenarios) {
  runTest(`1. Multi-scale AutoFit & AdaptiveGridScale for ${sc.label}`, () => {
    const res = createTrianglePassport({ mode: 'PARTIAL', A: sc.A, B: sc.B });
    assert.equal(res.success, true);
    assert.ok(res.canonicalGeometry && res.validationReport?.isValid);

    const geom = res.canonicalGeometry!;
    const bounds = computeCanonicalBoundingBox(geom, { includeCircumcircle: false });
    const fit = computeAutoFitTransform(bounds, 720, 520);
    const grid = computeAdaptiveGridScale({
      viewportWidth: 720,
      viewportHeight: 520,
      scale: fit.scale,
      origin: fit.origin,
      objectBounds: bounds,
    });

    assert.equal(grid.gridStep, sc.expectedStep);
    assert.ok(grid.visibleDivisionsY >= 4 && grid.visibleDivisionsY <= 12);
    assert.ok(grid.stepPx >= 50, `Expected readable stepPx >= 50, got ${grid.stepPx}`);

    // Verify triangle proportionality, incenter position, radius, and touch points remain unchanged
    assertClose(geom.A, sc.A, 1e-12 * sc.A);
    assertClose(geom.B, sc.B, 1e-12 * sc.B);
    assertClose(geom.incircle.r, (sc.A + sc.B - Math.hypot(sc.A, sc.B)) / 2, 1e-12 * sc.A);
    assertClose(geom.incircle.center.x, geom.incircle.r, 1e-12 * sc.A);
    assertClose(geom.incircle.center.y, geom.incircle.r, 1e-12 * sc.A);

    // Verify all vertices fit cleanly inside viewport screen bounds
    const sA = toScreen(geom.vertices.A, fit.origin, fit.scale);
    const sB = toScreen(geom.vertices.B, fit.origin, fit.scale);
    const sC = toScreen(geom.vertices.C, fit.origin, fit.scale);
    for (const pt of [sA, sB, sC]) {
      assert.ok(pt.x >= 40 && pt.x <= 680, `Vertex x=${pt.x} out of padded viewport`);
      assert.ok(pt.y >= 40 && pt.y <= 470, `Vertex y=${pt.y} out of padded viewport`);
    }
  });
}

runTest('2. Extreme aspect ratio legs (A=1, B=100) and very small values (0.00015, 0.0002)', () => {
  const elongated = createTrianglePassport({ mode: 'PARTIAL', A: 1, B: 100 });
  assert.equal(elongated.success, true);
  const b1 = computeCanonicalBoundingBox(elongated.canonicalGeometry!);
  const fit1 = computeAutoFitTransform(b1, 720, 520);
  const g1 = computeAdaptiveGridScale({ viewportWidth: 720, viewportHeight: 520, scale: fit1.scale, objectBounds: b1 });
  assert.ok([10, 20, 25, 50].includes(g1.gridStep), `Unexpected elongated step ${g1.gridStep}`);
  assert.ok(g1.stepPx >= 48);

  const tiny = createTrianglePassport({ mode: 'PARTIAL', A: 0.00015, B: 0.0002 });
  assert.equal(tiny.success, true);
  const b2 = computeCanonicalBoundingBox(tiny.canonicalGeometry!);
  const fit2 = computeAutoFitTransform(b2, 720, 520);
  const g2 = computeAdaptiveGridScale({ viewportWidth: 720, viewportHeight: 520, scale: fit2.scale, objectBounds: b2 });
  assert.ok(g2.gridStep > 0 && g2.gridStep < 0.001);
  assert.ok(g2.stepPx >= 48);
  const tickStr = formatGridNumber(g2.gridStep, g2.displayPrecision, g2.useScientific);
  assert.ok(tickStr.length > 0 && tickStr !== '0');
});

runTest('3. Layer toggle (Thales circumcircle Ko) expands AutoFit bounding box safely', () => {
  const res = createTrianglePassport({ mode: 'PARTIAL', A: 300, B: 400 });
  const geom = res.canonicalGeometry!;
  const boxWithoutKo = computeCanonicalBoundingBox(geom, { includeCircumcircle: false });
  const boxWithKo = computeCanonicalBoundingBox(geom, { includeCircumcircle: true });
  assert.ok(boxWithKo.minX < boxWithoutKo.minX);
  assert.ok(boxWithKo.minY < boxWithoutKo.minY);

  const fitKo = computeAutoFitTransform(boxWithKo, 720, 520);
  const kox = (geom.vertices.A.x + geom.vertices.B.x) / 2;
  const koy = (geom.vertices.A.y + geom.vertices.B.y) / 2;
  const ro = geom.C / 2;
  const topLeft = toScreen({ x: kox - ro, y: koy + ro }, fitKo.origin, fitKo.scale);
  const bottomRight = toScreen({ x: kox + ro, y: koy - ro }, fitKo.origin, fitKo.scale);
  assert.ok(topLeft.x >= 40 && topLeft.y >= 40);
  assert.ok(bottomRight.x <= 680 && bottomRight.y <= 470);
});

runTest('4. Manual grid step vs Auto grid step & Zoom/Reset zero-drift invariance', () => {
  const res = createTrianglePassport({ mode: 'PARTIAL', A: 30, B: 40 });
  const geom = res.canonicalGeometry!;
  const origA = geom.A;
  const origB = geom.B;
  const bounds = computeCanonicalBoundingBox(geom);
  const fit = computeAutoFitTransform(bounds, 720, 520);

  // Manual zoom in and out should keep anchor screen point invariant and never mutate math model
  const anchor = { x: 360, y: 260 };
  const anchorMathBefore = toMath(anchor, fit.origin, fit.scale);
  let view = zoomAroundPoint(fit.scale, fit.origin, anchor, 1.5);
  view = zoomAroundPoint(view.scale, view.origin, anchor, 1.5);
  view = zoomAroundPoint(view.scale, view.origin, anchor, 1 / 2.25);
  const anchorMathAfter = toMath(anchor, view.origin, view.scale);
  assertClose(anchorMathAfter.x, anchorMathBefore.x, 1e-11);
  assertClose(anchorMathAfter.y, anchorMathBefore.y, 1e-11);

  // Manual grid step remains fixed when zooming, while Auto adjusts dynamically
  const manualGrid = computeAdaptiveGridScale({
    viewportWidth: 720,
    viewportHeight: 520,
    scale: fit.scale * 3,
    mode: 'manual',
    manualGridStep: 10,
  });
  assert.equal(manualGrid.gridStep, 10);

  const autoZoomedIn = computeAdaptiveGridScale({
    viewportWidth: 720,
    viewportHeight: 520,
    scale: fit.scale * 5,
    mode: 'auto',
  });
  assert.ok(autoZoomedIn.gridStep < 10);

  // Original canonical coordinates remain identical
  assert.equal(geom.A, origA);
  assert.equal(geom.B, origB);
});

runTest('5. Narrow viewport prevents label crowding via AdaptiveGridScale', () => {
  const res = createTrianglePassport({ mode: 'PARTIAL', A: 3000, B: 4000 });
  const bounds = computeCanonicalBoundingBox(res.canonicalGeometry!);
  const narrowFit = computeAutoFitTransform(bounds, 320, 320);
  const narrowGrid = computeAdaptiveGridScale({
    viewportWidth: 320,
    viewportHeight: 320,
    scale: narrowFit.scale,
    objectBounds: bounds,
    unitLabel: 'mm',
  });
  assert.ok(narrowGrid.stepPx >= 54, `Narrow viewport stepPx=${narrowGrid.stepPx} should avoid label overlap`);
});

runTest('6. Exact rational input (355/113) & LengthUnit (mm) preservation in passport without auto-conversion', () => {
  const parsed = tryParseExactRationalString('355/113');
  assert.ok(parsed !== null);
  assert.equal(parsed!.raw, '355/113');
  assertClose(parsed!.approx, 355 / 113, 1e-15);

  const res = createTrianglePassport({
    mode: 'PARTIAL',
    A: '355/113',
    B: '4',
    lengthUnit: 'mm',
  });
  assert.equal(res.success, true);
  assert.ok(res.tpePassport);
  assert.equal(res.tpePassport!.inputProvenance.rawInput.A, '355/113');
  assert.equal(res.tpePassport!.inputProvenance.units.lengthUnit, 'mm');
  assertClose(res.tpePassport!.reconstruction.A, 355 / 113, 1e-14);
  assertClose(res.tpePassport!.canonicalGeometry.A, 355 / 113, 1e-14);
  assert.equal(formatMathDisplayValue(0.003, 0.001), '0.003');
});

runTest('7. AutoFit updates screen transform across viewport resizes without changing geometry', () => {
  const res = createTrianglePassport({ mode: 'PARTIAL', A: 300, B: 400 });
  assert.equal(res.success, true);
  const geom = res.canonicalGeometry!;
  const bounds = computeCanonicalBoundingBox(geom, { includeCircumcircle: false });

  const viewports = [
    { width: 720, height: 520 },
    { width: 480, height: 360 },
    { width: 1200, height: 800 },
  ];

  const scales: number[] = [];
  for (const vp of viewports) {
    const fit = computeAutoFitTransform(bounds, vp.width, vp.height);
    scales.push(fit.scale);
    const grid = computeAdaptiveGridScale({
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      scale: fit.scale,
      origin: fit.origin,
      objectBounds: bounds,
    });
    assert.ok(grid.stepPx >= 50, `Expected readable stepPx after resize to ${vp.width}x${vp.height}`);

    for (const pt of [geom.vertices.A, geom.vertices.B, geom.vertices.C]) {
      const s = toScreen(pt, fit.origin, fit.scale);
      assert.ok(s.x >= 40 && s.x <= vp.width - 40, `x=${s.x} out of bounds for ${vp.width}x${vp.height}`);
      assert.ok(s.y >= 40 && s.y <= vp.height - 40, `y=${s.y} out of bounds for ${vp.width}x${vp.height}`);
    }
  }

  assert.ok(scales[1] < scales[0] && scales[0] < scales[2], 'AutoFit scale should adapt monotonically with viewport size');
});

runTest('8. Passport UI-Independence: geometry & SHA-256 digests invariant under zoom, gridStep, and viewport changes', () => {
  const resBefore = createTrianglePassport({ mode: 'PARTIAL', A: 300, B: 400 });
  assert.equal(resBefore.success, true);
  const passportBefore = resBefore.tpePassport!;
  const geomBefore = passportBefore.canonicalGeometry;

  const tgpIdBefore = passportBefore.identification.tgpId;
  const digestBefore = passportBefore.identification.deterministicDigest;
  const coordsSnapshot = JSON.stringify({
    A: geomBefore.A,
    B: geomBefore.B,
    C: geomBefore.C,
    r: geomBefore.incircle.r,
    vertices: geomBefore.vertices,
    incenter: geomBefore.incircle.center,
    touchPoints: geomBefore.incircle.touchPoints,
  });

  // Simulate UI view manipulations: AutoFit, zoom in/out, manual gridStep, narrow viewport
  const bounds = computeCanonicalBoundingBox(geomBefore, { includeCircumcircle: true });
  const fitDesktop = computeAutoFitTransform(bounds, 1024, 768);
  const zoomed = zoomAroundPoint(fitDesktop.scale, fitDesktop.origin, { x: 512, y: 384 }, 4.5);
  computeAdaptiveGridScale({
    viewportWidth: 1024,
    viewportHeight: 768,
    scale: zoomed.scale,
    origin: zoomed.origin,
    mode: 'manual',
    manualGridStep: 25,
    objectBounds: bounds,
  });
  const fitMobile = computeAutoFitTransform(bounds, 320, 320);
  computeAdaptiveGridScale({
    viewportWidth: 320,
    viewportHeight: 320,
    scale: fitMobile.scale,
    origin: fitMobile.origin,
    mode: 'auto',
    objectBounds: bounds,
  });

  // Re-issue & verify passport for same triangle; UI transform state is strictly external
  const resAfter = createTrianglePassport({ mode: 'PARTIAL', A: 300, B: 400 });
  assert.equal(resAfter.success, true);
  const passportAfter = resAfter.tpePassport!;
  const verification = verifyTrianglePassport(passportAfter);
  assert.equal(verification.isValid, true);
  assert.equal(verification.digestMatches, true);

  assert.equal(passportAfter.identification.tgpId, tgpIdBefore);
  assert.equal(passportAfter.identification.deterministicDigest, digestBefore);
  assert.equal(
    JSON.stringify({
      A: passportAfter.canonicalGeometry.A,
      B: passportAfter.canonicalGeometry.B,
      C: passportAfter.canonicalGeometry.C,
      r: passportAfter.canonicalGeometry.incircle.r,
      vertices: passportAfter.canonicalGeometry.vertices,
      incenter: passportAfter.canonicalGeometry.incircle.center,
      touchPoints: passportAfter.canonicalGeometry.incircle.touchPoints,
    }),
    coordsSnapshot
  );
});

console.log('All Adaptive Coordinate Grid & Scale Management tests passed.');
