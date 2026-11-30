/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  FileCode,
  GitCompare,
  Layers,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { LanguageCode } from '../../i18n/translations.ts';
import {
  buildCanonicalGeometry,
  compareTrianglePassports,
  createTrianglePassport,
  findTriangleFamily,
  serializePassport,
  solveTriangle,
  type AngleUnit,
  type CanonicalGeometryModel,
  type FamilySearchResult,
  type PartialTriangleInput,
  type PassportComparisonResult,
  type Point2D,
  type SolveTriangleResult,
  type TpeEngineResult,
  type TriangleInput,
  type TriangleSolution,
} from '../../tpe/index.ts';

interface TpeWorkspaceProps {
  lang?: LanguageCode;
  setLang?: (lang: LanguageCode) => void;
  onReturnToClassification: () => void;
}

type TpeSectionId =
  | 'build'
  | 'geometry'
  | 'passport'
  | 'classification'
  | 'search'
  | 'verification'
  | 'docs';

type InputFormMode = 'PARTIAL' | 'VERTICES';
type PassportViewTab = 'TGP_1_0' | 'TPE_1_1';

interface PartialFormState {
  A: string;
  B: string;
  C: string;
  alpha: string;
  beta: string;
  r: string;
  S: string;
  P: string;
  angleUnit: AngleUnit;
}

interface VerticesFormState {
  ax: string;
  ay: string;
  bx: string;
  by: string;
  cx: string;
  cy: string;
}

const INITIAL_PARTIAL_FORM: PartialFormState = {
  A: '3',
  B: '4',
  C: '5',
  alpha: '',
  beta: '',
  r: '',
  S: '',
  P: '',
  angleUnit: 'deg',
};

const INITIAL_VERTICES_FORM: VerticesFormState = {
  ax: '0',
  ay: '4',
  bx: '3',
  by: '0',
  cx: '0',
  cy: '0',
};

const UI_COPY = {
  ru: {
    brand: 'Triangle Passport Engine',
    subtitle: 'Deterministic Geometry Reconstruction & Canonical Triangle Passport',
    returnBtn: 'К лаборатории классификации',
    sections: {
      build: '01. Построение',
      geometry: '02. Геометрия',
      passport: '03. Паспорт',
      classification: '04. Классификация',
      search: '05. Поиск по радиусу',
      verification: '06. Верификация',
      docs: '07. Документация',
    },
    presetsLabel: 'Эталонные сценарии',
    tabPartial: 'Частичные параметры',
    tabVertices: 'Координаты 2D',
    solveBtn: 'Реконструировать и создать паспорт',
    clearBtn: 'Сбросить поля',
    unitDeg: 'Градусы (deg)',
    unitRad: 'Радианы (rad)',
    canvasTitle: 'Каноническая геометрическая модель (CANONICAL_OPPOSITE_SIDE_V1)',
    frameWorld: 'Світова система (Vertices)',
    frameCanonical: 'Канонічна (C = 0,0)',
    showPartitions: 'Разбиение инцентра I',
    validationTitle: 'Верификация инвариантов (TPE-VAL-01..10)',
    classificationTitle: 'Дискретная классификация M1–M5',
    passportTitle: 'Инспектор паспорта TGP 1.0 / TPE 1.1 (JSON)',
    compareTitle: 'Сравнение паспортов',
    compareBtn: 'Сравнить с текущим',
    copyBtn: 'Копировать JSON',
    copiedBtn: 'Скопировано',
    downloadBtn: 'Скачать .json',
    applyFix: 'Применить исправление',
    searchTitle: 'Реконструкция от вписанной окружности (Incircle-First)',
    searchBtn: 'Найти треугольники по радиусу',
    integerOnly: 'Только целые (M1–M5)',
    primitiveOnly: 'Только примитивные',
    selectRowHint: 'Нажмите на строку, чтобы построить чертёж и паспорт',
    noDiagram: 'Недостаточно данных или противоречивые условия для построения треугольника.',
  },
  en: {
    brand: 'Triangle Passport Engine',
    subtitle: 'Deterministic Geometry Reconstruction & Canonical Triangle Passport',
    returnBtn: 'Classification Lab',
    sections: {
      build: '01. Build / Reconstruct',
      geometry: '02. Canonical Geometry',
      passport: '03. Passport Inspector',
      classification: '04. M1–M5 Classification',
      search: '05. Radius Family Search',
      verification: '06. Verification',
      docs: '07. Documentation',
    },
    presetsLabel: 'Reference Scenarios',
    tabPartial: 'Partial Parameters',
    tabVertices: '2D Coordinates',
    solveBtn: 'Reconstruct & Issue Passport',
    clearBtn: 'Clear Fields',
    unitDeg: 'Degrees (deg)',
    unitRad: 'Radians (rad)',
    canvasTitle: 'Canonical Geometric Model (CANONICAL_OPPOSITE_SIDE_V1)',
    frameWorld: 'World Frame (Vertices)',
    frameCanonical: 'Canonical Frame (C = 0,0)',
    showPartitions: 'Incenter Partition Rays',
    validationTitle: 'Invariant Validation (TPE-VAL-01..10)',
    classificationTitle: 'M1–M5 Discrete Classification',
    passportTitle: 'Passport Inspector TGP 1.0 / TPE 1.1 (JSON)',
    compareTitle: 'Compare Passports',
    compareBtn: 'Compare Against Current',
    copyBtn: 'Copy JSON',
    copiedBtn: 'Copied',
    downloadBtn: 'Download .json',
    applyFix: 'Apply Correction',
    searchTitle: 'Incircle-First Family Reconstruction',
    searchBtn: 'Search Triangles by Radius',
    integerOnly: 'Integer Triples Only (M1–M5)',
    primitiveOnly: 'Primitive Triples Only',
    selectRowHint: 'Click any row to visualize geometry and inspect its passport',
    noDiagram: 'Insufficient data or contradictory constraints to construct a triangle.',
  },
  uk: {
    brand: 'Triangle Passport Engine',
    subtitle: 'Deterministic Geometry Reconstruction & Canonical Triangle Passport',
    returnBtn: 'До лабораторії класифікації',
    sections: {
      build: '01. Побудова',
      geometry: '02. Геометрія',
      passport: '03. Паспорт',
      classification: '04. Класифікація',
      search: '05. Пошук за радіусом',
      verification: '06. Верифікація',
      docs: '07. Документація',
    },
    presetsLabel: 'Еталонні сценарії',
    tabPartial: 'Часткові параметри',
    tabVertices: 'Координати 2D',
    solveBtn: 'Реконструювати та створити паспорт',
    clearBtn: 'Скинути поля',
    unitDeg: 'Градуси (deg)',
    unitRad: 'Радіани (rad)',
    canvasTitle: 'Канонічна геометрична модель (CANONICAL_OPPOSITE_SIDE_V1)',
    frameWorld: 'Світова система (Vertices)',
    frameCanonical: 'Канонічна (C = 0,0)',
    showPartitions: 'Розбиття від I',
    validationTitle: 'Верифікація інвариантів (TPE-VAL-01..10)',
    classificationTitle: 'Дискретна класифікація M1–M5',
    passportTitle: 'Інспектор паспорта TGP 1.0 / TPE 1.1 (JSON)',
    compareTitle: 'Порівняння паспортів',
    compareBtn: 'Порівняти з поточним',
    copyBtn: 'Копіювати JSON',
    copiedBtn: 'Скопійовано',
    downloadBtn: 'Завантажити .json',
    applyFix: 'Застосувати виправлення',
    searchTitle: 'Реконструкція від вписаного кола (Incircle-First)',
    searchBtn: 'Знайти трикутники за радіусом',
    integerOnly: 'Лише цілі (M1–M5)',
    primitiveOnly: 'Лише примитивні',
    selectRowHint: 'Натисніть на рядок, щоб побудувати креслення та паспорт',
    noDiagram: 'Недостатньо даних або суперечливі умови для побудови трикутника.',
  },
} as const;

