/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  FileCode,
  GitCompare,
  Layers,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import type { LanguageCode } from '../../i18n/translations.ts';
import { TpeCanonicalBoard } from '../geometry/TpeCanonicalBoard.tsx';
import { formatMathDisplayValue } from '../../geometry/adaptiveGrid.ts';
import {
  buildCanonicalGeometry,
  createTrianglePassport,
  compareTrianglePassports,
  findTriangleFamily,
  serializePassport,
  solveTriangle,
  tryParseExactRationalString,
  type AngleUnit,
  type CanonicalGeometryModel,
  type FamilySearchResult,
  type LengthUnit,
  type PartialTriangleInput,
  type PassportComparisonResult,
  type SolveTriangleResult,
  type TpeEngineResult,
  type TriangleInput,
  type TriangleSolution,
} from '../../tpe/index.ts';

interface TpeWorkspaceProps {
  lang?: LanguageCode;
  setLang?: (lang: LanguageCode) => void;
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
type ParameterSource = 'given' | 'computed' | 'dragged' | 'conflict' | 'empty';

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
  lengthUnit: LengthUnit;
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
  C: '',
  alpha: '',
  beta: '',
  r: '',
  S: '',
  P: '',
  angleUnit: 'deg',
  lengthUnit: 'unit',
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
    versionLabel: 'TPE v1.1.0 · CANONICAL_OPPOSITE_SIDE_V1',
    exportHeaderBtn: 'Экспорт JSON',
    sections: {
      build: '01. Построение',
      geometry: '02. Геометрия',
      passport: '03. Паспорт',
      classification: '04. Классификация',
      search: '05. Поиск по радиусу',
      verification: '06. Верификация',
      docs: '07. Документация',
    },
    presetsLabel: 'Сценарии',
    tabPartial: 'Таблица параметров',
    tabVertices: 'Координаты 2D',
    solveBtn: 'Пересчитать',
    clearBtn: 'Очистить',
    colParam: 'Параметр',
    colValue: 'Значение',
    colSource: 'Источник',
    srcGiven: 'Введён',
    srcComputed: 'Вычислен',
    srcDragged: 'Графика',
    srcConflict: 'Конфликт',
    srcEmpty: '—',
    slidersTitle: 'Быстрая настройка катетов / радиуса',
    familyExplorerTitle: 'Семейство решений (параметр A > 2r)',
    familyVariantSelect: 'Допустимые варианты решения',
    passportSummaryTitle: 'Паспорт треугольника (TGP 1.0 / TPE 1.1)',
    openPassportBtn: 'Открыть JSON паспорта',
    passportTitle: 'Инспектор паспорта TGP 1.0 / TPE 1.1',
    compareTitle: 'Сравнение паспортов',
    compareBtn: 'Сравнить с текущим',
    copyBtn: 'Копировать JSON',
    copiedBtn: 'Скопировано',
    downloadBtn: 'Скачать .json',
    applyFix: 'Применить исправление',
    searchTitle: 'Поиск семейства от вписанной окружности (Incircle-First)',
    searchBtn: 'Найти треугольники',
    integerOnly: 'Только целые (M1–M5)',
    primitiveOnly: 'Только примитивные',
    selectRowHint: 'Нажмите на строку, чтобы загрузить треугольник в конструктор',
    validationTitle: 'Протокол инвариантов (TPE-VAL-01..10)',
    classificationTitle: 'Дискретная классификация M1–M5',
    noPassport: 'Паспорт не сформирован: устраните противоречия или дополните входные данные.',
    autoPlaceholder: 'вычислить',
  },
  en: {
    brand: 'Triangle Passport Engine',
    versionLabel: 'TPE v1.1.0 · CANONICAL_OPPOSITE_SIDE_V1',
    exportHeaderBtn: 'Export JSON',
    sections: {
      build: '01. Constructor',
      geometry: '02. Canonical Geometry',
      passport: '03. Passport',
      classification: '04. M1–M5 Classification',
      search: '05. Radius Search',
      verification: '06. Verification',
      docs: '07. Documentation',
    },
    presetsLabel: 'Scenarios',
    tabPartial: 'Parameter Table',
    tabVertices: '2D Coordinates',
    solveBtn: 'Reconstruct',
    clearBtn: 'Clear',
    colParam: 'Parameter',
    colValue: 'Value',
    colSource: 'Source',
    srcGiven: 'Given',
    srcComputed: 'Computed',
    srcDragged: 'Dragged',
    srcConflict: 'Conflict',
    srcEmpty: '—',
    slidersTitle: 'Quick Leg / Inradius Sliders',
    familyExplorerTitle: 'Solution Family Explorer (A > 2r)',
    familyVariantSelect: 'Valid Solution Branches',
    passportSummaryTitle: 'Triangle Passport (TGP 1.0 / TPE 1.1)',
    openPassportBtn: 'Open Full Passport JSON',
    passportTitle: 'Passport Inspector TGP 1.0 / TPE 1.1',
    compareTitle: 'Compare Passports',
    compareBtn: 'Compare Against Current',
    copyBtn: 'Copy JSON',
    copiedBtn: 'Copied',
    downloadBtn: 'Download .json',
    applyFix: 'Apply Correction',
    searchTitle: 'Incircle-First Family Reconstruction',
    searchBtn: 'Search Family',
    integerOnly: 'Integer Triples Only (M1–M5)',
    primitiveOnly: 'Primitive Triples Only',
    selectRowHint: 'Click any row to load the triangle into the constructor',
    validationTitle: 'Invariant Verification Log (TPE-VAL-01..10)',
    classificationTitle: 'M1–M5 Discrete Classification',
    noPassport: 'Passport unavailable: resolve input conflicts or supply sufficient parameters.',
    autoPlaceholder: 'auto',
  },
  uk: {
    brand: 'Triangle Passport Engine',
    versionLabel: 'TPE v1.1.0 · CANONICAL_OPPOSITE_SIDE_V1',
    exportHeaderBtn: 'Експорт JSON',
    sections: {
      build: '01. Конструктор',
      geometry: '02. Геометрія',
      passport: '03. Паспорт',
      classification: '04. Класифікація',
      search: '05. Пошук за радіусом',
      verification: '06. Верифікація',
      docs: '07. Документація',
    },
    presetsLabel: 'Сценарії',
    tabPartial: 'Таблиця параметрів',
    tabVertices: 'Координати 2D',
    solveBtn: 'Перерахувати',
    clearBtn: 'Очистити',
    colParam: 'Параметр',
    colValue: 'Значення',
    colSource: 'Джерело',
    srcGiven: 'Введено',
    srcComputed: 'Обчислено',
    srcDragged: 'Графіка',
    srcConflict: 'Конфлікт',
    srcEmpty: '—',
    slidersTitle: 'Швидке налаштування катетів / радіуса',
    familyExplorerTitle: 'Сімейство рішень (параметр A > 2r)',
    familyVariantSelect: 'Допустимі варіанти рішення',
    passportSummaryTitle: 'Паспорт трикутника (TGP 1.0 / TPE 1.1)',
    openPassportBtn: 'Відкрити JSON паспорта',
    passportTitle: 'Інспектор паспорта TGP 1.0 / TPE 1.1',
    compareTitle: 'Порівняння паспортів',
    compareBtn: 'Порівняти з поточним',
    copyBtn: 'Копіювати JSON',
    copiedBtn: 'Скопійовано',
    downloadBtn: 'Завантажити .json',
    applyFix: 'Застосувати виправлення',
    searchTitle: 'Пошук сімейства від вписаного кола (Incircle-First)',
    searchBtn: 'Знайти трикутники',
    integerOnly: 'Лише цілі (M1–M5)',
    primitiveOnly: 'Лише примітивні',
    selectRowHint: 'Натисніть на рядок, щоб завантажити трикутник у конструктор',
    validationTitle: 'Протокол інваріантів (TPE-VAL-01..10)',
    classificationTitle: 'Дискретна класифікація M1–M5',
    noPassport: 'Паспорт не сформовано: усуньте суперечності або додайте вхідні дані.',
    autoPlaceholder: 'авто',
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

function computeAdaptiveSliderRange(value: number): { min: number; max: number; step: number } {
  const safeVal = Number.isFinite(value) && value > 0 ? value : 4;
  const exp = Math.floor(Math.log10(safeVal));
  const step = Number(Math.pow(10, exp - 1).toPrecision(2));
  const min = Number((step * 2).toPrecision(4));
  const max = Number(Math.max(safeVal * 2.5, step * 50).toPrecision(4));
  return { min, max, step };
}

function formatUnitDisplay(unit: LengthUnit, lang: LanguageCode): string {
  if (unit === 'unit') {
    return lang === 'en' ? 'units' : lang === 'uk' ? 'од.' : 'ед.';
  }
  if (lang !== 'en') {
    if (unit === 'mm') return 'мм';
    if (unit === 'cm') return 'см';
    if (unit === 'm') return 'м';
  }
  return unit;
}

function buildPartialInputFromForm(form: PartialFormState, origin?: string): PartialTriangleInput {
  const input: PartialTriangleInput = {
    mode: 'PARTIAL',
    angleUnit: form.angleUnit,
    lengthUnit: form.lengthUnit,
    origin,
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

export function TpeWorkspace({ lang = 'ru', setLang }: TpeWorkspaceProps) {
  const t = UI_COPY[lang] ?? UI_COPY.ru;

  const [activeSection, setActiveSection] = useState<TpeSectionId>('build');
  const [inputMode, setInputMode] = useState<InputFormMode>('PARTIAL');
  const [partialForm, setPartialForm] = useState<PartialFormState>(INITIAL_PARTIAL_FORM);
  const [verticesForm, setVerticesForm] = useState<VerticesFormState>(INITIAL_VERTICES_FORM);
  const [draggedFields, setDraggedFields] = useState<Set<string>>(() => new Set());

  const [solverResult, setSolverResult] = useState<SolveTriangleResult>(() =>
    solveTriangle(buildPartialInputFromForm(INITIAL_PARTIAL_FORM))
  );
  const [engineResult, setEngineResult] = useState<TpeEngineResult>(() =>
    createTrianglePassport(buildPartialInputFromForm(INITIAL_PARTIAL_FORM))
  );

  // For MULTIPLE solutions (e.g., r=2 alone or r=1, C=5) allow interactive exploration
  const [selectedFamilyIndex, setSelectedFamilyIndex] = useState<number>(0);
  const [familyCustomA, setFamilyCustomA] = useState<number | null>(null);

  // Diagram controls
  const [useWorldFrame, setUseWorldFrame] = useState<boolean>(true);

  // Passport inspector & comparison
  const [passportViewTab, setPassportViewTab] = useState<PassportViewTab>('TGP_1_0');
  const [copied, setCopied] = useState<boolean>(false);
  const [comparePassportJson, setComparePassportJson] = useState<string>('');
  const [compareError, setCompareError] = useState<string | null>(null);
  const [comparisonResult, setComparisonResult] = useState<PassportComparisonResult | null>(null);

  // Radius Search state (Section 05)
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

  const runSolveAndPassport = (input: TriangleInput, nextDragged: Set<string>) => {
    setDraggedFields(nextDragged);
    setSelectedFamilyIndex(0);
    setFamilyCustomA(null);
    const solved = solveTriangle(input);
    setSolverResult(solved);
    if (solved.status === 'UNIQUE') {
      setEngineResult(createTrianglePassport(input));
    } else if (solved.status === 'MULTIPLE' && solved.solutions && solved.solutions.length > 0) {
      // Build passport for the currently selected branch of the family
      setEngineResult(createTrianglePassport(solved.solutions[0]));
    } else {
      setEngineResult({
        success: false,
        solverResult: solved,
        error: solved.explanation,
      });
    }
    setComparisonResult(null);
    setCompareError(null);
  };

  const handlePartialFieldChange = (
    field: keyof Omit<PartialFormState, 'angleUnit' | 'lengthUnit'>,
    value: string,
    isGraphic = false
  ) => {
    const nextForm: PartialFormState = { ...partialForm, [field]: value };
    setPartialForm(nextForm);
    setInputMode('PARTIAL');
    const nextDragged = new Set(draggedFields);
    if (isGraphic) {
      nextDragged.add(field);
    } else {
      nextDragged.delete(field);
    }
    runSolveAndPassport(
      buildPartialInputFromForm(nextForm, isGraphic ? 'GRAPHIC_CONTROL' : 'PARAMETER_TABLE'),
      nextDragged
    );
  };

  const handleAngleUnitChange = (angleUnit: AngleUnit) => {
    const nextForm: PartialFormState = { ...partialForm, angleUnit };
    setPartialForm(nextForm);
    runSolveAndPassport(buildPartialInputFromForm(nextForm, 'PARAMETER_TABLE'), draggedFields);
  };

  // Switch length unit label without auto-converting physical numeric values
  const handleLengthUnitChange = (lengthUnit: LengthUnit) => {
    const nextForm: PartialFormState = { ...partialForm, lengthUnit };
    setPartialForm(nextForm);
    if (inputMode === 'PARTIAL') {
      runSolveAndPassport(buildPartialInputFromForm(nextForm, 'UNIT_SELECTION'), draggedFields);
    } else {
      runSolveAndPassport(
        {
          mode: 'VERTICES',
          A: [parseOptionalInput(verticesForm.ax) ?? 0, parseOptionalInput(verticesForm.ay) ?? 0],
          B: [parseOptionalInput(verticesForm.bx) ?? 0, parseOptionalInput(verticesForm.by) ?? 0],
          C: [parseOptionalInput(verticesForm.cx) ?? 0, parseOptionalInput(verticesForm.cy) ?? 0],
        },
        new Set()
      );
    }
  };

  const handleSolveFromForm = () => {
    if (inputMode === 'PARTIAL') {
      runSolveAndPassport(buildPartialInputFromForm(partialForm, 'PARAMETER_TABLE'), draggedFields);
    } else {
      runSolveAndPassport(
        {
          mode: 'VERTICES',
          A: [parseOptionalInput(verticesForm.ax) ?? 0, parseOptionalInput(verticesForm.ay) ?? 0],
          B: [parseOptionalInput(verticesForm.bx) ?? 0, parseOptionalInput(verticesForm.by) ?? 0],
          C: [parseOptionalInput(verticesForm.cx) ?? 0, parseOptionalInput(verticesForm.cy) ?? 0],
        },
        new Set()
      );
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
      lengthUnit: partialForm.lengthUnit,
      ...patch,
    };
    setInputMode('PARTIAL');
    setPartialForm(next);
    runSolveAndPassport(buildPartialInputFromForm(next, 'SCENARIO_PRESET'), new Set());
  };

  const handleClearFields = () => {
    const empty: PartialFormState = {
      A: '',
      B: '',
      C: '',
      alpha: '',
      beta: '',
      r: '',
      S: '',
      P: '',
      angleUnit: partialForm.angleUnit,
      lengthUnit: partialForm.lengthUnit,
    };
    setPartialForm(empty);
    setInputMode('PARTIAL');
    runSolveAndPassport(buildPartialInputFromForm(empty), new Set());
  };

  // Dragging vertex B=(A,0) along +Ox modifies leg A; dragging vertex A=(0,B) along +Oy modifies leg B
  const handleGraphicLegChange = (leg: 'A' | 'B', newVal: number) => {
    const currentSol = activeDisplaySolution;
    const otherLegKey = leg === 'A' ? 'B' : 'A';
    const currentOther =
      parseOptionalInput(partialForm[otherLegKey]) ??
      (currentSol ? formatNum(currentSol[otherLegKey], 6) : '4');

    const nextForm: PartialFormState = {
      A: leg === 'A' ? String(newVal) : String(currentOther),
      B: leg === 'B' ? String(newVal) : String(currentOther),
      C: '',
      alpha: '',
      beta: '',
      r: '',
      S: '',
      P: '',
      angleUnit: partialForm.angleUnit,
      lengthUnit: partialForm.lengthUnit,
    };
    setInputMode('PARTIAL');
    setPartialForm(nextForm);
    const nextDragged = new Set<string>([leg]);
    runSolveAndPassport(buildPartialInputFromForm(nextForm, 'GRAPHIC_DRAG'), nextDragged);
  };

  // Family exploration for MULTIPLE (r-only continuous scrub or branch selection)
  const handleScrubFamilyA = (rVal: number, aVal: number) => {
    setFamilyCustomA(aVal);
    const solved = solveTriangle({
      mode: 'PARTIAL',
      r: rVal,
      A: aVal,
      lengthUnit: partialForm.lengthUnit,
      origin: 'FAMILY_EXPLORER',
    });
    if (solved.solution) {
      setEngineResult(
        createTrianglePassport({
          mode: 'PARTIAL',
          r: rVal,
          A: aVal,
          lengthUnit: partialForm.lengthUnit,
          origin: 'FAMILY_EXPLORER',
        })
      );
    }
  };

  const handleSelectFamilyBranch = (idx: number) => {
    setFamilyCustomA(null);
    setSelectedFamilyIndex(idx);
    const branch = solverResult.solutions?.[idx];
    if (branch) {
      setEngineResult(createTrianglePassport(branch));
    }
  };

  const handleApplySuggestion = (field: string, suggestedValue: string | number) => {
    if (
      typeof suggestedValue === 'string' &&
      (suggestedValue.startsWith('>') || suggestedValue.startsWith('<'))
    ) {
      return;
    }
    if (field === 'gamma') return;
    if (field in partialForm && field !== 'angleUnit' && field !== 'lengthUnit') {
      handlePartialFieldChange(
        field as keyof Omit<PartialFormState, 'angleUnit' | 'lengthUnit'>,
        String(suggestedValue),
        false
      );
    }
  };

  const handleSelectRadiusSearchRow = (sol: TriangleSolution) => {
    const nextPartial: PartialFormState = {
      A: sol.exactValues?.A ?? formatNum(sol.A, 12),
      B: sol.exactValues?.B ?? formatNum(sol.B, 12),
      C: '',
      alpha: '',
      beta: '',
      r: sol.exactValues?.r ?? formatNum(sol.r, 12),
      S: '',
      P: '',
      angleUnit: 'deg',
      lengthUnit: partialForm.lengthUnit,
    };
    setInputMode('PARTIAL');
    setPartialForm(nextPartial);
    setDraggedFields(new Set());
    setSolverResult({
      status: 'UNIQUE',
      explanation: `Loaded triangle (${nextPartial.A}, ${nextPartial.B}) with r=${nextPartial.r}.`,
      solution: sol,
      originalInput: { A: sol.A, B: sol.B, r: sol.r },
    });
    setEngineResult(
      createTrianglePassport({
        mode: 'PARTIAL',
        A: nextPartial.A,
        B: nextPartial.B,
        r: nextPartial.r,
        lengthUnit: partialForm.lengthUnit,
        origin: 'RADIUS_SEARCH',
      })
    );
    setActiveSection('build');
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

  const activeDisplaySolution: TriangleSolution | undefined = useMemo(() => {
    if (solverResult.status === 'UNIQUE') return solverResult.solution;
    if (solverResult.status === 'MULTIPLE') {
      if (familyCustomA !== null && solverResult.familyDescription) {
        return engineResult.tpePassport?.reconstruction;
      }
      return solverResult.solutions?.[selectedFamilyIndex] ?? solverResult.solution;
    }
    return undefined;
  }, [solverResult, familyCustomA, selectedFamilyIndex, engineResult]);

  const activeCanonical: CanonicalGeometryModel | undefined = useMemo(() => {
    if (!activeDisplaySolution) return undefined;
    if (
      engineResult.canonicalGeometry &&
      engineResult.canonicalGeometry.A === activeDisplaySolution.A &&
      engineResult.canonicalGeometry.B === activeDisplaySolution.B
    ) {
      return engineResult.canonicalGeometry;
    }
    return buildCanonicalGeometry(activeDisplaySolution);
  }, [activeDisplaySolution, engineResult.canonicalGeometry]);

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

  const conflictFields = useMemo(() => {
    const set = new Set<string>();
    for (const c of solverResult.contradictions ?? []) {
      for (const s of c.suggestedCorrections) {
        set.add(s.field);
      }
      if (c.violatedCondition.includes('HYPOTENUSE')) set.add('C');
      if (c.violatedCondition.includes('INRADIUS')) set.add('r');
      if (c.violatedCondition.includes('AREA')) set.add('S');
      if (c.violatedCondition.includes('PERIMETER')) set.add('P');
    }
    return set;
  }, [solverResult.contradictions]);

  const getParamSource = (field: keyof Omit<PartialFormState, 'angleUnit' | 'lengthUnit'>): ParameterSource => {
    const rawEntered = partialForm[field].trim() !== '';
    if (conflictFields.has(field) && rawEntered) return 'conflict';
    if (draggedFields.has(field)) return 'dragged';
    if (rawEntered) return 'given';
    if (activeDisplaySolution) return 'computed';
    return 'empty';
  };

  const getComputedPlaceholder = (field: keyof Omit<PartialFormState, 'angleUnit' | 'lengthUnit'>): string => {
    if (!activeDisplaySolution) return t.autoPlaceholder;
    if (field === 'A') return activeDisplaySolution.exactValues?.A ?? formatMathDisplayValue(activeDisplaySolution.A);
    if (field === 'B') return activeDisplaySolution.exactValues?.B ?? formatMathDisplayValue(activeDisplaySolution.B);
    if (field === 'C') return activeDisplaySolution.exactValues?.C ?? formatMathDisplayValue(activeDisplaySolution.C);
    if (field === 'r') return activeDisplaySolution.exactValues?.r ?? formatMathDisplayValue(activeDisplaySolution.r);
    if (field === 'S') return activeDisplaySolution.exactValues?.S ?? formatMathDisplayValue(activeDisplaySolution.S);
    if (field === 'P') return activeDisplaySolution.exactValues?.P ?? formatMathDisplayValue(activeDisplaySolution.P);
    if (field === 'alpha') {
      return partialForm.angleUnit === 'deg'
        ? formatNum(activeDisplaySolution.alphaDeg, 5)
        : formatNum(activeDisplaySolution.alphaRad, 5);
    }
    if (field === 'beta') {
      return partialForm.angleUnit === 'deg'
        ? formatNum(activeDisplaySolution.betaDeg, 5)
        : formatNum(activeDisplaySolution.betaRad, 5);
    }
    return t.autoPlaceholder;
  };

  const sectionOrder: TpeSectionId[] = [
    'build',
    'geometry',
    'passport',
    'classification',
    'search',
    'verification',
    'docs',
  ];

  const unitBadge = partialForm.lengthUnit !== 'unit' ? ` (${formatUnitDisplay(partialForm.lengthUnit, lang)})` : '';
  const areaUnitBadge =
    partialForm.lengthUnit !== 'unit' ? ` (${formatUnitDisplay(partialForm.lengthUnit, lang)}²)` : '';

  const parameterRows: Array<{
    key: keyof Omit<PartialFormState, 'angleUnit' | 'lengthUnit'>;
    label: string;
    symbol: string;
  }> = [
    { key: 'A', label: `${lang === 'en' ? 'Leg A' : 'Катет A'}${unitBadge}`, symbol: 'A' },
    { key: 'B', label: `${lang === 'en' ? 'Leg B' : 'Катет B'}${unitBadge}`, symbol: 'B' },
    {
      key: 'C',
      label: `${lang === 'en' ? 'Hypotenuse C' : lang === 'uk' ? 'Гіпотенуза C' : 'Гипотенуза C'}${unitBadge}`,
      symbol: 'C',
    },
    {
      key: 'alpha',
      label: `${lang === 'en' ? 'Angle α' : lang === 'uk' ? 'Кут α' : 'Угол α'} (${partialForm.angleUnit})`,
      symbol: 'α',
    },
    {
      key: 'beta',
      label: `${lang === 'en' ? 'Angle β' : lang === 'uk' ? 'Кут β' : 'Угол β'} (${partialForm.angleUnit})`,
      symbol: 'β',
    },
    {
      key: 'r',
      label: `${lang === 'en' ? 'Inradius r' : lang === 'uk' ? 'Радіус r' : 'Радиус r'}${unitBadge}`,
      symbol: 'r',
    },
    {
      key: 'S',
      label: `${lang === 'en' ? 'Area S' : lang === 'uk' ? 'Площа S' : 'Площадь S'}${areaUnitBadge}`,
      symbol: 'S',
    },
    { key: 'P', label: `${lang === 'en' ? 'Perimeter P' : 'Периметр P'}${unitBadge}`, symbol: 'P' },
  ];

  const sourceStyle = (src: ParameterSource) => {
    switch (src) {
      case 'given':
        return { label: t.srcGiven, cls: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'dragged':
        return { label: t.srcDragged, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'computed':
        return { label: t.srcComputed, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'conflict':
        return { label: t.srcConflict, cls: 'bg-rose-50 text-rose-800 border-rose-200' };
      default:
        return { label: t.srcEmpty, cls: 'bg-slate-50 text-slate-400 border-slate-200' };
    }
  };

  return (
    <div className="flex flex-col h-dvh w-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Standalone 3-Zone Header */}
      <header className="bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-8 px-6 py-3">
          {/* Zone 1: Brand wordmark */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <Shield className="w-5 h-5 text-blue-600 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900">{t.brand}</span>
            <span className="hidden md:inline text-xs font-mono text-slate-400">· {t.versionLabel}</span>
          </div>

          {/* Zone 2: Clean inline section navigation (desktop) */}
          <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-slate-600 overflow-x-auto">
            {sectionOrder.map((id) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveSection(id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    isActive
                      ? 'text-blue-700 border-blue-600 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {t.sections[id]}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action + language switch */}
          <div className="flex items-center gap-3 shrink-0">
            {setLang && (
              <div className="flex items-center bg-slate-100 border border-slate-200 rounded-md p-0.5">
                {(['ru', 'uk', 'en'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-1 text-xs font-semibold rounded-sm uppercase whitespace-nowrap ${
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
              onClick={handleDownloadJson}
              disabled={!engineResult.success}
              className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-md transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{t.exportHeaderBtn}</span>
            </button>
          </div>
        </div>

        {/* Compact mobile/tablet 7-section bar */}
        <div className="xl:hidden px-6 bg-slate-50 border-t border-slate-200 overflow-x-auto flex items-center gap-1 py-1.5">
          {sectionOrder.map((id) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap shrink-0 ${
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

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-5 lg:p-6">
        <div className="max-w-[1400px] mx-auto space-y-5">
          {/* =============================================================== */}
          {/* SECTION 01: CONNECTED 3-ZONE GEOMETRIC CONSTRUCTOR              */}
          {/* =============================================================== */}
          {activeSection === 'build' && (
            <div className="space-y-5">
              {/* Top 2-Column Split: Left Canvas (~60%) <-> Right Parameter Table (~40%) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* ZONE 1: Interactive Canonical Geometry Board */}
                <div className="lg:col-span-7 flex flex-col">
                  <TpeCanonicalBoard
                    canonical={activeCanonical}
                    solverStatus={solverResult.status}
                    solverExplanation={solverResult.explanation}
                    useWorldFrame={useWorldFrame}
                    onToggleWorldFrame={() => setUseWorldFrame((v) => !v)}
                    onDragLegA={(newA) => handleGraphicLegChange('A', newA)}
                    onDragLegB={(newB) => handleGraphicLegChange('B', newB)}
                    unitLabel={formatUnitDisplay(partialForm.lengthUnit, lang) === 'units' || formatUnitDisplay(partialForm.lengthUnit, lang) === 'ед.' || formatUnitDisplay(partialForm.lengthUnit, lang) === 'од.' ? 'unit' : formatUnitDisplay(partialForm.lengthUnit, lang)}
                    rawInputs={{
                      A: partialForm.A,
                      B: partialForm.B,
                      C: partialForm.C,
                      r: partialForm.r,
                      S: partialForm.S,
                      P: partialForm.P,
                    }}
                    lang={lang}
                    heightClass="h-[460px] lg:h-full lg:min-h-[540px]"
                  />
                </div>

                {/* ZONE 2: Parameter Table, Sliders & Solver Status */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Compass className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{t.tabPartial}</span>
                      </h2>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Length unit"
                          value={partialForm.lengthUnit}
                          onChange={(e) => handleLengthUnitChange(e.target.value as LengthUnit)}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                        >
                          <option value="unit">{formatUnitDisplay('unit', lang)}</option>
                          <option value="mm">{formatUnitDisplay('mm', lang)}</option>
                          <option value="cm">{formatUnitDisplay('cm', lang)}</option>
                          <option value="m">{formatUnitDisplay('m', lang)}</option>
                        </select>
                        <select
                          aria-label="Angle unit"
                          value={partialForm.angleUnit}
                          onChange={(e) => handleAngleUnitChange(e.target.value as AngleUnit)}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                        >
                          <option value="deg">deg (°)</option>
                          <option value="rad">rad</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleClearFields}
                          className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200"
                        >
                          {t.clearBtn}
                        </button>
                      </div>
                    </div>

                    {/* Quick Reference Scenarios */}
                    <div>
                      <div className="text-xs font-medium text-slate-500 mb-1.5">{t.presetsLabel}</div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '3', B: '4' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          3, 4
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '30', B: '40' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          30, 40
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '300', B: '400' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          300, 400
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '3000', B: '4000' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          3000, 4000
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '0.003', B: '0.004' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          0.003, 0.004
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '355/113', B: '4' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          355/113, 4
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '3', C: '5' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          A=3, C=5
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '6', r: '2' })}
                          className="px-2 py-1 text-xs font-mono bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md text-slate-800 whitespace-nowrap"
                        >
                          A=6, r=2
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ r: '2' })}
                          className="px-2 py-1 text-xs font-mono bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md text-amber-900 whitespace-nowrap"
                        >
                          r=2 (family)
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetPartial({ A: '3', B: '4', C: '6' })}
                          className="px-2 py-1 text-xs font-mono bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md text-rose-900 whitespace-nowrap"
                        >
                          3,4,6 (conflict)
                        </button>
                      </div>
                    </div>

                    {/* Input Mode Toggle */}
                    <div className="flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setInputMode('PARTIAL')}
                        className={`flex-1 py-1 text-xs font-semibold rounded-sm transition ${
                          inputMode === 'PARTIAL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {t.tabPartial}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('VERTICES')}
                        className={`flex-1 py-1 text-xs font-semibold rounded-sm transition ${
                          inputMode === 'VERTICES' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {t.tabVertices}
                      </button>
                    </div>

                    {inputMode === 'PARTIAL' ? (
                      <>
                        {/* Parameter Table */}
                        <div className="overflow-hidden border border-slate-200 rounded-lg">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                              <tr>
                                <th className="px-3 py-2">{t.colParam}</th>
                                <th className="px-3 py-2">{t.colValue}</th>
                                <th className="px-3 py-2 text-right">{t.colSource}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {parameterRows.map((row) => {
                                const src = getParamSource(row.key);
                                const badge = sourceStyle(src);
                                const placeholder = getComputedPlaceholder(row.key);
                                return (
                                  <tr key={row.key} className="hover:bg-slate-50/70">
                                    <td className="px-3 py-1.5 font-medium text-slate-800 whitespace-nowrap">
                                      {row.label}
                                    </td>
                                    <td className="px-3 py-1.5">
                                      <input
                                        type="text"
                                        aria-label={row.label}
                                        value={partialForm[row.key]}
                                        onChange={(e) => handlePartialFieldChange(row.key, e.target.value, false)}
                                        placeholder={placeholder}
                                        className={`w-full px-2 py-1 text-xs font-mono tabular-nums rounded border focus:outline-none focus:border-blue-500 ${
                                          src === 'conflict'
                                            ? 'border-rose-300 bg-rose-50/50 text-rose-900'
                                            : partialForm[row.key].trim() !== ''
                                            ? 'border-blue-300 bg-white text-slate-900 font-semibold'
                                            : 'border-slate-200 bg-slate-50/70 text-emerald-800 placeholder:text-emerald-700 placeholder:font-medium'
                                        }`}
                                      />
                                    </td>
                                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                                      <span
                                        className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded-sm border ${badge.cls}`}
                                      >
                                        {badge.label}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Rational Input Exactness Note (e.g. 355/113) */}
                        {(() => {
                          const rationalEntries = (['A', 'B', 'C', 'r', 'S', 'P'] as const)
                            .map((k) => ({ key: k, parsed: tryParseExactRationalString(partialForm[k]) }))
                            .filter((x) => x.parsed !== null);
                          if (rationalEntries.length === 0) return null;
                          return (
                            <div className="px-2.5 py-1.5 bg-blue-50/70 border border-blue-200 rounded-md text-[11px] font-mono text-blue-900 space-y-0.5">
                              {rationalEntries.map(({ key, parsed }) => (
                                <div key={key}>
                                  {key}: {lang === 'en' ? 'exact' : 'точное'} <strong>{parsed!.raw}</strong> · float64 ≈{' '}
                                  {parsed!.approx.toPrecision(8)}
                                </div>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Adaptive Interactive Sliders for Legs A and B */}
                        {activeDisplaySolution && (() => {
                          const rangeA = computeAdaptiveSliderRange(activeDisplaySolution.A);
                          const rangeB = computeAdaptiveSliderRange(activeDisplaySolution.B);
                          const shortUnit = partialForm.lengthUnit !== 'unit' ? ` ${formatUnitDisplay(partialForm.lengthUnit, lang)}` : '';
                          return (
                            <div className="pt-1 space-y-2 border-t border-slate-100">
                              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                                <span>{t.slidersTitle}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                  <div className="flex justify-between font-mono tabular-nums text-slate-700 mb-1">
                                    <span>A = {formatMathDisplayValue(activeDisplaySolution.A)}{shortUnit}</span>
                                  </div>
                                  <input
                                    type="range"
                                    aria-label="Slider leg A"
                                    min={rangeA.min}
                                    max={rangeA.max}
                                    step={rangeA.step}
                                    value={Math.min(rangeA.max, Math.max(rangeA.min, activeDisplaySolution.A))}
                                    onChange={(e) => handleGraphicLegChange('A', Number(e.target.value))}
                                    className="w-full accent-emerald-600 cursor-pointer"
                                  />
                                </div>
                                <div>
                                  <div className="flex justify-between font-mono tabular-nums text-slate-700 mb-1">
                                    <span>B = {formatMathDisplayValue(activeDisplaySolution.B)}{shortUnit}</span>
                                  </div>
                                  <input
                                    type="range"
                                    aria-label="Slider leg B"
                                    min={rangeB.min}
                                    max={rangeB.max}
                                    step={rangeB.step}
                                    value={Math.min(rangeB.max, Math.max(rangeB.min, activeDisplaySolution.B))}
                                    onChange={(e) => handleGraphicLegChange('B', Number(e.target.value))}
                                    className="w-full accent-blue-600 cursor-pointer"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        {(
                          [
                            ['Vertex A', 'ax', 'ay'],
                            ['Vertex B', 'bx', 'by'],
                            ['Vertex C (90°)', 'cx', 'cy'],
                          ] as const
                        ).map(([label, kx, ky]) => (
                          <div key={label} className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{label} x</label>
                              <input
                                type="text"
                                value={verticesForm[kx]}
                                onChange={(e) => setVerticesForm({ ...verticesForm, [kx]: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{label} y</label>
                              <input
                                type="text"
                                value={verticesForm[ky]}
                                onChange={(e) => setVerticesForm({ ...verticesForm, [ky]: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={handleSolveFromForm}
                          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition"
                        >
                          {t.solveBtn}
                        </button>
                      </div>
                    )}
                  </section>

                  {/* Solver Status / Family Explorer / Contradiction Diagnostics */}
                  <section
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      solverResult.status === 'UNIQUE'
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : solverResult.status === 'MULTIPLE'
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-900">
                        {solverResult.status === 'UNIQUE' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <AlertTriangle
                            className={`w-4 h-4 shrink-0 ${
                              solverResult.status === 'MULTIPLE' ? 'text-amber-700' : 'text-rose-700'
                            }`}
                          />
                        )}
                        <span>STATUS: {solverResult.status}</span>
                      </div>
                      {activeDisplaySolution && (
                        <span className="text-[11px] font-mono text-slate-600">
                          {activeDisplaySolution.mode}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{solverResult.explanation}</p>

                    {/* Continuous 1-parameter family slider when r-only */}
                    {solverResult.status === 'MULTIPLE' && solverResult.familyDescription && (
                      <div className="bg-white border border-amber-200 rounded-lg p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                          <span>{t.familyExplorerTitle}</span>
                          <span className="font-mono text-amber-800 tabular-nums">
                            A = {formatNum(familyCustomA ?? activeDisplaySolution?.A ?? 5, 4)}
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Explore family parameter A"
                          min={2 * solverResult.familyDescription.radius + 0.15}
                          max={8 * solverResult.familyDescription.radius}
                          step={0.05}
                          value={
                            familyCustomA ??
                            Math.min(
                              8 * solverResult.familyDescription.radius,
                              Math.max(
                                2 * solverResult.familyDescription.radius + 0.15,
                                activeDisplaySolution?.A ?? 3 * solverResult.familyDescription.radius
                              )
                            )
                          }
                          onChange={(e) =>
                            handleScrubFamilyA(solverResult.familyDescription!.radius, Number(e.target.value))
                          }
                          className="w-full accent-amber-600 cursor-pointer"
                        />
                      </div>
                    )}

                    {/* Selectable solution branches for MULTIPLE */}
                    {solverResult.status === 'MULTIPLE' &&
                      solverResult.solutions &&
                      solverResult.solutions.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-semibold text-slate-600">{t.familyVariantSelect}</div>
                          <div className="flex flex-wrap gap-1.5">
                            {solverResult.solutions.slice(0, 6).map((sol, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectFamilyBranch(idx)}
                                className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md border ${
                                  familyCustomA === null && selectedFamilyIndex === idx
                                    ? 'bg-amber-700 text-white border-amber-700'
                                    : 'bg-white text-slate-800 border-amber-200 hover:bg-amber-50'
                                }`}
                              >
                                ({formatNum(sol.A, 4)}, {formatNum(sol.B, 4)}, {formatNum(sol.C, 4)})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Contradictions with 1-click fixes */}
                    {solverResult.contradictions && solverResult.contradictions.length > 0 && (
                      <div className="space-y-2">
                        {solverResult.contradictions.map((c, idx) => (
                          <div key={idx} className="bg-white border border-rose-200 rounded-lg p-3 text-xs space-y-1.5">
                            <div className="font-mono font-semibold text-rose-800">{c.violatedCondition}</div>
                            <div className="text-slate-700">{c.message}</div>
                            {c.suggestedCorrections.map((sug, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100"
                              >
                                <span className="font-mono text-slate-700">
                                  {sug.field}: {String(sug.originalValue)} →{' '}
                                  <strong>{String(sug.suggestedValue)}</strong>
                                </span>
                                {typeof sug.suggestedValue === 'number' && (
                                  <button
                                    type="button"
                                    onClick={() => handleApplySuggestion(sug.field, sug.suggestedValue)}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-medium whitespace-nowrap"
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
                </div>
              </div>

              {/* ZONE 3: Full-Width Live Triangle Passport Strip */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <FileCode className="w-4 h-4 text-blue-600 shrink-0" />
                    <h3 className="text-sm font-bold text-slate-900">{t.passportSummaryTitle}</h3>
                    {engineResult.success && engineResult.passport && (
                      <span className="text-xs font-mono text-slate-500">
                        · {engineResult.passport.identification.tgpId} ·{' '}
                        {engineResult.passport.identification.domain}
                      </span>
                    )}
                  </div>

                  {engineResult.success && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md text-slate-800 flex items-center gap-1.5"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? t.copiedBtn : t.copyBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSection('passport')}
                        className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                      >
                        {t.openPassportBtn}
                      </button>
                    </div>
                  )}
                </div>

                {engineResult.success && engineResult.tpePassport && activeCanonical ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 pt-3 text-xs">
                    <div>
                      <div className="text-slate-500 mb-0.5">
                        Sides (A, B, C){unitBadge}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-slate-900">
                        {activeDisplaySolution?.exactValues
                          ? `${activeDisplaySolution.exactValues.A}, ${activeDisplaySolution.exactValues.B}, ${activeDisplaySolution.exactValues.C}`
                          : `${tryParseExactRationalString(partialForm.A)?.raw ?? formatMathDisplayValue(activeCanonical.A)}, ${tryParseExactRationalString(partialForm.B)?.raw ?? formatMathDisplayValue(activeCanonical.B)}, ${tryParseExactRationalString(partialForm.C)?.raw ?? formatMathDisplayValue(activeCanonical.C)}`}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 mb-0.5">Incenter I(x, y){unitBadge}</div>
                      <div className="font-mono tabular-nums font-semibold text-amber-800">
                        ({formatMathDisplayValue(activeCanonical.incircle.center.x)}, {formatMathDisplayValue(activeCanonical.incircle.center.y)})
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 mb-0.5">Touch Ta / Tc{unitBadge}</div>
                      <div className="font-mono tabular-nums text-emerald-800">
                        ({formatMathDisplayValue(activeCanonical.incircle.touchPoints.Ta.x)},{formatMathDisplayValue(activeCanonical.incircle.touchPoints.Ta.y)}) ·{' '}
                        ({formatMathDisplayValue(activeCanonical.incircle.touchPoints.Tc.x)},{formatMathDisplayValue(activeCanonical.incircle.touchPoints.Tc.y)})
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 mb-0.5">Validation</div>
                      <div className="font-mono font-semibold text-emerald-700">
                        PASS ({engineResult.tpePassport.verification.checksPassed}/
                        {engineResult.tpePassport.verification.totalChecks})
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 mb-0.5">M1–M5 Class</div>
                      <div className="font-mono font-semibold text-slate-900">
                        {engineResult.tpePassport.classification.status === 'APPLICABLE'
                          ? engineResult.tpePassport.classification.classification?.classId
                          : 'NOT_APPLICABLE'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 mb-0.5">SHA-256 Digest</div>
                      <div
                        className="font-mono text-slate-600 truncate"
                        title={engineResult.tpePassport.identification.deterministicDigest}
                      >
                        {engineResult.tpePassport.identification.deterministicDigest.slice(0, 16)}...
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 text-xs text-slate-500">{t.noPassport}</div>
                )}
              </section>
            </div>
          )}

          {/* =============================================================== */}
          {/* SECTION 02: CANONICAL GEOMETRY & RESIDUAL TELEMETRY             */}
          {/* =============================================================== */}
          {activeSection === 'geometry' && (
            <div className="space-y-5">
              <TpeCanonicalBoard
                canonical={activeCanonical}
                solverStatus={solverResult.status}
                solverExplanation={solverResult.explanation}
                useWorldFrame={useWorldFrame}
                onToggleWorldFrame={() => setUseWorldFrame((v) => !v)}
                onDragLegA={(newA) => handleGraphicLegChange('A', newA)}
                onDragLegB={(newB) => handleGraphicLegChange('B', newB)}
                unitLabel={formatUnitDisplay(partialForm.lengthUnit, lang) === 'units' || formatUnitDisplay(partialForm.lengthUnit, lang) === 'ед.' || formatUnitDisplay(partialForm.lengthUnit, lang) === 'од.' ? 'unit' : formatUnitDisplay(partialForm.lengthUnit, lang)}
                rawInputs={{
                  A: partialForm.A,
                  B: partialForm.B,
                  C: partialForm.C,
                  r: partialForm.r,
                  S: partialForm.S,
                  P: partialForm.P,
                }}
                lang={lang}
                heightClass="h-[520px]"
              />

              {activeCanonical && (
                <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Vertices ({activeCanonical.frameType})</h3>
                    <div className="space-y-1 font-mono tabular-nums text-slate-700">
                      <div>A = ({formatNum(activeCanonical.vertices.A.x, 6)}, {formatNum(activeCanonical.vertices.A.y, 6)})</div>
                      <div>B = ({formatNum(activeCanonical.vertices.B.x, 6)}, {formatNum(activeCanonical.vertices.B.y, 6)})</div>
                      <div>C = ({formatNum(activeCanonical.vertices.C.x, 6)}, {formatNum(activeCanonical.vertices.C.y, 6)})</div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Incircle Ki & Touch Points</h3>
                    <div className="space-y-1 font-mono tabular-nums text-slate-700">
                      <div>I = ({formatNum(activeCanonical.incircle.center.x, 6)}, {formatNum(activeCanonical.incircle.center.y, 6)})</div>
                      <div>Ta = ({formatNum(activeCanonical.incircle.touchPoints.Ta.x, 6)}, {formatNum(activeCanonical.incircle.touchPoints.Ta.y, 6)})</div>
                      <div>Tb = ({formatNum(activeCanonical.incircle.touchPoints.Tb.x, 6)}, {formatNum(activeCanonical.incircle.touchPoints.Tb.y, 6)})</div>
                      <div>Tc = ({formatNum(activeCanonical.incircle.touchPoints.Tc.x, 6)}, {formatNum(activeCanonical.incircle.touchPoints.Tc.y, 6)})</div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 mb-2">Incenter Partition (S = pr)</h3>
                    <div className="space-y-1 font-mono tabular-nums text-slate-700">
                      <div>S_A = {formatNum(activeCanonical.incenterPartition.subtriangleAreaA, 6)}</div>
                      <div>S_B = {formatNum(activeCanonical.incenterPartition.subtriangleAreaB, 6)}</div>
                      <div>S_C = {formatNum(activeCanonical.incenterPartition.subtriangleAreaC, 6)}</div>
                      <div>max ||I - Tx| - r| = {activeCanonical.incircle.tangencyResiduals.maxPerpResidual.toExponential(2)}</div>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* SECTION 03: PASSPORT INSPECTOR                                  */}
          {/* =============================================================== */}
          {activeSection === 'passport' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <FileCode className="w-5 h-5 text-blue-600" />
                    <span>{t.passportTitle}</span>
                  </h2>
                  <div className="flex bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setPassportViewTab('TGP_1_0')}
                      className={`px-3 py-1 rounded-sm ${
                        passportViewTab === 'TGP_1_0' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      TGP 1.0
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassportViewTab('TPE_1_1')}
                      className={`px-3 py-1 rounded-sm ${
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
                    disabled={!activeJsonString}
                    className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 rounded-md text-slate-800 flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t.copiedBtn : t.copyBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    disabled={!activeJsonString}
                    className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 rounded-md text-slate-800 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.downloadBtn}</span>
                  </button>
                </div>
              </div>

              {activeJsonString ? (
                <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs font-mono overflow-x-auto max-h-[480px]">
                  {activeJsonString}
                </pre>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                  {t.noPassport}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-slate-500" />
                    <span>{t.compareTitle}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleComparePassports}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md"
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
          )}

          {/* =============================================================== */}
          {/* SECTION 04: M1-M5 CLASSIFICATION                                */}
          {/* =============================================================== */}
          {activeSection === 'classification' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <span>{t.classificationTitle}</span>
              </h2>

              {engineResult.classificationResult ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-slate-500">Status:</span>
                    <span
                      className={`font-mono font-bold px-2.5 py-1 rounded-md border ${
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
                          <div className="font-mono text-blue-700 font-semibold text-sm tabular-nums">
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
                <div className="text-xs text-slate-500">{t.noPassport}</div>
              )}
            </section>
          )}

          {/* =============================================================== */}
          {/* SECTION 05: RADIUS FAMILY SEARCH                                */}
          {/* =============================================================== */}
          {activeSection === 'search' && (
            <div className="space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{t.searchTitle}</h2>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">
                    {familyResult.formula} · {familyResult.domainCondition}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Inradius r</label>
                    <input
                      type="text"
                      value={searchR}
                      onChange={(e) => setSearchR(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">min A</label>
                    <input
                      type="text"
                      value={searchMinA}
                      onChange={(e) => setSearchMinA(e.target.value)}
                      placeholder="> 2r"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">max A</label>
                    <input
                      type="text"
                      value={searchMaxA}
                      onChange={(e) => setSearchMaxA(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">min C</label>
                    <input
                      type="text"
                      value={searchMinC}
                      onChange={(e) => setSearchMinC(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">max C</label>
                    <input
                      type="text"
                      value={searchMaxC}
                      onChange={(e) => setSearchMaxC(e.target.value)}
                      placeholder="any"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRunRadiusSearch}
                    className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition"
                  >
                    {t.searchBtn}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700 pt-1">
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
                          onClick={() => handleSelectRadiusSearchRow(sol)}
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
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* =============================================================== */}
          {/* SECTION 06: VERIFICATION                                        */}
          {/* =============================================================== */}
          {activeSection === 'verification' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>{t.validationTitle}</span>
                </h2>
                {engineResult.validationReport && (
                  <span
                    className={`text-xs font-mono font-bold px-3 py-1 rounded-md border ${
                      engineResult.validationReport.isValid
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {engineResult.validationReport.isValid ? 'ALL INVARIANTS PASSED' : 'VALIDATION FAILED'} (
                    {engineResult.validationReport.checksPassed}/{engineResult.validationReport.totalChecks})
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
                        className={`font-mono font-bold px-2.5 py-1 rounded-sm ${
                          chk.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {chk.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500">{t.noPassport}</div>
              )}
            </section>
          )}

          {/* =============================================================== */}
          {/* SECTION 07: DOCUMENTATION                                       */}
          {/* =============================================================== */}
          {activeSection === 'docs' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>07. Documentation — Triangle Passport Engine v1.1.0</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/architecture/TPE_ARCHITECTURE.md</div>
                  <p className="text-slate-600">L0–L6 layered architecture, BigInt/float64 separation, and adapter boundaries.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/architecture/TRIANGLE_SOLVER_SPEC.md</div>
                  <p className="text-slate-600">Partial-parameter reconstruction rules, family exploration, and contradiction diagnostics.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md</div>
                  <p className="text-slate-600">CANONICAL_OPPOSITE_SIDE_V1 stand model and world-frame barycentric transforms.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/api/TPE_API.md & TGP_FORMAT.md</div>
                  <p className="text-slate-600">Programmatic API, TGP 1.0 / TPE 1.1 JSON schemas, and SHA-256 verification.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/audit/FROZEN_COMPONENTS_INTEGRITY.md</div>
                  <p className="text-slate-600">Verified SHA-256 inventory for frozen M1–M5 and TGP 1.0 modules.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-mono font-bold text-slate-900">docs/audit/REPOSITORY_EXTRACTION_AUDIT.md</div>
                  <p className="text-slate-600">Parent lab component reuse map, extraction scope, and licensing provenance.</p>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
