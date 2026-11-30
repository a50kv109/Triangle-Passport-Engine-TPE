/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeRadiusNumberTheory,
} from '../../core/factorization/index.ts';
import {
  classifyRadius,
} from '../../core/classification/index.ts';
import {
  buildClassProfileFacet,
  computeBerggrenFacetsForClass,
  computeSpornFacetsForClass,
} from '../../core/facets/index.ts';
import {
  buildClassPassport,
  createLazyClassMatrix,
} from '../../core/passports/index.ts';
import {
  assertCompatibleTgpVersion,
  checkTgpCompatibility,
  createContinuousTgpPassport,
  createDiscreteTgpPassport,
  deserializeTgpPassport,
  isContinuousPassport,
  isDiscretePassport,
  serializeTgpPassport,
  TGP_SCHEMA_ID,
  TGP_SPEC_VERSION,
  TgpAdapterError,
  TgpInvariantError,
  TgpSerializationError,
  TgpValidationError,
  TgpVersionError,
  verifyTgpPassport,
} from '../../tgp/index.ts';
import {
  tgpBatchFromM5Matrix,
  tgpFromM3Triple,
  tgpFromM5MatrixRow,
} from '../../tgp/adapters/index.ts';

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    throw err;
  }
}

console.log('Running TGP 1.0 Golden & Invariant Test Suite...');

// ---------------------------------------------------------------------------
// 1. Canonical 3-4-5 right triangle with r = 1
// ---------------------------------------------------------------------------
runTest('1. Canonical 3-4-5 discrete triangle (r = 1)', () => {
  const p = createDiscreteTgpPassport({ a: 3n, b: 4n, c: 5n, r: 1n });
  assert.equal(isDiscretePassport(p), true);
  assert.equal(p.metadata.schema, TGP_SCHEMA_ID);
  assert.equal(p.metadata.specVersion, TGP_SPEC_VERSION);
  assert.equal(p.metadata.exactness, 'EXACT_INTEGER_STRING');
  assert.equal(p.identification.domain, 'DISCRETE');
  assert.ok(p.identification.tgpId.startsWith('TGP1-D-'));
  assert.equal(p.tolerance, null);
  assert.equal(p.classification, null);

  assert.equal(p.geometry.a, '3');
  assert.equal(p.geometry.b, '4');
  assert.equal(p.geometry.c, '5');
  assert.equal(p.geometry.perimeter, '12');
  assert.equal(p.geometry.semiPerimeter, '6');
  assert.equal(p.geometry.areaS, '6');
  assert.deepEqual(p.geometry.shapeRatio, { num: '3', den: '4' });
  assert.deepEqual(p.geometry.formT, { num: '4', den: '3' });
  assert.deepEqual(p.geometry.asymQ, { num: '1', den: '7' });
  assert.deepEqual(p.geometry.sinA, { num: '3', den: '5' });
  assert.deepEqual(p.geometry.cosA, { num: '4', den: '5' });
  assert.deepEqual(p.geometry.tanHalfA, { num: '1', den: '3' });
  assert.deepEqual(p.geometry.tanHalfB, { num: '1', den: '2' });

  assert.equal(p.incircle.r, '1');
  assert.equal(p.incircle.D, '2');
  assert.equal(p.incircle.twoRSquared, '2');
  assert.equal(p.incircle.x, '1');
  assert.equal(p.incircle.y, '2');
  assert.equal(p.incircle.tangentSegA, '3');
  assert.equal(p.incircle.tangentSegB, '2');
  assert.equal(p.incircle.tangentSegC, '1');
  assert.deepEqual(p.incircle.normS, { num: '6', den: '1' });
  assert.deepEqual(p.incircle.normP, { num: '12', den: '1' });

  assert.equal(p.invariants.allPassed, true);
  assert.equal(p.invariants.checks.length, 10);
  assert.equal(p.validation.status, 'VALID');
  assert.equal(p.validation.passedInvariantCount, 10);
});

