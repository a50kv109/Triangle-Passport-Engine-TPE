/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import type { PythagoreanTriple } from '../../core/classification/index.ts';
import type { ExactRational } from '../../core/exact/index.ts';
import {
  computeBerggrenFacetForTriple,
  computeSpornFacetForTriple,
  type BerggrenFacetResult,
  type SpornFacetResult,
} from '../../core/facets/index.ts';
import {
  resolveEuclideanParameters,
  type ClassMatrixRowFull,
  type ClassMatrixRowView,
  type ClassPassportResult,
  type FullClassMatrixResult,
  type LazyClassMatrix,
} from '../../core/passports/index.ts';
import {
  createDiscreteTgpPassport,
  TgpAdapterError,
  type TgpDiscreteBerggrenClassification,
  type TgpDiscreteClassContext,
  type TgpDiscreteClassification,
  type TgpDiscretePassport,
  type TgpDiscreteSpornClassification,
  type TgpExactRational,
} from '../index.ts';

/**
 * M1-M5 -> TGP 1.0 Read-Only Export Adapter.
 * Strictly consumes frozen M1-M5 public contracts without altering M1-M5 modules.
 */

function toTgpExactRational(q: ExactRational): TgpExactRational {
  return Object.freeze({
    num: q.num.toString(),
    den: q.den.toString(),
  });
}

function buildClassContext(
  classPassport: ClassPassportResult | undefined,
  tripleR: bigint,
  allowIncompleteClassContext: boolean
): TgpDiscreteClassContext | null {
  if (!classPassport) {
    return null;
  }
  if (classPassport.r !== tripleR) {
    throw new TgpAdapterError(
      `ClassPassport r=${classPassport.r.toString()} does not match triple r=${tripleR.toString()}`
    );
  }
  if (!classPassport.isComplete && !allowIncompleteClassContext) {
    throw new TgpAdapterError(
      `Refusing to attach INCOMPLETE ClassPassport (${classPassport.classId}, status=${classPassport.status}, certification=${classPassport.certificationStatus}) without allowIncompleteClassContext=true`
    );
  }
  return Object.freeze({
    classPassportSpecVersion: classPassport.specVersion,
    status: classPassport.status,
    certificationStatus: classPassport.certificationStatus,
    totalClassCountN:
      classPassport.numberTheory.N !== null
        ? classPassport.numberTheory.N.toString()
        : null,
    primitiveClassCountT:
      classPassport.numberTheory.T !== null
        ? classPassport.numberTheory.T.toString()
        : null,
    omegaStar:
      classPassport.numberTheory.omegaStar !== null
        ? classPassport.numberTheory.omegaStar.toString()
        : null,
    tauR:
      classPassport.numberTheory.tauR !== null
        ? classPassport.numberTheory.tauR.toString()
        : null,
  });
}

export interface M1M5ToTgpAdapterOptions {
  readonly classPassport?: ClassPassportResult;
  readonly allowIncompleteClassContext?: boolean;
  readonly spornFacet?: SpornFacetResult;
  readonly berggrenFacet?: BerggrenFacetResult;
  readonly enrichMissingFacets?: boolean;
  readonly producer?: string;
}