function parseOptionalInput(raw: string): string | number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  if (/^[+-]?[1-9]\d*$/.test(trimmed) || trimmed === '0') {
    return trimmed;
  }
  const n = Number(trimmed);
  return Number.isNaN(n) ? trimmed : n;
}

function formatNum(val: number, digits = 6): string {
  if (!Number.isFinite(val)) return String(val);
  if (Number.isInteger(val)) return val.toString();
  return Number(val.toPrecision(digits)).toString();
}

function buildPartialInputFromForm(form: PartialFormState): PartialTriangleInput {
  const input: PartialTriangleInput = {
    mode: 'PARTIAL',
    angleUnit: form.angleUnit,
  };
  const A = parseOptionalInput(form.A);
  const B = parseOptionalInput(form.B);
  const C = parseOptionalInput(form.C);
  const r = parseOptionalInput(form.r);
  const S = parseOptionalInput(form.S);
  const P = parseOptionalInput(form.P);
  if (A !== undefined) input.A = A;
  if (B !== undefined) input.B = B;
  if (C !== undefined) input.C = C;
  if (r !== undefined) input.r = r;
  if (S !== undefined) input.S = S;
  if (P !== undefined) input.P = P;
  if (form.alpha.trim() !== '') input.alpha = Number(form.alpha.trim());
  if (form.beta.trim() !== '') input.beta = Number(form.beta.trim());
  return input;
}

interface GeometryDiagramProps {
  canonical: CanonicalGeometryModel;
  useWorldFrame: boolean;
  showPartitionRays: boolean;
}