// ---------------------------------------------------------------------------
// 2. Other integer Pythagorean triples + lossless r > 2^53 BigInt precision
// ---------------------------------------------------------------------------
runTest('2. Additional Pythagorean triples & lossless r > 2^53 BigInt round-trip', () => {
  // (5, 12, 13), r = 2
  const p51213 = createDiscreteTgpPassport({ a: '5', b: '12' });
  assert.equal(p51213.geometry.c, '13');
  assert.equal(p51213.incircle.r, '2');
  assert.equal(p51213.incircle.x, '1');
  assert.equal(p51213.incircle.y, '8');
  assert.equal(p51213.validation.isValid, true);

  // Scaled (10, 24, 26), r = 4
  const pScaled = createDiscreteTgpPassport({ a: 10n, b: 24n, c: 26n });
  assert.equal(pScaled.incircle.r, '4');
  assert.deepEqual(pScaled.geometry.shapeRatio, { num: '5', den: '12' });
  assert.equal(pScaled.validation.isValid, true);

  // Giant primitive triple with r > 2^53 (unsafe in IEEE-754 float64!)
  // u = 2^30, v = 2^25 + 1 -> coprime, opposite parity -> m = u + v, n = u
  const u = 1n << 30n;
  const v = (1n << 25n) + 1n;
  const m = u + v;
  const n = u;
  const leg1 = m * m - n * n;
  const leg2 = 2n * m * n;
  const aBig = leg1 < leg2 ? leg1 : leg2;
  const bBig = leg1 < leg2 ? leg2 : leg1;
  const cBig = m * m + n * n;
  const expectedR = u * v;
  assert.ok(expectedR > BigInt(Number.MAX_SAFE_INTEGER), 'Test radius must exceed 2^53');

  const giant = createDiscreteTgpPassport({ a: aBig, b: bBig, c: cBig });
  assert.equal(giant.incircle.r, expectedR.toString());
  const json = serializeTgpPassport(giant);
  const restored = deserializeTgpPassport(json);
  assert.equal(isDiscretePassport(restored), true);
  assert.equal(restored.incircle.r, expectedR.toString());
  assert.equal(restored.geometry.c, cBig.toString());
  assert.equal(restored.validation.isValid, true);
});

// ---------------------------------------------------------------------------
// 3. Continuous right triangles with real (non-integer) sides
// ---------------------------------------------------------------------------
runTest('3. Continuous real right triangles: (1, 1, sqrt(2)), (1, sqrt(2), sqrt(3)), (4, 3, 5)', () => {
  // 45-45-90 right isosceles
  const iso = createContinuousTgpPassport({ a: 1, b: 1 });
  assert.equal(isContinuousPassport(iso), true);
  assert.equal(iso.classification, null);
  assert.equal(iso.geometry.legOrdering, 'A_EQ_B');
  assert.ok(Math.abs(iso.geometry.c - Math.SQRT2) < 1e-12);
  assert.ok(Math.abs(iso.geometry.asymQ) < 1e-12);
  assert.ok(Math.abs(iso.geometry.angleAlphaDeg - 45) < 1e-12);
  assert.equal(iso.validation.isValid, true);

  // Irrational triangle 1 : sqrt(2) : sqrt(3)
  const irr = createContinuousTgpPassport({
    a: 1,
    b: Math.SQRT2,
    c: Math.sqrt(3),
  });
  assert.equal(irr.geometry.legOrdering, 'A_LT_B');
  assert.equal(irr.validation.isValid, true);
  assert.equal(irr.invariants.allPassed, true);

  // Reversed legs (4, 3, 5) allowed cleanly in CONTINUOUS mode
  const rev = createContinuousTgpPassport({ a: 4, b: 3, c: 5, r: 1 });
  assert.equal(rev.geometry.legOrdering, 'A_GT_B');
  assert.ok(rev.geometry.asymQ < 0);
  assert.equal(rev.validation.isValid, true);
});