export function tgpFromM5MatrixRow(
  row: ClassMatrixRowFull | ClassMatrixRowView,
  options?: M1M5ToTgpAdapterOptions
): TgpDiscretePassport {
  if (typeof row !== 'object' || row === null) {
    throw new TgpAdapterError('M5 matrix row must be a non-null object');
  }

  const r0 = row.r / row.k;

  const euclidResolved = row.euclid
    ? {
        m: row.euclid.euclidM,
        n: row.euclid.euclidN,
        u: row.euclid.euclidU,
        v: row.euclid.euclidV,
      }
    : resolveEuclideanParameters({
        r: row.r,
        k: row.k,
        x: row.x,
        y: row.y,
        tripleId: row.tripleId,
        primitiveAncestor: {
          a: row.a / row.k,
          b: row.b / row.k,
          c: row.c / row.k,
          x: row.x / row.k,
          y: row.y / row.k,
        },
      });

  const tripleForFacets: PythagoreanTriple = {
    r: row.r,
    D: 2n * row.r,
    x: row.x,
    y: row.y,
    a: row.a,
    b: row.b,
    c: row.c,
    k: row.k,
    isPrimitive: row.isPrimitive,
    primitiveRadius: r0,
    primitiveAncestor: {
      a: row.a / row.k,
      b: row.b / row.k,
      c: row.c / row.k,
      x: row.x / row.k,
      y: row.y / row.k,
    },
    classId: row.classId,
    tripleId: row.tripleId,
    primId: row.primId,
    euclideanParams: euclidResolved,
  };

  let spornBlock: TgpDiscreteSpornClassification | null = null;
  if (options?.spornFacet) {
    if (options.spornFacet.tripleId !== row.tripleId) {
      throw new TgpAdapterError(
        `spornFacet.tripleId "${options.spornFacet.tripleId}" does not match row.tripleId "${row.tripleId}"`
      );
    }
    spornBlock = Object.freeze({
      spornX: toTgpExactRational(options.spornFacet.spornX),
      spornY: toTgpExactRational(options.spornFacet.spornY),
      spornZone: options.spornFacet.spornZone,
      rayBaseR0: options.spornFacet.rayBaseR0.toString(),
      parityCase: options.spornFacet.parityCase,
    });
  } else if (row.sporn) {
    spornBlock = Object.freeze({
      spornX: toTgpExactRational(row.sporn.spornX),
      spornY: toTgpExactRational(row.sporn.spornY),
      spornZone: row.sporn.spornZone,
      rayBaseR0: row.sporn.rayBaseR0.toString(),
      parityCase: row.sporn.parityCase,
    });
  } else if (options?.enrichMissingFacets) {
    const computedSporn = computeSpornFacetForTriple(tripleForFacets);
    spornBlock = Object.freeze({
      spornX: toTgpExactRational(computedSporn.spornX),
      spornY: toTgpExactRational(computedSporn.spornY),
      spornZone: computedSporn.spornZone,
      rayBaseR0: computedSporn.rayBaseR0.toString(),
      parityCase: computedSporn.parityCase,
    });
  }

  let berggrenBlock: TgpDiscreteBerggrenClassification | null = null;
  if (options?.berggrenFacet) {
    if (options.berggrenFacet.tripleId !== row.tripleId) {
      throw new TgpAdapterError(
        `berggrenFacet.tripleId "${options.berggrenFacet.tripleId}" does not match row.tripleId "${row.tripleId}"`
      );
    }
    berggrenBlock = Object.freeze({
      appliesToPrimitiveAncestor: options.berggrenFacet.appliesToPrimitiveAncestor,
      isRoot: options.berggrenFacet.isRoot,
      canonWord: Object.freeze([...options.berggrenFacet.canonWord]),
      rawWord: Object.freeze([...options.berggrenFacet.rawWord]),
      treeDepth: options.berggrenFacet.treeDepth.toString(),
      parentOperator: options.berggrenFacet.parentOperator,
      parentId: options.berggrenFacet.parentId,
    });
  } else if (row.berggren) {
    berggrenBlock = Object.freeze({
      appliesToPrimitiveAncestor: row.berggren.appliesToPrimitiveAncestor,
      isRoot: row.berggren.canonWord.length === 0,
      canonWord: Object.freeze([...row.berggren.canonWord]),
      rawWord: Object.freeze([...row.berggren.rawWord]),
      treeDepth: row.berggren.treeDepth.toString(),
      parentOperator: row.berggren.parentOperator,
      parentId: null,
    });
  } else if (options?.enrichMissingFacets) {
    const computedBerggren = computeBerggrenFacetForTriple(tripleForFacets);
    berggrenBlock = Object.freeze({
      appliesToPrimitiveAncestor: computedBerggren.appliesToPrimitiveAncestor,
      isRoot: computedBerggren.isRoot,
      canonWord: Object.freeze([...computedBerggren.canonWord]),
      rawWord: Object.freeze([...computedBerggren.rawWord]),
      treeDepth: computedBerggren.treeDepth.toString(),
      parentOperator: computedBerggren.parentOperator,
      parentId: computedBerggren.parentId,
    });
  }

  const classContext = buildClassContext(
    options?.classPassport,
    row.r,
    options?.allowIncompleteClassContext ?? false
  );

  const classification: TgpDiscreteClassification = Object.freeze({
    taxonomy: 'M1_M5_PYTHAGOREAN_INRADIUS',
    classId: row.classId,
    tripleId: row.tripleId,
    primId: row.primId,
    k: row.k.toString(),
    isPrimitive: row.isPrimitive,
    primitiveRadius: r0.toString(),
    euclid: Object.freeze({
      m: euclidResolved.m.toString(),
      n: euclidResolved.n.toString(),
      u: euclidResolved.u.toString(),
      v: euclidResolved.v.toString(),
    }),
    sporn: spornBlock,
    berggren: berggrenBlock,
    classContext,
  });

  return createDiscreteTgpPassport({
    a: row.a,
    b: row.b,
    c: row.c,
    r: row.r,
    classification,
    externalRef: row.tripleId,
    provenance: {
      producer: options?.producer ?? 'tgp-m1m5-adapter',
      constructionMethod: 'M1_M5_ADAPTER',
      sourceStandard: 'M1-M5@passports-0.1',
      sourceIds: [row.classId, row.tripleId, row.primId],
      notes: `Exported from M1-M5 discrete classification (${row.tripleId})`,
    },
  });
}

export function tgpFromM3Triple(
  triple: PythagoreanTriple,
  options?: M1M5ToTgpAdapterOptions
): TgpDiscretePassport {
  if (typeof triple !== 'object' || triple === null) {
    throw new TgpAdapterError('M3 PythagoreanTriple must be a non-null object');
  }

  const euclidResolved = resolveEuclideanParameters(triple);
  const spornFacet =
    options?.spornFacet ??
    (options?.enrichMissingFacets !== false ? computeSpornFacetForTriple(triple) : undefined);
  const berggrenFacet =
    options?.berggrenFacet ??
    (options?.enrichMissingFacets !== false ? computeBerggrenFacetForTriple(triple) : undefined);

  const syntheticRow: ClassMatrixRowView = {
    rowIdx: 0n,
    tripleId: triple.tripleId,
    classId: triple.classId,
    primId: triple.primId,
    r: triple.r,
    x: triple.x,
    y: triple.y,
    a: triple.a,
    b: triple.b,
    c: triple.c,
    k: triple.k,
    isPrimitive: triple.isPrimitive,
    euclid: {
      euclidM: euclidResolved.m,
      euclidN: euclidResolved.n,
      euclidU: euclidResolved.u,
      euclidV: euclidResolved.v,
    },
  };

  return tgpFromM5MatrixRow(syntheticRow, {
    ...options,
    spornFacet,
    berggrenFacet,
  });
}

export function tgpBatchFromM5Matrix(
  matrix: FullClassMatrixResult | LazyClassMatrix,
  options?: Omit<M1M5ToTgpAdapterOptions, 'spornFacet' | 'berggrenFacet'>
): readonly TgpDiscretePassport[] {
  const full = matrix.mode === 'FULL' ? matrix : matrix.toFullMatrix();
  return Object.freeze(
    full.rows.map((row) => tgpFromM5MatrixRow(row, options))
  );
}
