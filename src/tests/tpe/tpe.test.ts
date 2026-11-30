/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import {
  buildCanonicalGeometry,
  buildIncircle,
  buildTriangleGeometry,
  classifyTriangle,
  compareTrianglePassports,
  createTrianglePassport,
  deserializePassport,
  deserializeTgpPassport,
  findTriangleFamily,
  reconstructTriangle,
  serializePassport,
  serializeTgpPassport,
  solveTriangle,
  validateTriangleConstraints,
  validateTriangleGeometry,
  verifyTgpPassport,
  verifyTrianglePassport,
} from '../../tpe/index.ts';

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  [PASS] TPE: ${name}`);
  } catch (err) {
    console.error(`  [FAIL] TPE: ${name}`);
    throw err;
  }
}

function assertClose(actual: number, expected: number, tol = 1e-7, msg?: string): void {
  const diff = Math.abs(actual - expected);
  assert.ok(
    Number.isFinite(diff) && diff <= tol * Math.max(1, Math.abs(expected)),
    `${msg ?? 'assertClose'}: expected ${expected}, got ${actual} (diff=${diff})`
  );
}

console.log('Running Triangle Passport Engine (TPE) Golden & Property Test Suite...');

// 1-3. Classic discrete Pythagorean triples
runTest('1. Triangle 3-4-5 exact discrete passport & M1-M5 CL-R1-D2', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 3, b: 4, c: 5 });
  assert.equal(res.success, true);
  assert.ok(res.passport && res.tpePassport);
  assert.equal(res.passport.identification.domain, 'DISCRETE');
  assert.equal(res.passport.incircle.r, '1');
  assert.equal(res.passport.classification?.classId, 'CL-R1-D2');
  assert.equal(res.classificationResult?.status, 'APPLICABLE');
  assert.equal(res.tpePassport.canonicalGeometry.notationStandard, 'CANONICAL_OPPOSITE_SIDE_V1');
});

runTest('2. Triangle 5-12-13 exact discrete passport & M1-M5 CL-R2-D4', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 5, b: 12, c: 13 });
  assert.equal(res.success, true);
  assert.ok(res.passport);
  assert.equal(res.passport.incircle.r, '2');
  assert.equal(res.passport.classification?.classId, 'CL-R2-D4');
});

runTest('3. Triangle 8-15-17 exact discrete passport & r=3', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 8, b: 15, c: 17 });
  assert.equal(res.success, true);
  assert.equal(res.passport?.incircle.r, '3');
  assert.equal(res.classificationResult?.status, 'APPLICABLE');
});

// 4-6. Continuous triangles: rational, isosceles, irrational
runTest('4. Rational triangle 2.5-6-6.5 -> CONTINUOUS & M1-M5 NOT_APPLICABLE', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 2.5, b: 6, c: 6.5 });
  assert.equal(res.success, true);
  assert.equal(res.passport?.identification.domain, 'CONTINUOUS');
  assert.equal(res.passport?.classification, null);
  assert.equal(res.classificationResult?.status, 'NOT_APPLICABLE');
});

runTest('5. Isosceles right triangle 1-1-sqrt(2) -> CONTINUOUS, A_EQ_B', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 1, b: 1, c: Math.SQRT2 });
  assert.equal(res.success, true);
  assert.equal(res.passport?.identification.domain, 'CONTINUOUS');
  assert.equal(res.geometryModel?.legOrdering, 'A_EQ_B');
  assertClose(Number(res.geometryModel?.incircle.r), (2 - Math.SQRT2) / 2);
});

runTest('6. Irrational legs 1-sqrt(2)-sqrt(3) -> CONTINUOUS, exact Pythagorean relation', () => {
  const res = createTrianglePassport({ mode: 'PARTIAL', A: 1, B: Math.SQRT2 });
  assert.equal(res.success, true);
  assertClose(res.tpePassport!.reconstruction.C, Math.sqrt(3));
  assert.equal(res.tpePassport!.identification.domain, 'CONTINUOUS');
});

// 7-13. Partial parameter TriangleSolver reconstruction cases
runTest('7. Reconstruct from A + B only', () => {
  const s = solveTriangle({ A: 6, B: 8 });
  assert.equal(s.status, 'UNIQUE');
  assert.equal(s.solution?.exactValues?.C, '10');
  assert.equal(s.solution?.exactValues?.r, '2');
});

runTest('8. Reconstruct from A + C only (5, 13 -> 12)', () => {
  const s = solveTriangle({ A: 5, C: 13 });
  assert.equal(s.status, 'UNIQUE');
  assert.equal(s.solution?.exactValues?.B, '12');
  assert.equal(s.solution?.exactValues?.r, '2');
});

runTest('9. Reconstruct from A + alpha in degrees and radians', () => {
  const degRes = solveTriangle({ A: 3, alpha: 30, angleUnit: 'deg' });
  assert.equal(degRes.status, 'UNIQUE');
  assertClose(degRes.solution!.C, 6);
  assertClose(degRes.solution!.B, 3 * Math.sqrt(3));

  const radRes = solveTriangle({ A: 3, alpha: Math.PI / 6, angleUnit: 'rad' });
  assert.equal(radRes.status, 'UNIQUE');
  assertClose(radRes.solution!.C, 6);
  assertClose(radRes.solution!.B, 3 * Math.sqrt(3));
});

runTest('10. Reconstruct from r + A (r=2, A=5 -> B=12, C=13 and r=2, A=6 -> B=8, C=10)', () => {
  const s1 = solveTriangle({ r: 2, A: 5 });
  assert.equal(s1.status, 'UNIQUE');
  assert.equal(s1.solution?.mode, 'EXACT');
  assert.equal(s1.solution?.exactValues?.B, '12');
  assert.equal(s1.solution?.exactValues?.C, '13');

  const s2 = solveTriangle({ r: 2, A: 6 });
  assert.equal(s2.status, 'UNIQUE');
  assert.equal(s2.solution?.mode, 'EXACT');
  assert.equal(s2.solution?.exactValues?.B, '8');
  assert.equal(s2.solution?.exactValues?.C, '10');
});

runTest('11. Reconstruct from r + C (r=1, C=5 -> 3-4-5 & 4-3-5)', () => {
  const s = solveTriangle({ r: 1, C: 5 });
  assert.equal(s.status, 'MULTIPLE');
  assert.equal(s.solutions?.length, 2);
  assert.equal(s.solutions![0].exactValues?.A, '3');
  assert.equal(s.solutions![0].exactValues?.B, '4');
});

runTest('12. Reconstruct from r + S and r + P (r=2, P=30 -> 5-12-13)', () => {
  const sArea = solveTriangle({ r: 2, S: 30 });
  assert.equal(sArea.status, 'MULTIPLE');
  assert.equal(sArea.solutions![0].exactValues?.A, '5');
  assert.equal(sArea.solutions![0].exactValues?.B, '12');
  assert.equal(sArea.solutions![0].exactValues?.C, '13');

  const sPerim = solveTriangle({ r: 2, P: 30 });
  assert.equal(sPerim.status, 'MULTIPLE');
  assert.equal(sPerim.solutions![0].exactValues?.A, '5');
  assert.equal(sPerim.solutions![0].exactValues?.B, '12');
});

runTest('13. Reconstruct from S + C and P + A', () => {
  const sc = reconstructTriangle({ S: 6, C: 5 });
  assert.equal(sc.status, 'MULTIPLE');
  assertClose(sc.solutions![0].A, 3);
  assertClose(sc.solutions![0].B, 4);

  const pa = reconstructTriangle({ P: 12, A: 3 });
  assert.equal(pa.status, 'UNIQUE');
  assertClose(pa.solution!.B, 4);
  assertClose(pa.solution!.C, 5);
});

// 14-15. Underdetermined cases
runTest('14. Single parameter r=2 returns MULTIPLE 1-parameter family & findTriangleFamily', () => {
  const s = solveTriangle({ r: 2 });
  assert.equal(s.status, 'MULTIPLE');
  assert.ok(s.familyDescription);
  assert.equal(s.familyDescription.formula, 'B = 2r(A - r) / (A - 2r)');

  const famInt = findTriangleFamily({ r: 2, integerOnly: true });
  assert.equal(famInt.status, 'FOUND');
  assert.ok(famInt.solutions.some((x) => x.exactValues?.A === '5' && x.exactValues?.B === '12'));

  const famPrim = findTriangleFamily({ r: 2, integerOnly: true, primitiveOnly: true });
  assert.equal(famPrim.status, 'FOUND');
  assert.ok(famPrim.solutions.every((x) => x.exactValues?.A !== '6')); // 6-8-10 is scaled k=2
});

runTest('15. Angles only (alpha=30, beta=60) returns INSUFFICIENT_DATA', () => {
  const s = solveTriangle({ alpha: 30, beta: 60 });
  assert.equal(s.status, 'INSUFFICIENT_DATA');
  assert.equal(s.missingDegreesOfFreedom, 1);
  assert.ok(s.recommendedParameters && s.recommendedParameters.includes('A'));
});

// 16-18. Contradictions & Invalid Inputs (no silent mutation!)
runTest('16. Contradictory overdetermined A=3, B=4, C=6 preserves raw input & suggests C=5', () => {
  const s = solveTriangle({ A: 3, B: 4, C: 6 });
  assert.equal(s.status, 'NO_SOLUTION');
  assert.equal(s.originalInput.C, 6);
  assert.ok(s.contradictions && s.contradictions.length > 0);
  assert.equal(s.contradictions[0].violatedCondition, 'PYTHAGOREAN_HYPOTENUSE');
  assert.equal(s.contradictions[0].suggestedCorrections[0].field, 'C');
  assert.equal(s.contradictions[0].suggestedCorrections[0].suggestedValue, 5);

  const p = createTrianglePassport({ A: 3, B: 4, C: 6 });
  assert.equal(p.success, false);
});

runTest('17. Contradictory r + A bound violation (r=3, A=5 <= 2r)', () => {
  const s = solveTriangle({ r: 3, A: 5 });
  assert.equal(s.status, 'NO_SOLUTION');
  assert.equal(s.contradictions?.[0].violatedCondition, 'INCIRCLE_DIAMETER_BOUND');
});

runTest('18. Invalid inputs: negative side, alpha >= 90, non-90 gamma, P != 2p', () => {
  assert.equal(validateTriangleConstraints({ A: -3, B: 4 }).valid, false);
  assert.equal(validateTriangleConstraints({ A: 3, alpha: 95 }).valid, false);
  assert.equal(solveTriangle({ A: 3, B: 4, gamma: 80 }).status, 'NO_SOLUTION');
  assert.equal(solveTriangle({ P: 12, p: 7 }).status, 'NO_SOLUTION');
});

// 19-21. Canonical coordinates & World-frame 2D transformations (translation, rotation, reflection)
runTest('19. Canonical opposite-side geometry C=(0,0), A=(0,B), B=(A,0) & tangency residuals', () => {
  const geom = buildTriangleGeometry({ mode: 'SIDES', a: 3, b: 4, c: 5 });
  assert.deepEqual(geom.vertices.C, [0, 0]);
  assert.deepEqual(geom.vertices.A, [0, 4]);
  assert.deepEqual(geom.vertices.B, [3, 0]);
  assert.equal(geom.incircle.r, '1');
  assert.equal(geom.incircle.center.x, '1');
  assert.equal(geom.incircle.center.y, '1');
  assert.deepEqual(geom.incircle.touchPoints.onA, ['1', '0']);
  assert.deepEqual(geom.incircle.touchPoints.onB, ['0', '1']);

  const ic = buildIncircle(geom.canonical!);
  assertClose(ic.tangencyResiduals.distA, 0, 1e-12);
  assertClose(ic.tangencyResiduals.distB, 0, 1e-12);
  assertClose(ic.tangencyResiduals.distC, 0, 1e-12);
  assertClose(ic.tangencyResiduals.maxPerpResidual, 0, 1e-12);
  assert.equal(ic.tangencyResiduals.isInsideTriangle, true);
});

runTest('20. Translated, rotated, reflected 2D vertices preserve exact world-frame tangency |I - Tx| = r', () => {
  // Legacy test 6 check: B=(0,0), A=(3,0), C=(0,4) -> sideA=3, sideB=4
  const resLegacyOrder = createTrianglePassport({
    mode: 'VERTICES',
    A: [3, 0],
    B: [0, 0],
    C: [0, 4],
  });
  assert.equal(resLegacyOrder.success, true);
  assert.equal(resLegacyOrder.geometryModel?.a, '3');
  assert.equal(resLegacyOrder.geometryModel?.b, '4');

  // Translated & rotated (3-4-5 rotated by theta = atan2(4,3) and shifted by (10, -5))
  // Vector along leg A (length 3): (3*cos, 3*sin) = (3*0.6, 3*0.8) = (1.8, 2.4)
  // Vector along leg B (length 4, perpendicular): (-4*0.8, 4*0.6) = (-3.2, 2.4)
  const resRot = createTrianglePassport({
    mode: 'VERTICES',
    C: [10, -5],
    B: [11.8, -2.6],
    A: [6.8, -2.6],
  });
  assert.equal(resRot.success, true);
  assertClose(resRot.canonicalGeometry!.A, 3);
  assertClose(resRot.canonicalGeometry!.B, 4);
  assertClose(resRot.canonicalGeometry!.C, 5);
  assertClose(resRot.canonicalGeometry!.incircle.r, 1);
  assertClose(resRot.canonicalGeometry!.incircle.tangencyResiduals.distA, 0, 1e-9);
  assertClose(resRot.canonicalGeometry!.incircle.tangencyResiduals.distB, 0, 1e-9);
  assertClose(resRot.canonicalGeometry!.incircle.tangencyResiduals.distC, 0, 1e-9);
  assertClose(resRot.canonicalGeometry!.incircle.tangencyResiduals.maxPerpResidual, 0, 1e-9);
  assert.equal(resRot.canonicalGeometry!.incircle.tangencyResiduals.isInsideTriangle, true);

  // Reflected integer triangle: C=(10, 10), A=(10, 6), B=(7, 10)
  const resReflected = createTrianglePassport({
    mode: 'VERTICES',
    C: [10, 10],
    A: [10, 6],
    B: [7, 10],
  });
  assert.equal(resReflected.success, true);
  assert.equal(resReflected.tpePassport!.identification.domain, 'DISCRETE');
  assert.equal(resReflected.canonicalGeometry!.incircle.tangencyResiduals.isInsideTriangle, true);
});

runTest('21. Coordinate exactness guard: rational floats are APPROXIMATE, only integer exact roots are EXACT', () => {
  // 0.3-0.4-0.5 is NOT integer -> must be CONTINUOUS / APPROXIMATE
  const resFloatCoords = createTrianglePassport({
    mode: 'VERTICES',
    C: [0, 0],
    B: [0.3, 0],
    A: [0, 0.4],
  });
  assert.equal(resFloatCoords.success, true);
  assert.equal(resFloatCoords.geometryModel?.isExact, false);
  assert.equal(resFloatCoords.classificationResult?.status, 'NOT_APPLICABLE');

  // 1-1-sqrt(2) approximate coords -> must NOT be EXACT
  const resIrr = createTrianglePassport({
    mode: 'VERTICES',
    C: [0, 0],
    B: [1, 0],
    A: [0, 1],
  });
  assert.equal(resIrr.success, true);
  assert.equal(resIrr.geometryModel?.isExact, false);
});

// 22. Large BigInt > 2^53 precision preservation
runTest('22. Huge BigInt (> 2^53) triple preserves exact decimal strings without truncation', () => {
  const scale = 100000000000000001n; // > 10^17 (> 2^53)
  const aBig = 3n * scale;
  const bBig = 4n * scale;
  const cBig = 5n * scale;
  const res = createTrianglePassport({ mode: 'SIDES', a: aBig, b: bBig, c: cBig });
  assert.equal(res.success, true);
  assert.equal(res.geometryModel?.isExact, true);
  assert.equal(res.geometryModel?.a, aBig.toString());
  assert.equal(res.geometryModel?.b, bBig.toString());
  assert.equal(res.geometryModel?.c, cBig.toString());
  assert.equal(res.geometryModel?.incircle.r, scale.toString());
  assert.equal(res.passport?.identification.domain, 'DISCRETE');
});

// 23-24. Serialization, Verification, Deterministic ID, and Orientation Preservation
runTest('23. Serialization round-trip & verifyTrianglePassport on TGP 1.0 and TPE 1.1', () => {
  const res = createTrianglePassport({ mode: 'SIDES', a: 4n, b: 3n, c: 5n }); // A > B orientation
  assert.equal(res.success, true);
  assert.ok(res.passport && res.tpePassport);

  // TPE preserves user orientation A=4, B=3 while TGP discrete normalizes to a=3 < b=4
  assert.equal(res.tpePassport.reconstruction.exactValues?.A, '4');
  assert.equal(res.tpePassport.reconstruction.exactValues?.B, '3');
  assert.equal(res.tpePassport.reconstruction.legOrdering, 'A_GT_B');
  if (res.passport.identification.domain === 'DISCRETE') {
    assert.equal(res.passport.geometry.a, '3');
    assert.equal(res.passport.geometry.b, '4');
  }

  const verTgp = verifyTrianglePassport(res.passport);
  assert.equal(verTgp.isValid, true);
  const verTpe = verifyTrianglePassport(res.tpePassport);
  assert.equal(verTpe.isValid, true);
  assert.equal(verTpe.digestMatches, true);
  assert.equal(verTpe.canonicalResidualsOk, true);

  const jsonTpe = serializePassport(res.tpePassport);
  const restoredTpe = deserializePassport(jsonTpe);
  assert.equal(verifyTrianglePassport(restoredTpe).isValid, true);

  const jsonTgp = serializeTgpPassport(res.passport);
  const restoredTgp = deserializeTgpPassport(jsonTgp);
  assert.equal(verifyTgpPassport(restoredTgp).report.isValid, true);
});

runTest('24. Deterministic tgpId & comparison across passports', () => {
  const p1 = createTrianglePassport({ mode: 'SIDES', a: 5, b: 12, c: 13 });
  const p2 = createTrianglePassport({ A: 5, C: 13 });
  assert.equal(p1.passport?.identification.tgpId, p2.passport?.identification.tgpId);

  const p3 = createTrianglePassport({ mode: 'SIDES', a: 3, b: 4, c: 5 });
  const compDiff = compareTrianglePassports(p1.passport!, p3.passport!);
  assert.equal(compDiff.match, false);
  assert.ok(compDiff.differences.length > 0);

  const compSame = compareTrianglePassports(p1.tpePassport!, p2.tpePassport!);
  assert.equal(compSame.match, true);
});

// 25. Property-based tests: Leg-swap symmetry, Scaling invariance, Forward-Reverse consistency
runTest('25. Property tests: leg-swap symmetry, scaling invariance, forward-reverse consistency', () => {
  // Leg-swap symmetry A <-> B preserves C, r, S, P, tgpId
  const sAB = createTrianglePassport({ A: 8, B: 15 });
  const sBA = createTrianglePassport({ A: 15, B: 8 });
  assert.equal(sAB.passport?.identification.tgpId, sBA.passport?.identification.tgpId);
  assertClose(sAB.tpePassport!.reconstruction.alphaDeg, sBA.tpePassport!.reconstruction.betaDeg);

  // Scaling invariance by factor k = 2.5
  const base = solveTriangle({ A: 3, B: 4 }).solution!;
  const scaled = solveTriangle({ A: 3 * 2.5, B: 4 * 2.5 }).solution!;
  assertClose(scaled.r, base.r * 2.5);
  assertClose(scaled.P, base.P * 2.5);
  assertClose(scaled.S, base.S * 2.5 * 2.5);
  assertClose(scaled.alphaDeg, base.alphaDeg);

  // Forward-reverse consistency: reconstruct from every computed metric pair
  const canon = buildCanonicalGeometry(base);
  const pairs: Array<Parameters<typeof solveTriangle>[0]> = [
    { A: canon.A, B: canon.B },
    { A: canon.A, C: canon.C },
    { B: canon.B, C: canon.C },
    { r: canon.incircle.r, A: canon.A },
    { r: canon.incircle.r, B: canon.B },
    { A: canon.A, alpha: canon.alphaDeg, angleUnit: 'deg' },
    { C: canon.C, beta: canon.betaRad, angleUnit: 'rad' },
    { S: canon.area, A: canon.A },
    { P: canon.perimeter, B: canon.B },
  ];
  for (const input of pairs) {
    const solved = solveTriangle(input);
    assert.equal(solved.status, 'UNIQUE');
    assertClose(solved.solution!.A, canon.A, 1e-6);
    assertClose(solved.solution!.B, canon.B, 1e-6);
    assertClose(solved.solution!.C, canon.C, 1e-6);
    assertClose(solved.solution!.r, canon.incircle.r, 1e-6);
  }
});

// 26. M1-M5 classifyTriangle strict guard check
runTest('26. classifyTriangle strict guard returns NOT_APPLICABLE on non-exact or non-Pythagorean models', () => {
  const approxSol = solveTriangle({ A: 3.1, B: 4.2 }).solution!;
  const clsApprox = classifyTriangle(approxSol);
  assert.equal(clsApprox.status, 'NOT_APPLICABLE');
  assert.equal(clsApprox.classification, null);

  const exactModel = buildTriangleGeometry({ mode: 'SIDES', a: 3, b: 4, c: 5 });
  const valReport = validateTriangleGeometry(exactModel);
  assert.equal(valReport.isValid, true);
  assert.equal(valReport.checksPassed, 10);
});

console.log('All 26 TPE Golden & Property tests passed successfully.');