// ---------------------------------------------------------------------------
// 4. Invalid geometric objects (continuous & discrete)
// ---------------------------------------------------------------------------
runTest('4. Invalid geometric objects rejected in both domains', () => {
  // Non-right continuous triangle (3, 4, 6)
  assert.throws(
    () => createContinuousTgpPassport({ a: 3, b: 4, c: 6 }),
    TgpInvariantError
  );

  // Triangle inequality failure (1, 2, 10)
  assert.throws(
    () => createContinuousTgpPassport({ a: 1, b: 2, c: 10 }),
    TgpInvariantError
  );

  // Negative / zero / NaN sides
  assert.throws(
    () => createContinuousTgpPassport({ a: -3, b: 4 }),
    TgpValidationError
  );
  assert.throws(
    () => createContinuousTgpPassport({ a: Number.NaN, b: 4 }),
    TgpValidationError
  );

  // Wrong inradius on valid 3-4-5
  assert.throws(
    () => createContinuousTgpPassport({ a: 3, b: 4, c: 5, r: 1.5 }),
    TgpInvariantError
  );

  // Discrete: non-Pythagorean integer legs (2, 3)
  assert.throws(
    () => createDiscreteTgpPassport({ a: 2n, b: 3n }),
    TgpValidationError
  );

  // Discrete: unsorted legs a >= b rejected
  assert.throws(
    () => createDiscreteTgpPassport({ a: 4n, b: 3n, c: 5n }),
    TgpValidationError
  );

  // Discrete: float string rejected
  assert.throws(
    () => createDiscreteTgpPassport({ a: '3.0', b: '4' }),
    TgpValidationError
  );

  // Discrete: wrong inradius rejected
  assert.throws(
    () => createDiscreteTgpPassport({ a: 3n, b: 4n, c: 5n, r: 2n }),
    TgpValidationError
  );
});

// ---------------------------------------------------------------------------
// 5. Passport without classification section (CONTINUOUS mode purity)
// ---------------------------------------------------------------------------
runTest('5. Continuous mode forbids classification block on creation and deserialization', () => {
  const scaled = createContinuousTgpPassport({
    a: 3 * Math.SQRT2,
    b: 4 * Math.SQRT2,
    externalRef: 'canonical:scaled-345-sqrt2',
  });
  assert.equal(scaled.classification, null);
  assert.equal(scaled.identification.domain, 'CONTINUOUS');
  assert.ok(scaled.identification.tgpId.startsWith('TGP1-C-'));

  // Attempting to sneak classification into createContinuousTgpPassport fails
  assert.throws(
    () =>
      createContinuousTgpPassport({
        a: 3,
        b: 4,
        classification: { fake: true },
      } as unknown as Parameters<typeof createContinuousTgpPassport>[0]),
    TgpValidationError
  );

  // Attempting to inject classification into serialized CONTINUOUS JSON fails
  const raw = JSON.parse(serializeTgpPassport(scaled)) as Record<string, unknown>;
  raw.classification = { taxonomy: 'M1_M5_PYTHAGOREAN_INRADIUS', classId: 'CL-R1-D2' };
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(raw)),
    TgpInvariantError
  );
});