const GeometryDiagram: React.FC<GeometryDiagramProps> = ({
  canonical,
  useWorldFrame,
  showPartitionRays,
}) => {
  const activeCanon = useMemo(() => {
    if (useWorldFrame || canonical.frameType === 'CANONICAL_STANDARD') {
      return canonical;
    }
    return buildCanonicalGeometry({
      A: canonical.A,
      B: canonical.B,
      C: canonical.C,
      alphaDeg: canonical.alphaDeg,
      alphaRad: canonical.alphaRad,
      betaDeg: canonical.betaDeg,
      betaRad: canonical.betaRad,
      gammaDeg: 90,
      gammaRad: Math.PI / 2,
      r: canonical.incircle.r,
      S: canonical.area,
      P: canonical.perimeter,
      p: canonical.semiperimeter,
      mode: canonical.isExact ? 'EXACT' : 'APPROXIMATE',
      isExact: canonical.isExact,
      exactValues: canonical.exactValues,
      legOrdering: canonical.legOrdering,
      knownParameters: [],
      reconstructedParameters: [],
    });
  }, [canonical, useWorldFrame]);

  const pts = [activeCanon.vertices.A, activeCanon.vertices.B, activeCanon.vertices.C];
  const xs = pts.map((pt) => pt.x);
  const ys = pts.map((pt) => pt.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);

  const W = 620;
  const H = 400;
  const pad = 64;
  const scale = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
  const cxWorld = (minX + maxX) / 2;
  const cyWorld = (minY + maxY) / 2;

  const toSvg = (pt: Point2D): { x: number; y: number } => ({
    x: W / 2 + (pt.x - cxWorld) * scale,
    y: H / 2 - (pt.y - cyWorld) * scale,
  });

  const sA = toSvg(activeCanon.vertices.A);
  const sB = toSvg(activeCanon.vertices.B);
  const sC = toSvg(activeCanon.vertices.C);
  const sI = toSvg(activeCanon.incircle.center);
  const sTa = toSvg(activeCanon.incircle.touchPoints.Ta);
  const sTb = toSvg(activeCanon.incircle.touchPoints.Tb);
  const sTc = toSvg(activeCanon.incircle.touchPoints.Tc);
  const svgR = activeCanon.incircle.r * scale;

  const unitVec = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  };
  const uCB = unitVec(sC, sB);
  const uCA = unitVec(sC, sA);
  const sqSize = Math.min(18, Math.max(10, svgR * 0.45));
  const sqP1 = { x: sC.x + uCB.x * sqSize, y: sC.y + uCB.y * sqSize };
  const sqP2 = {
    x: sC.x + (uCB.x + uCA.x) * sqSize,
    y: sC.y + (uCB.y + uCA.y) * sqSize,
  };
  const sqP3 = { x: sC.x + uCA.x * sqSize, y: sC.y + uCA.y * sqSize };

  const centroid = { x: (sA.x + sB.x + sC.x) / 3, y: (sA.y + sB.y + sC.y) / 3 };
  const labelOffset = (pt: { x: number; y: number }, dist = 18) => {
    const dx = pt.x - centroid.x;
    const dy = pt.y - centroid.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: pt.x + (dx / len) * dist, y: pt.y + (dy / len) * dist };
  };

  const lA = labelOffset(sA, 20);
  const lB = labelOffset(sB, 20);
  const lC = labelOffset(sC, 20);
  const lTa = labelOffset(sTa, 14);
  const lTb = labelOffset(sTb, 14);
  const lTc = labelOffset(sTc, 14);

  const midAB = { x: (sA.x + sB.x) / 2, y: (sA.y + sB.y) / 2 };
  const midBC = { x: (sB.x + sC.x) / 2, y: (sB.y + sC.y) / 2 };
  const midAC = { x: (sA.x + sC.x) / 2, y: (sA.y + sC.y) / 2 };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-96 bg-slate-50 rounded-xl border border-slate-200 select-none shadow-inner"
      role="img"
      aria-label="Canonical right triangle with inscribed circle and tangency points"
    >
      <defs>
        <pattern id="tpe-grid-fin" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#tpe-grid-fin)" />

      {/* Triangle polygon */}
      <polygon
        points={`${sC.x},${sC.y} ${sB.x},${sB.y} ${sA.x},${sA.y}`}
        fill="rgba(37, 99, 235, 0.07)"
        stroke="#1d4ed8"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Right angle marker at C */}
      <polyline
        points={`${sqP1.x},${sqP1.y} ${sqP2.x},${sqP2.y} ${sqP3.x},${sqP3.y}`}
        fill="none"
        stroke="#64748b"
        strokeWidth="1.6"
      />

      {/* Optional incenter partition rays */}
      {showPartitionRays && (
        <g stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3">
          <line x1={sI.x} y1={sI.y} x2={sA.x} y2={sA.y} />
          <line x1={sI.x} y1={sI.y} x2={sB.x} y2={sB.y} />
          <line x1={sI.x} y1={sI.y} x2={sC.x} y2={sC.y} />
        </g>
      )}

      {/* Incircle Ki */}
      <circle
        cx={sI.x}
        cy={sI.y}
        r={svgR}
        fill="rgba(5, 150, 105, 0.09)"
        stroke="#059669"
        strokeWidth="2.2"
      />

      {/* Perpendicular inradius segments I -> Ta, Tb, Tc */}
      <g stroke="#059669" strokeWidth="1.4" strokeDasharray="4 3">
        <line x1={sI.x} y1={sI.y} x2={sTa.x} y2={sTa.y} />
        <line x1={sI.x} y1={sI.y} x2={sTb.x} y2={sTb.y} />
        <line x1={sI.x} y1={sI.y} x2={sTc.x} y2={sTc.y} />
      </g>

      {/* Tangency points */}
      <circle cx={sTa.x} cy={sTa.y} r="4.2" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx={sTb.x} cy={sTb.y} r="4.2" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx={sTc.x} cy={sTc.y} r="4.2" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />

      {/* Incenter I */}
      <circle cx={sI.x} cy={sI.y} r="5" fill="#d97706" stroke="#ffffff" strokeWidth="1.6" />
      <text
        x={sI.x + 9}
        y={sI.y - 7}
        className="text-[12px] font-mono font-semibold fill-amber-800"
      >
        I({formatNum(activeCanon.incircle.center.x, 4)}, {formatNum(activeCanon.incircle.center.y, 4)})
      </text>

      {/* Vertices A, B, C */}
      <circle cx={sA.x} cy={sA.y} r="4.5" fill="#1e293b" />
      <circle cx={sB.x} cy={sB.y} r="4.5" fill="#1e293b" />
      <circle cx={sC.x} cy={sC.y} r="4.5" fill="#1e293b" />

      <text
        x={lA.x}
        y={lA.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[12px] font-mono font-bold fill-slate-900"
      >
        A({formatNum(activeCanon.vertices.A.x, 4)},{formatNum(activeCanon.vertices.A.y, 4)})
      </text>
      <text
        x={lB.x}
        y={lB.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[12px] font-mono font-bold fill-slate-900"
      >
        B({formatNum(activeCanon.vertices.B.x, 4)},{formatNum(activeCanon.vertices.B.y, 4)})
      </text>
      <text
        x={lC.x}
        y={lC.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[12px] font-mono font-bold fill-slate-900"
      >
        C({formatNum(activeCanon.vertices.C.x, 4)},{formatNum(activeCanon.vertices.C.y, 4)})
      </text>

      {/* Touch point labels */}
      <text
        x={lTa.x}
        y={lTa.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[11px] font-mono font-semibold fill-emerald-800"
      >
        Ta
      </text>
      <text
        x={lTb.x}
        y={lTb.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[11px] font-mono font-semibold fill-emerald-800"
      >
        Tb
      </text>
      <text
        x={lTc.x}
        y={lTc.y}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-[11px] font-mono font-semibold fill-emerald-800"
      >
        Tc
      </text>

      {/* Side lengths */}
      <text
        x={labelOffset(midBC, 15).x}
        y={labelOffset(midBC, 15).y}
        textAnchor="middle"
        className="text-[12px] font-mono fill-blue-800 font-semibold"
      >
        A={formatNum(activeCanon.A, 5)}
      </text>
      <text
        x={labelOffset(midAC, 15).x}
        y={labelOffset(midAC, 15).y}
        textAnchor="middle"
        className="text-[12px] font-mono fill-blue-800 font-semibold"
      >
        B={formatNum(activeCanon.B, 5)}
      </text>
      <text
        x={labelOffset(midAB, 15).x}
        y={labelOffset(midAB, 15).y}
        textAnchor="middle"
        className="text-[12px] font-mono fill-blue-800 font-semibold"
      >
        C={formatNum(activeCanon.C, 5)}
      </text>
    </svg>
  );
};

export function TpeWorkspace({
  lang = 'ru',
  setLang,
  onReturnToClassification,
}: TpeWorkspaceProps) {
  const t = UI_COPY[lang] ?? UI_COPY.ru;

  const [activeSection, setActiveSection] = useState<TpeSectionId>('build');
  const [inputMode, setInputMode] = useState<InputFormMode>('PARTIAL');
  const [partialForm, setPartialForm] = useState<PartialFormState>(INITIAL_PARTIAL_FORM);
  const [verticesForm, setVerticesForm] = useState<VerticesFormState>(INITIAL_VERTICES_FORM);

  const [solverResult, setSolverResult] = useState<SolveTriangleResult>(() =>
    solveTriangle(buildPartialInputFromForm(INITIAL_PARTIAL_FORM))
  );
  const [engineResult, setEngineResult] = useState<TpeEngineResult>(() =>
    createTrianglePassport(buildPartialInputFromForm(INITIAL_PARTIAL_FORM))
  );

  // Diagram controls
  const [useWorldFrame, setUseWorldFrame] = useState<boolean>(true);
  const [showPartitionRays, setShowPartitionRays] = useState<boolean>(true);

  // Passport inspector & comparison
  const [passportViewTab, setPassportViewTab] = useState<PassportViewTab>('TGP_1_0');
  const [copied, setCopied] = useState<boolean>(false);
  const [comparePassportJson, setComparePassportJson] = useState<string>('');
  const [compareError, setCompareError] = useState<string | null>(null);
  const [comparisonResult, setComparisonResult] = useState<PassportComparisonResult | null>(null);

  // Mode 2: Radius Search state
  const [searchR, setSearchR] = useState<string>('2');
  const [searchMinA, setSearchMinA] = useState<string>('');
  const [searchMaxA, setSearchMaxA] = useState<string>('');
  const [searchMinC, setSearchMinC] = useState<string>('');
  const [searchMaxC, setSearchMaxC] = useState<string>('');
  const [searchIntegerOnly, setSearchIntegerOnly] = useState<boolean>(false);
  const [searchPrimitiveOnly, setSearchPrimitiveOnly] = useState<boolean>(false);
  const [familyResult, setFamilyResult] = useState<FamilySearchResult>(() =>
    findTriangleFamily({ r: 2, integerOnly: false })
  );

  const executeTriangleInput = (input: TriangleInput) => {
    const solved = solveTriangle(input);
    setSolverResult(solved);
    const passportRes = createTrianglePassport(input);
    setEngineResult(passportRes);
    setComparisonResult(null);
    setCompareError(null);
  };

  const handleSolveFromForm = () => {
    if (inputMode === 'PARTIAL') {
      executeTriangleInput(buildPartialInputFromForm(partialForm));
    } else {
      executeTriangleInput({
        mode: 'VERTICES',
        A: [parseOptionalInput(verticesForm.ax) ?? 0, parseOptionalInput(verticesForm.ay) ?? 0],
        B: [parseOptionalInput(verticesForm.bx) ?? 0, parseOptionalInput(verticesForm.by) ?? 0],
        C: [parseOptionalInput(verticesForm.cx) ?? 0, parseOptionalInput(verticesForm.cy) ?? 0],
      });
    }
  };

  const applyPresetPartial = (patch: Partial<PartialFormState>) => {
    const next: PartialFormState = {
      A: '',
      B: '',
      C: '',
      alpha: '',
      beta: '',
      r: '',
      S: '',
      P: '',
      angleUnit: 'deg',
      ...patch,
    };
    setInputMode('PARTIAL');
    setPartialForm(next);
    executeTriangleInput(buildPartialInputFromForm(next));
  };

  const handleApplySuggestion = (field: string, suggestedValue: string | number) => {
    if (typeof suggestedValue === 'string' && (suggestedValue.startsWith('>') || suggestedValue.startsWith('<'))) {
      return;
    }
    const strVal = String(suggestedValue);
    if (field === 'gamma') return;
    if (field in partialForm) {
      const next = { ...partialForm, [field]: strVal };
      setPartialForm(next);
      executeTriangleInput(buildPartialInputFromForm(next));
    }
  };

  const handleSelectSolution = (sol: TriangleSolution) => {
    const nextPartial: PartialFormState = {
      A: sol.exactValues?.A ?? formatNum(sol.A, 12),
      B: sol.exactValues?.B ?? formatNum(sol.B, 12),
      C: sol.exactValues?.C ?? formatNum(sol.C, 12),
      alpha: '',
      beta: '',
      r: sol.exactValues?.r ?? formatNum(sol.r, 12),
      S: '',
      P: '',
      angleUnit: 'deg',
    };
    setInputMode('PARTIAL');
    setPartialForm(nextPartial);
    setSolverResult({
      status: 'UNIQUE',
      explanation: `Selected triangle (${nextPartial.A}, ${nextPartial.B}, ${nextPartial.C}) from inradius family r=${nextPartial.r}.`,
      solution: sol,
      originalInput: { A: sol.A, B: sol.B, r: sol.r },
    });
    const res = createTrianglePassport(sol);
    setEngineResult(res);
    setActiveSection('geometry');
  };

  const handleRunRadiusSearch = () => {
    const rParsed = parseOptionalInput(searchR);
    const res = findTriangleFamily({
      r: rParsed ?? 0,
      minA: searchMinA.trim() !== '' ? Number(searchMinA) : undefined,
      maxA: searchMaxA.trim() !== '' ? Number(searchMaxA) : undefined,
      minC: searchMinC.trim() !== '' ? Number(searchMinC) : undefined,
      maxC: searchMaxC.trim() !== '' ? Number(searchMaxC) : undefined,
      integerOnly: searchIntegerOnly,
      primitiveOnly: searchPrimitiveOnly,
      sampleCount: 8,
    });
    setFamilyResult(res);
  };

  const activeJsonString = useMemo(() => {
    if (!engineResult.success) return '';
    if (passportViewTab === 'TPE_1_1' && engineResult.tpePassport) {
      return serializePassport(engineResult.tpePassport, { pretty: true });
    }
    if (engineResult.passport) {
      return serializePassport(engineResult.passport, { pretty: true });
    }
    return '';
  }, [engineResult, passportViewTab]);

  const handleCopyJson = () => {
    if (!activeJsonString) return;
    navigator.clipboard.writeText(activeJsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    if (!activeJsonString || !engineResult.passport) return;
    const blob = new Blob([activeJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${engineResult.passport.identification.tgpId}-${passportViewTab.toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleComparePassports = () => {
    const basePassport = engineResult.tpePassport ?? engineResult.passport;
    if (!basePassport) return;
    try {
      const parsed = JSON.parse(comparePassportJson);
      const comp = compareTrianglePassports(basePassport, parsed);
      setComparisonResult(comp);
      setCompareError(null);
    } catch (err) {
      setComparisonResult(null);
      setCompareError(err instanceof Error ? err.message : 'Invalid JSON format for comparison.');
    }
  };

  const canonical = engineResult.canonicalGeometry;
  const activeSol = solverResult.solution ?? engineResult.tpePassport?.reconstruction;

  const sectionOrder: TpeSectionId[] = [
    'build',
    'geometry',
    'passport',
    'classification',
    'search',
    'verification',
    'docs',
  ];

  return (
    <div className="flex flex-col h-dvh w-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Standalone TPE Header */}
      <header className="bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-4 px-6 py-3.5">
          {/* Brand & Subtitle */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-blue-600 text-white rounded-lg shadow-sm">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 flex items-center gap-2">
                <span>{t.brand}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  v1.1.0
                </span>
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">{t.subtitle}</p>
            </div>
          </div>

          {/* Actions & Language Switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            {setLang && (
              <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                {(['ru', 'uk', 'en'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-1 text-xs font-semibold rounded-md uppercase ${
                      lang === code ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={onReturnToClassification}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>{t.returnBtn}</span>
            </button>
          </div>
        </div>

        {/* 7-Section Horizontal Navigation Bar */}
        <div className="px-6 bg-slate-50 border-t border-slate-200 overflow-x-auto flex items-center gap-1 py-1.5">
          {sectionOrder.map((id) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {t.sections[id]}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {/* SECTION 01: BUILD / RECONSTRUCT */}
          {activeSection === 'build' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-5">
                <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Compass className="w-4 h-4 text-blue-600" />
                      <span>01. Построение и восстановление</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setPartialForm({
                          A: '',
                          B: '',
                          C: '',
                          alpha: '',
                          beta: '',
                          r: '',
                          S: '',
                          P: '',
                          angleUnit: partialForm.angleUnit,
                        })
                      }
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      {t.clearBtn}
                    </button>
                  </div>

                  {/* Reference Presets */}
                  <div className="mb-4">
                    <div className="text-xs font-medium text-slate-500 mb-2">{t.presetsLabel}</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyPresetPartial({ A: '3', B: '4', C: '5' })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-800 text-left"
                      >
                        3-4-5 (r=1)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPartial({ A: '5', B: '12', C: '13' })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-800 text-left"
                      >
                        5-12-13 (r=2)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPartial({ A: '3', alpha: '30', angleUnit: 'deg' })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-800 text-left"
                      >
                        A=3, α=30°
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPartial({ r: '2', A: '6' })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-800 text-left"
                      >
                        r=2, A=6
                      </button>
                    </div>
                  </div>

                  {/* Input Mode Toggle */}
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mb-4">
                    <button
                      type="button"
                      onClick={() => setInputMode('PARTIAL')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                        inputMode === 'PARTIAL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {t.tabPartial}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode('VERTICES')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                        inputMode === 'VERTICES' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {t.tabVertices}
                    </button>
                  </div>

                  {inputMode === 'PARTIAL' ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Leg A</label>
                          <input
                            type="text"
                            value={partialForm.A}
                            onChange={(e) => setPartialForm({ ...partialForm, A: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Leg B</label>
                          <input
                            type="text"
                            value={partialForm.B}
                            onChange={(e) => setPartialForm({ ...partialForm, B: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Hyp C</label>
                          <input
                            type="text"
                            value={partialForm.C}
                            onChange={(e) => setPartialForm({ ...partialForm, C: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Angle α</label>
                          <input
                            type="text"
                            value={partialForm.alpha}
                            onChange={(e) => setPartialForm({ ...partialForm, alpha: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Angle β</label>
                          <input
                            type="text"
                            value={partialForm.beta}
                            onChange={(e) => setPartialForm({ ...partialForm, beta: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Angle Unit</label>
                          <select
                            value={partialForm.angleUnit}
                            onChange={(e) =>
                              setPartialForm({ ...partialForm, angleUnit: e.target.value as AngleUnit })
                            }
                            className="w-full px-2 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          >
                            <option value="deg">deg (°)</option>
                            <option value="rad">rad</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Inradius r</label>
                          <input
                            type="text"
                            value={partialForm.r}
                            onChange={(e) => setPartialForm({ ...partialForm, r: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Area S</label>
                          <input
                            type="text"
                            value={partialForm.S}
                            onChange={(e) => setPartialForm({ ...partialForm, S: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Perimeter P</label>
                          <input
                            type="text"
                            value={partialForm.P}
                            onChange={(e) => setPartialForm({ ...partialForm, P: e.target.value })}
                            placeholder="auto"
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {(
                        [
                          ['Vertex A', 'ax', 'ay'],
                          ['Vertex B', 'bx', 'by'],
                          ['Vertex C', 'cx', 'cy'],
                        ] as const
                      ).map(([label, kx, ky]) => (
                        <div key={label} className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">{label} (x)</label>
                            <input
                              type="text"
                              value={verticesForm[kx]}
                              onChange={(e) => setVerticesForm({ ...verticesForm, [kx]: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">{label} (y)</label>
                            <input
                              type="text"
                              value={verticesForm[ky]}
                              onChange={(e) => setVerticesForm({ ...verticesForm, [ky]: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleSolveFromForm}
                    className="mt-4 w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{t.solveBtn}</span>
                  </button>
                </section>

                {/* Solver status & contradictions */}
                {solverResult.status !== 'UNIQUE' && (
                  <section
                    className={`rounded-xl border p-4 ${
                      solverResult.status === 'MULTIPLE'
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="font-mono font-bold text-xs text-slate-900 mb-1">
                      STATUS: {solverResult.status}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{solverResult.explanation}</p>
                    {solverResult.contradictions && solverResult.contradictions.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {solverResult.contradictions.map((c, idx) => (
                          <div key={idx} className="bg-white border border-rose-200 rounded-lg p-3 text-xs">
                            <div className="font-mono font-semibold text-rose-800 mb-1">
                              {c.violatedCondition}
                            </div>
                            <div className="text-slate-700 mb-2">{c.message}</div>
                            {c.suggestedCorrections.map((sug, sIdx) => (
                              <div key={sIdx} className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                                <span className="font-mono text-slate-700">
                                  {sug.field}: {String(sug.originalValue)} → <strong>{String(sug.suggestedValue)}</strong>
                                </span>
                                {typeof sug.suggestedValue === 'number' && (
                                  <button
                                    type="button"
                                    onClick={() => handleApplySuggestion(sug.field, sug.suggestedValue)}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium"
                                  >
                                    {t.applyFix}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* Right column quick canvas */}
              <div className="lg:col-span-7 space-y-5">
                <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900">02. Геометрическая модель</h3>
                    {engineResult.passport && (
                      <span className="text-xs font-mono text-slate-500">
                        {engineResult.passport.identification.tgpId}
                      </span>
                    )}
                  </div>
                  {canonical && activeSol ? (
                    <GeometryDiagram
                      canonical={canonical}
                      useWorldFrame={useWorldFrame}
                      showPartitionRays={showPartitionRays}
                    />
                  ) : (
                    <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                      {t.noDiagram}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* SECTION 02: GEOMETRY */}
          {activeSection === 'geometry' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">02. Каноническая геометрия и визуализация</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      CANONICAL_OPPOSITE_SIDE_V1 · Инцентр I, окружность Ki и точки касания Ta, Tb, Tc
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPartitionRays}
                        onChange={(e) => setShowPartitionRays(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>{t.showPartitions}</span>
                    </label>
                    {canonical?.frameType === 'WORLD_TRANSFORMED' && (
                      <button
                        type="button"
                        onClick={() => setUseWorldFrame((prev) => !prev)}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800"
                      >
                        {useWorldFrame ? t.frameWorld : t.frameCanonical}
                      </button>
                    )}
                  </div>
                </div>

                {canonical && activeSol ? (
                  <GeometryDiagram
                    canonical={canonical}
                    useWorldFrame={useWorldFrame}
                    showPartitionRays={showPartitionRays}
                  />
                ) : (
                  <div className="h-80 flex items-center justify-center text-xs text-slate-500">
                    {t.noDiagram}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* SECTION 03: PASSPORT */}
          {activeSection === 'passport' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileCode className="w-5 h-5 text-blue-600" />
                      <span>03. Паспорт треугольника (TGP 1.0 / TPE 1.1)</span>
                    </h2>
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-mono">
                      <button
                        type="button"
                        onClick={() => setPassportViewTab('TGP_1_0')}
                        className={`px-3 py-1 rounded-md ${
                          passportViewTab === 'TGP_1_0' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                        }`}
                      >
                        TGP 1.0
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassportViewTab('TPE_1_1')}
                        className={`px-3 py-1 rounded-md ${
                          passportViewTab === 'TPE_1_1' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                        }`}
                      >
                        TPE 1.1
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800 flex items-center gap-1.5"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? t.copiedBtn : t.copyBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800 flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.downloadBtn}</span>
                    </button>
                  </div>
                </div>

                <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs font-mono overflow-x-auto max-h-[480px]">
                  {activeJsonString}
                </pre>

                {/* Compare Passports */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <GitCompare className="w-4 h-4 text-slate-500" />
                      <span>{t.compareTitle}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleComparePassports}
                      className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg"
                    >
                      {t.compareBtn}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={comparePassportJson}
                    onChange={(e) => setComparePassportJson(e.target.value)}
                    placeholder="Paste another TGP 1.0 or TPE 1.1 JSON passport here..."
                    className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                  {compareError && <div className="text-xs text-rose-700 font-medium">{compareError}</div>}
                  {comparisonResult && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                      <div className="font-mono font-bold text-slate-900">
                        {comparisonResult.match ? 'MATCH (Identical)' : 'DIFFERENT'} ({comparisonResult.tgpIdA} vs{' '}
                        {comparisonResult.tgpIdB})
                      </div>
                      {comparisonResult.differences.map((d, i) => (
                        <div key={i} className="text-slate-600 font-mono">
                          • {d}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* SECTION 04: CLASSIFICATION */}
          {activeSection === 'classification' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  <span>04. Дискретная классификация M1–M5</span>
                </h2>

                {engineResult.classificationResult ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-500">Status:</span>
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                          engineResult.classificationResult.status === 'APPLICABLE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {engineResult.classificationResult.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed">
                      {engineResult.classificationResult.reason}
                    </p>

                    {engineResult.classificationResult.status === 'APPLICABLE' &&
                      engineResult.classificationResult.classification && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <div className="text-slate-500 mb-1">Class ID</div>
                            <div className="font-mono font-bold text-slate-900 text-sm">
                              {engineResult.classificationResult.classification.classId}
                            </div>
                          </div>
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <div className="text-slate-500 mb-1">Triple ID</div>
                            <div className="font-mono font-bold text-slate-900 text-sm">
                              {engineResult.classificationResult.classification.tripleId}
                            </div>
                          </div>
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <div className="text-slate-500 mb-1">Euclid (m, n, u, v)</div>
                            <div className="font-mono text-blue-700 font-semibold text-sm">
                              ({engineResult.classificationResult.classification.euclid.m},{' '}
                              {engineResult.classificationResult.classification.euclid.n},{' '}
                              {engineResult.classificationResult.classification.euclid.u},{' '}
                              {engineResult.classificationResult.classification.euclid.v})
                            </div>
                          </div>
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <div className="text-slate-500 mb-1">Primitive Status</div>
                            <div className="font-mono font-semibold text-emerald-700 text-sm">
                              {engineResult.classificationResult.classification.isPrimitive
                                ? 'Primitive (k=1)'
                                : `Scaled (k=${engineResult.classificationResult.classification.k})`}
                            </div>
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">No active triangle classification available.</div>
                )}
              </section>
            </div>
          )}

          {/* SECTION 05: RADIUS SEARCH */}
          {activeSection === 'search' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">05. Поиск по радиусу (Incircle-First Family Search)</h2>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      {familyResult.formula} · {familyResult.domainCondition}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Inradius r</label>
                    <input
                      type="text"
                      value={searchR}
                      onChange={(e) => setSearchR(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">min A</label>
                    <input
                      type="text"
                      value={searchMinA}
                      onChange={(e) => setSearchMinA(e.target.value)}
                      placeholder="> 2r"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">max A</label>
                    <input
                      type="text"
                      value={searchMaxA}
                      onChange={(e) => setSearchMaxA(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">min C</label>
                    <input
                      type="text"
                      value={searchMinC}
                      onChange={(e) => setSearchMinC(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">max C</label>
                    <input
                      type="text"
                      value={searchMaxC}
                      onChange={(e) => setSearchMaxC(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRunRadiusSearch}
                    className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                  >
                    {t.searchBtn}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={searchIntegerOnly}
                      onChange={(e) => setSearchIntegerOnly(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>{t.integerOnly}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={searchPrimitiveOnly}
                      onChange={(e) => setSearchPrimitiveOnly(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>{t.primitiveOnly}</span>
                  </label>
                  <span className="text-slate-500 ml-auto font-mono">{familyResult.explanation}</span>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="px-6 py-3 border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                  {t.selectRowHint}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
                      <tr>
                        <th className="px-5 py-3">A</th>
                        <th className="px-5 py-3">B</th>
                        <th className="px-5 py-3">C</th>
                        <th className="px-5 py-3">r</th>
                        <th className="px-5 py-3">α (deg)</th>
                        <th className="px-5 py-3">S</th>
                        <th className="px-5 py-3">P</th>
                        <th className="px-5 py-3">Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {familyResult.solutions.map((sol, idx) => (
                        <tr
                          key={idx}
                          onClick={() => handleSelectSolution(sol)}
                          className="hover:bg-blue-50/60 cursor-pointer transition-colors"
                        >
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            {sol.exactValues?.A ?? formatNum(sol.A, 6)}
                          </td>
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            {sol.exactValues?.B ?? formatNum(sol.B, 6)}
                          </td>
                          <td className="px-5 py-3 text-slate-800">
                            {sol.exactValues?.C ?? formatNum(sol.C, 6)}
                          </td>
                          <td className="px-5 py-3 text-emerald-700 font-semibold">
                            {sol.exactValues?.r ?? formatNum(sol.r, 6)}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{formatNum(sol.alphaDeg, 4)}°</td>
                          <td className="px-5 py-3 text-slate-700">
                            {sol.exactValues?.S ?? formatNum(sol.S, 6)}
                          </td>
                          <td className="px-5 py-3 text-slate-700">
                            {sol.exactValues?.P ?? formatNum(sol.P, 6)}
                          </td>
                          <td className="px-5 py-3 text-blue-700 font-semibold">{sol.mode}</td>
                        </tr>
                      ))}
                      {familyResult.solutions.length === 0 && (
                        <tr>
                          <td colSpan={8} className="px-5 py-12 text-center text-slate-500 font-sans">
                            No matching triangles found for the current radius and filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* SECTION 06: VERIFICATION */}
          {activeSection === 'verification' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>06. Верификация и инварианты (TPE-VAL-01..10)</span>
                  </h2>
                  {engineResult.validationReport && (
                    <span
                      className={`text-xs font-mono font-bold px-3 py-1 rounded-lg border ${
                        engineResult.validationReport.isValid
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {engineResult.validationReport.isValid ? 'ALL INVARIANTS PASSED' : 'VALIDATION FAILED'} ({engineResult.validationReport.checksPassed}/
                      {engineResult.validationReport.totalChecks})
                    </span>
                  )}
                </div>

                {engineResult.validationReport?.checks ? (
                  <div className="space-y-2 text-xs">
                    {engineResult.validationReport.checks.map((chk) => (
                      <div
                        key={chk.id}
                        className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        <div>
                          <span className="font-mono font-bold text-slate-500 mr-2">{chk.id}</span>
                          <span className="font-semibold text-slate-900">{chk.name}</span>
                          <div className="text-slate-600 mt-0.5">{chk.detail}</div>
                        </div>
                        <span
                          className={`font-mono font-bold px-2.5 py-1 rounded ${
                            chk.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {chk.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">No validation report available.</div>
                )}
              </section>
            </div>
          )}

          {/* SECTION 07: DOCUMENTATION */}
          {activeSection === 'docs' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  <span>07. Документация и спецификации TPE v1.1.0</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">ARCHITECTURE.md</div>
                    <p className="text-slate-600">Overall architecture, modules, and layer separation.</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">SOLVER_SPECIFICATION.md</div>
                    <p className="text-slate-600">Partial parameter reconstruction & status handling.</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">CANONICAL_GEOMETRY.md</div>
                    <p className="text-slate-600">CANONICAL_OPPOSITE_SIDE_V1 and world-frame transforms.</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">PASSPORT_SPECIFICATION.md</div>
                    <p className="text-slate-600">TGP 1.0 & TPE 1.1 JSON passport format and SHA-256 digests.</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">API_REFERENCE.md</div>
                    <p className="text-slate-600">Public TypeScript functions, types, and serialization.</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900">TESTING.md</div>
                    <p className="text-slate-600">26 golden, negative, and property-based test suites.</p>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