// ---------------------------------------------------------------------------
// 6. Passport with M1-M5 classification via read-only M1-M5 -> TGP adapter
// ---------------------------------------------------------------------------
runTest('6. M1-M5 -> TGP adapter produces valid discrete passports with full classification', () => {
  const r = 6n;
  const nt = analyzeRadiusNumberTheory(r);
  const cls = classifyRadius(r);
  const spornFacets = computeSpornFacetsForClass(cls);
  const berggrenFacets = computeBerggrenFacetsForClass(cls);
  const profile = buildClassProfileFacet(cls, spornFacets, berggrenFacets);
  const classPassport = buildClassPassport({
    numberTheory: nt,
    classification: cls,
    profile,
  });
  const matrix = createLazyClassMatrix(cls, { spornFacets, berggrenFacets });

  // Single triple via M3 adapter
  const firstTriple = cls.allTriples[0];
  const fromTriple = tgpFromM3Triple(firstTriple, { classPassport });
  assert.equal(fromTriple.validation.isValid, true);
  assert.ok(fromTriple.classification !== null);
  assert.equal(fromTriple.classification.classId, classPassport.classId);
  assert.equal(fromTriple.classification.tripleId, firstTriple.tripleId);
  assert.equal(fromTriple.classification.classContext?.status, 'COMPLETE');
  assert.equal(
    fromTriple.classification.classContext?.totalClassCountN,
    nt.counters?.N.toString()
  );

  // Single row from lazy ClassMatrix (without pre-materializing SPORN/BERGGREN, enriched by adapter)
  const lazyRow = matrix.getRow(0n, ['EUCLID']);
  const fromLazy = tgpFromM5MatrixRow(lazyRow, {
    classPassport,
    enrichMissingFacets: true,
  });
  assert.equal(fromLazy.identification.tgpId, fromTriple.identification.tgpId);
  assert.ok(fromLazy.classification?.sporn !== null);
  assert.ok(fromLazy.classification?.berggren !== null);

  // Batch conversion across entire ClassMatrix
  const batch = tgpBatchFromM5Matrix(matrix, { classPassport });
  assert.equal(BigInt(batch.length), matrix.rowCount);
  for (const item of batch) {
    assert.equal(item.validation.isValid, true);
    assert.equal(item.classification?.classId, 'CL-R6-D12');
    const rt = deserializeTgpPassport(serializeTgpPassport(item));
    assert.equal(rt.identification.tgpId, item.identification.tgpId);
  }

  // Adapter refuses INCOMPLETE ClassPassport by default
  const incompleteClassPassport = {
    ...classPassport,
    status: 'INCOMPLETE' as const,
    isComplete: false,
  };
  assert.throws(
    () =>
      tgpFromM3Triple(firstTriple, {
        classPassport: incompleteClassPassport,
      }),
    TgpAdapterError
  );
});

// ---------------------------------------------------------------------------
// 7. Incompatible passport versions
// ---------------------------------------------------------------------------
runTest('7. Incompatible passport versions and schema IDs fail cleanly', () => {
  const valid = createDiscreteTgpPassport({ a: 3n, b: 4n, c: 5n });
  const baseObj = JSON.parse(serializeTgpPassport(valid)) as Record<string, unknown> & {
    metadata: Record<string, unknown>;
  };

  // Compatible 1.x minor version passes version check
  assert.equal(checkTgpCompatibility(TGP_SCHEMA_ID, '1.4.2').compatible, true);
  assert.equal(assertCompatibleTgpVersion(TGP_SCHEMA_ID, '1.4.2').minor, 4);

  // Incompatible major versions & malformed versions
  for (const badVersion of ['2.0.0', '0.9.0', '1.0', 'v1.0.0', '']) {
    assert.equal(checkTgpCompatibility(TGP_SCHEMA_ID, badVersion).compatible, false);
    assert.throws(
      () => assertCompatibleTgpVersion(TGP_SCHEMA_ID, badVersion),
      TgpVersionError
    );

    const mutated = structuredClone(baseObj);
    mutated.metadata.specVersion = badVersion;
    assert.throws(
      () => deserializeTgpPassport(JSON.stringify(mutated)),
      TgpVersionError
    );
  }

  // Wrong schema ID
  const wrongSchema = structuredClone(baseObj);
  wrongSchema.metadata.schema = 'legacy.triangle.v1';
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(wrongSchema)),
    TgpVersionError
  );
});

// ---------------------------------------------------------------------------
// 8. Data loss / corruption during serialization & deserialization
// ---------------------------------------------------------------------------
runTest('8. Data loss, tampering, and corruption caught during deserialization', () => {
  const validDiscrete = createDiscreteTgpPassport({ a: 84n, b: 187n, c: 205n });
  const jsonStr = serializeTgpPassport(validDiscrete, { pretty: true });
  const roundTripped = deserializeTgpPassport(jsonStr);
  assert.equal(roundTripped.identification.tgpId, validDiscrete.identification.tgpId);
  assert.equal(roundTripped.incircle.r, '33');

  // 8a. Empty / truncated / invalid JSON
  assert.throws(() => deserializeTgpPassport(''), TgpSerializationError);
  assert.throws(() => deserializeTgpPassport(jsonStr.slice(0, 80)), TgpSerializationError);
  assert.throws(() => deserializeTgpPassport('[]'), TgpSerializationError);

  // 8b. Missing required section
  const missingInc = JSON.parse(jsonStr) as Record<string, unknown>;
  delete missingInc.incircle;
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(missingInc)),
    TgpSerializationError
  );

  // 8c. Corrupted geometry value (keeps old tgpId or breaks Pythagoras)
  const badSide = JSON.parse(jsonStr) as {
    geometry: Record<string, unknown>;
  };
  badSide.geometry.a = '85';
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(badSide)),
    TgpInvariantError
  );

  // 8d. Unnormalized exact rational { num: "2", den: "4" }
  const badRat = JSON.parse(jsonStr) as {
    geometry: { shapeRatio: { num: string; den: string } };
  };
  badRat.geometry.shapeRatio = { num: '168', den: '374' };
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(badRat)),
    TgpInvariantError
  );

  // 8e. Forged validation status on tampered passport
  const forged = JSON.parse(jsonStr) as {
    validation: { status: string; isValid: boolean };
  };
  forged.validation.status = 'INVALID';
  forged.validation.isValid = false;
  assert.throws(
    () => deserializeTgpPassport(JSON.stringify(forged)),
    TgpValidationError
  );

  // 8f. verifyTgpPassport non-throwing inspection returns INVALID report on tampered copy
  const tamperedCopy = JSON.parse(jsonStr) as typeof validDiscrete & {
    incircle: { r: string };
  };
  tamperedCopy.incircle.r = '34';
  const verifyRes = verifyTgpPassport(tamperedCopy);
  assert.equal(verifyRes.report.status, 'INVALID');
  assert.equal(verifyRes.report.isValid, false);
  assert.ok(verifyRes.report.errors.length > 0);
});

// ---------------------------------------------------------------------------
// 9. Static architecture & arithmetic separation audit
// ---------------------------------------------------------------------------
runTest('9. Static isolation guard: standalone src/tgp core has zero M1-M5/Canonical/Legacy imports and zero float64 in discrete engine', () => {
  const tgpRoot = path.resolve(process.cwd(), 'src/tgp');
  const coreFiles = fs
    .readdirSync(tgpRoot)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => path.join(tgpRoot, f));

  assert.ok(coreFiles.length >= 8, 'Expected standalone TGP source files');

  for (const file of coreFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(
      !/\.\.\/core\/|\.\.\/math\/|\.\.\/canonical\//.test(src),
      `Standalone TGP core file ${path.basename(file)} must NOT depend on M1-M5, Legacy, or Canonical stands`
    );
  }

  const stripComments = (code: string): string =>
    code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  for (const discreteFile of ['exactMath.ts', 'discreteValidation.ts']) {
    const src = stripComments(fs.readFileSync(path.join(tgpRoot, discreteFile), 'utf8'));
    assert.ok(
      !/\bMath\.|\bNumber\(|\bparseFloat|\bparseInt|\bFloat64/.test(src),
      `Discrete TGP file ${discreteFile} must NOT contain float64 arithmetic`
    );
  }

  for (const contFile of ['continuousValidation.ts']) {
    const src = stripComments(fs.readFileSync(path.join(tgpRoot, contFile), 'utf8'));
    assert.ok(
      !/BigInt/.test(src),
      `Continuous TGP file ${contFile} must NOT use BigInt`
    );
  }
});

console.log('All TGP 1.0 tests passed.');
