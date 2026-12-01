/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Compass, Info, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { CoordinateGrid } from './CoordinateGrid.tsx';
import { toMath, toScreen } from '../../geometry/transforms.ts';
import {
  MAX_VIEW_SCALE,
  MIN_VIEW_SCALE,
  computeAdaptiveGridScale,
  computeAutoFitTransform,
  computeCanonicalBoundingBox,
  computeDisplayScaleInfo,
  formatGridNumber,
  formatMathDisplayValue,
  zoomAroundPoint,
  type GridStepMode,
} from '../../geometry/adaptiveGrid.ts';
import type { LanguageCode } from '../../i18n/translations.ts';
import { buildCanonicalGeometry } from '../../tpe/canonicalAdapter.ts';
import type { CanonicalGeometryModel, LengthUnit, Point2D, SolverStatus } from '../../tpe/types.ts';

interface TpeCanonicalBoardProps {
  canonical?: CanonicalGeometryModel;
  solverStatus: SolverStatus;
  solverExplanation: string;
  useWorldFrame: boolean;
  onToggleWorldFrame?: () => void;
  onDragLegA?: (newA: number) => void;
  onDragLegB?: (newB: number) => void;
  unitLabel?: LengthUnit;
  rawInputs?: Partial<Record<'A' | 'B' | 'C' | 'r' | 'S' | 'P', string>>;
  lang?: LanguageCode;
  heightClass?: string;
}

interface HoveredCanvasItem {
  id: string;
  title: string;
  details: string;
}

const BOARD_COPY = {
  ru: {
    grid: 'Сетка',
    gridAuto: 'Авто',
    gridManual: 'Ручн.',
    gridStepLabel: 'Шаг сетки',
    scaleLabel: 'Масштаб',
    labels: 'Подписи',
    angles: 'Углы α,β',
    radii: 'Радиус r',
    partition: 'Разбиение I',
    thales: 'K_o Фалеса',
    worldFrame: 'Мировая СК',
    canonicalFrame: 'Каноническая СК',
    fitView: 'AutoFit',
    resetScale: 'Сброс масштаба',
    zoomIn: 'Приблизить',
    zoomOut: 'Отдалить',
    dragHint: 'Тяните A (+Y) или B (+X) · Колёсико — зум',
    worldDragHint: 'Мировая СК · Переключите на Каноническую СК для перетаскивания',
    hoverDefault: 'Наведите на элемент чертежа для инспекции координат',
    noTriangleTitle: 'Геометрическая модель не построена',
    hiddenGrid: 'скрыта',
    vertexA: 'Вершина A (0, B)',
    vertexB: 'Вершина B (A, 0)',
    vertexC: 'Прямой угол C (γ = 90°)',
    incenter: 'Инцентр I',
    incircle: 'Вписанная окружность Ki',
    circumcircle: 'Окружность Фалеса Ko',
    sideA: 'Катет A (напротив вершины A)',
    sideB: 'Катет B (напротив вершины B)',
    sideC: 'Гипотенуза C (напротив вершины C)',
    touchTa: 'Точка касания Ta на катете A',
    touchTb: 'Точка касания Tb на катете B',
    touchTc: 'Точка касания Tc на гипотенузе C',
  },
  en: {
    grid: 'Grid',
    gridAuto: 'Auto',
    gridManual: 'Manual',
    gridStepLabel: 'Grid step',
    scaleLabel: 'Scale',
    labels: 'Labels',
    angles: 'Angles α,β',
    radii: 'Radius r',
    partition: 'Partition I',
    thales: 'Thales K_o',
    worldFrame: 'World Frame',
    canonicalFrame: 'Canonical Frame',
    fitView: 'AutoFit',
    resetScale: 'Reset scale',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    dragHint: 'Drag A (+Y) or B (+X) · Scroll to zoom',
    worldDragHint: 'World Frame · Switch to Canonical Frame to drag vertices',
    hoverDefault: 'Hover any vertex, side, incircle Ki, or touch point to inspect',
    noTriangleTitle: 'No Geometric Model Rendered',
    hiddenGrid: 'hidden',
    vertexA: 'Vertex A (0, B)',
    vertexB: 'Vertex B (A, 0)',
    vertexC: 'Right Vertex C (γ = 90°)',
    incenter: 'Incenter I',
    incircle: 'Incircle Ki',
    circumcircle: 'Thales Circumcircle Ko',
    sideA: 'Leg A (opposite vertex A)',
    sideB: 'Leg B (opposite vertex B)',
    sideC: 'Hypotenuse C (opposite vertex C)',
    touchTa: 'Touch point Ta on leg A',
    touchTb: 'Touch point Tb on leg B',
    touchTc: 'Touch point Tc on hypotenuse C',
  },
  uk: {
    grid: 'Сітка',
    gridAuto: 'Авто',
    gridManual: 'Ручн.',
    gridStepLabel: 'Крок сітки',
    scaleLabel: 'Масштаб',
    labels: 'Підписи',
    angles: 'Кути α,β',
    radii: 'Радіус r',
    partition: 'Розбиття I',
    thales: 'K_o Фалеса',
    worldFrame: 'Світова СК',
    canonicalFrame: 'Канонічна СК',
    fitView: 'AutoFit',
    resetScale: 'Скинути масштаб',
    zoomIn: 'Наблизити',
    zoomOut: 'Віддалити',
    dragHint: 'Тягніть A (+Y) або B (+X) · Коліщатко — зум',
    worldDragHint: 'Світова СК · Перемкніть на Канонічну СК для перетягування',
    hoverDefault: 'Наведіть на елемент креслення для інспекції координат',
    noTriangleTitle: 'Геометричну модель не побудовано',
    hiddenGrid: 'прихована',
    vertexA: 'Вершина A (0, B)',
    vertexB: 'Вершина B (A, 0)',
    vertexC: 'Прямий кут C (γ = 90°)',
    incenter: 'Інцентр I',
    incircle: 'Вписане коло Ki',
    circumcircle: 'Коло Фалеса Ko',
    sideA: 'Катет A (навпроти вершини A)',
    sideB: 'Катет B (навпроти вершини B)',
    sideC: 'Гіпотенуза C (навпроти вершини C)',
    touchTa: 'Точка дотику Ta на катеті A',
    touchTb: 'Точка дотику Tb на катеті B',
    touchTc: 'Точка дотику Tc на гіпотенузі C',
  },
} as const;

function describeSectorArc(cx: number, cy: number, radius: number, p1: Point2D, p2: Point2D): string {
  const a1 = Math.atan2(p1.y - cy, p1.x - cx);
  const a2 = Math.atan2(p2.y - cy, p2.x - cx);
  let diff = a2 - a1;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  const sweep = diff >= 0 ? 1 : 0;
  const x1 = cx + radius * Math.cos(a1);
  const y1 = cy + radius * Math.sin(a1);
  const x2 = cx + radius * Math.cos(a2);
  const y2 = cy + radius * Math.sin(a2);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 0 ${sweep} ${x2} ${y2} Z`;
}

export const TpeCanonicalBoard: React.FC<TpeCanonicalBoardProps> = ({
  canonical,
  solverStatus,
  solverExplanation,
  useWorldFrame,
  onToggleWorldFrame,
  onDragLegA,
  onDragLegB,
  unitLabel = 'unit',
  rawInputs,
  lang = 'ru',
  heightClass = 'h-[460px] lg:h-[540px]',
}) => {
  const copy = BOARD_COPY[lang] ?? BOARD_COPY.ru;
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [dimensions, setDimensions] = useState({ width: 720, height: 480 });
  const initialFit = useMemo(() => {
    if (!canonical) {
      return { scale: 55, origin: { x: 180, y: 360 } };
    }
    const bounds = computeCanonicalBoundingBox(canonical, { includeCircumcircle: false });
    return computeAutoFitTransform(bounds, 720, 480, {
      top: 64,
      right: 48,
      bottom: 66,
      left: 58,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [scale, setScale] = useState(() => initialFit.scale);
  const [originOffset, setOriginOffset] = useState<Point2D>(() => initialFit.origin);
  const [isAutoFit, setIsAutoFit] = useState(true);

  const [showGrid, setShowGrid] = useState(true);
  const [gridMode, setGridMode] = useState<GridStepMode>('auto');
  const [manualGridStep, setManualGridStep] = useState<number>(1);
  const [manualStepInput, setManualStepInput] = useState<string>('1');

  const [showLabels, setShowLabels] = useState(true);
  const [showAngles, setShowAngles] = useState(true);
  const [showRadii, setShowRadii] = useState(true);
  const [showPartition, setShowPartition] = useState(false);
  const [showCircumcircle, setShowCircumcircle] = useState(false);

  const [hoveredItem, setHoveredItem] = useState<HoveredCanvasItem | null>(null);
  const [activeDrag, setActiveDrag] = useState<'A' | 'B' | 'pan' | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; origOffset: Point2D }>({
    clientX: 0,
    clientY: 0,
    origOffset: { x: 180, y: 360 },
  });

  // Resolve active canonical vs world-transformed model (mathematical coordinates remain untouched)
  const activeModel = useMemo(() => {
    if (!canonical) return undefined;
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

  const objectBounds = useMemo(() => {
    if (!activeModel) return undefined;
    return computeCanonicalBoundingBox(activeModel, { includeCircumcircle: showCircumcircle });
  }, [activeModel, showCircumcircle]);

  const gridInfo = useMemo(
    () =>
      computeAdaptiveGridScale({
        viewportWidth: dimensions.width,
        viewportHeight: dimensions.height,
        scale,
        origin: originOffset,
        objectBounds,
        mode: gridMode,
        manualGridStep,
        unitLabel,
      }),
    [dimensions.width, dimensions.height, scale, originOffset, objectBounds, gridMode, manualGridStep, unitLabel]
  );

  const scaleDisplayInfo = useMemo(
    () => computeDisplayScaleInfo(scale, gridInfo.gridStep),
    [scale, gridInfo.gridStep]
  );

  const isDraggableFrame =
    Boolean(activeModel) &&
    activeModel!.frameType === 'CANONICAL_STANDARD' &&
    Boolean(onDragLegA) &&
    Boolean(onDragLegB);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleFitView = useCallback(() => {
    setIsAutoFit(true);
    if (!activeModel || !objectBounds) {
      setScale(50);
      setOriginOffset({ x: dimensions.width * 0.25, y: dimensions.height * 0.72 });
      return;
    }
    const fit = computeAutoFitTransform(objectBounds, dimensions.width, dimensions.height, {
      top: 64,
      right: 48,
      bottom: 66,
      left: 58,
    });
    setScale(fit.scale);
    setOriginOffset(fit.origin);
  }, [activeModel, objectBounds, dimensions.width, dimensions.height]);

  // AutoFit on initial mount, new model identity (non-drag), layer toggle (when isAutoFit), or container resize (when isAutoFit)
  const lastModelKeyRef = useRef<string>('');
  useEffect(() => {
    if (activeDrag === 'A' || activeDrag === 'B') return;
    if (!activeModel || !objectBounds) {
      if (lastModelKeyRef.current !== 'NONE') {
        lastModelKeyRef.current = 'NONE';
        handleFitView();
      }
      return;
    }
    const key = `${activeModel.frameType}:${activeModel.A.toPrecision(6)}:${activeModel.B.toPrecision(6)}:${activeModel.vertices.C.x.toPrecision(4)}:${activeModel.vertices.C.y.toPrecision(4)}:${showCircumcircle ? 'Ko' : 'Ki'}`;
    if (lastModelKeyRef.current !== key) {
      lastModelKeyRef.current = key;
      if (dimensions.width > 80) {
        const fit = computeAutoFitTransform(objectBounds, dimensions.width, dimensions.height, {
          top: 64,
          right: 48,
          bottom: 66,
          left: 58,
        });
        setScale(fit.scale);
        setOriginOffset(fit.origin);
        setIsAutoFit(true);
      }
    } else if (isAutoFit && dimensions.width > 80) {
      const fit = computeAutoFitTransform(objectBounds, dimensions.width, dimensions.height, {
        top: 64,
        right: 48,
        bottom: 66,
        left: 58,
      });
      if (Math.abs(fit.scale - scale) / Math.max(1e-12, scale) > 1e-4) {
        setScale(fit.scale);
        setOriginOffset(fit.origin);
      }
    }
  }, [activeModel, objectBounds, activeDrag, dimensions.width, dimensions.height, showCircumcircle, isAutoFit, scale, handleFitView]);

  const handleToggleGridMode = () => {
    if (gridMode === 'auto') {
      const currentAutoStep = gridInfo.gridStep;
      setManualGridStep(currentAutoStep);
      setManualStepInput(formatGridNumber(currentAutoStep, gridInfo.displayPrecision, gridInfo.useScientific));
      setGridMode('manual');
    } else {
      setGridMode('auto');
    }
  };

  const handleManualStepInputChange = (raw: string) => {
    setManualStepInput(raw);
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      setManualGridStep(parsed);
    }
  };

  const handleManualStepPreset = (step: number) => {
    setManualGridStep(step);
    setManualStepInput(formatGridNumber(step, 6, step < 1e-4 || step >= 1e7));
  };

  const handleZoomButton = (factor: number) => {
    setIsAutoFit(false);
    const next = zoomAroundPoint(
      scale,
      originOffset,
      { x: dimensions.width / 2, y: dimensions.height / 2 },
      factor,
      MIN_VIEW_SCALE,
      MAX_VIEW_SCALE
    );
    setScale(next.scale);
    setOriginOffset(next.origin);
  };

  const handleBackgroundPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setActiveDrag('pan');
    setIsAutoFit(false);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      origOffset: { ...originOffset },
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDrag || !svgRef.current) return;
    if (activeDrag === 'pan') {
      const dx = e.clientX - dragStartRef.current.clientX;
      const dy = e.clientY - dragStartRef.current.clientY;
      setOriginOffset({
        x: dragStartRef.current.origOffset.x + dx,
        y: dragStartRef.current.origOffset.y + dy,
      });
      return;
    }

    const rect = svgRef.current.getBoundingClientRect();
    const screenPt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const mathPt = toMath(screenPt, originOffset, scale);

    // Scale-proportional drag snapping (works across 0.001..10000+ without clamped [0.5..50] limits)
    const snapUnit = Math.max(1e-7, gridInfo.gridStep / 10);
    const minVal = Math.max(1e-6, gridInfo.gridStep / 20);
    const snap = (v: number) => {
      const clamped = Math.max(minVal, v);
      const snapped = Math.round(clamped / snapUnit) * snapUnit;
      return Number(snapped.toPrecision(6));
    };

    if (activeDrag === 'A' && onDragLegB) {
      onDragLegB(snap(mathPt.y));
    } else if (activeDrag === 'B' && onDragLegA) {
      onDragLegA(snap(mathPt.x));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeDrag) {
      try {
        (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
      setActiveDrag(null);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!svgRef.current) return;
    setIsAutoFit(false);
    const zoomFactor = e.deltaY < 0 ? 1.14 : 0.88;
    const rect = svgRef.current.getBoundingClientRect();
    const anchor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const next = zoomAroundPoint(scale, originOffset, anchor, zoomFactor, MIN_VIEW_SCALE, MAX_VIEW_SCALE);
    setScale(next.scale);
    setOriginOffset(next.origin);
  };

  const fmtVal = useCallback(
    (val: number) => formatMathDisplayValue(val, gridInfo.gridStep),
    [gridInfo.gridStep]
  );
  const unitSuffix = unitLabel && unitLabel !== 'unit' ? ` ${unitLabel}` : '';

  const formatSideLabel = (field: 'A' | 'B' | 'C', numericVal: number): string => {
    const exactStr = activeModel?.exactValues?.[field];
    const rawStr = rawInputs?.[field];
    if (exactStr) return `${exactStr}${unitSuffix}`;
    if (rawStr && rawStr.includes('/')) return `${rawStr} (≈${fmtVal(numericVal)})${unitSuffix}`;
    return `${fmtVal(numericVal)}${unitSuffix}`;
  };

  // Screen coordinates when triangle is present
  const geom = useMemo(() => {
    if (!activeModel) return null;
    const sA = toScreen(activeModel.vertices.A, originOffset, scale);
    const sB = toScreen(activeModel.vertices.B, originOffset, scale);
    const sC = toScreen(activeModel.vertices.C, originOffset, scale);
    const sI = toScreen(activeModel.incircle.center, originOffset, scale);
    const sTa = toScreen(activeModel.incircle.touchPoints.Ta, originOffset, scale);
    const sTb = toScreen(activeModel.incircle.touchPoints.Tb, originOffset, scale);
    const sTc = toScreen(activeModel.incircle.touchPoints.Tc, originOffset, scale);
    const pxR = activeModel.incircle.r * scale;

    const circumMath = {
      x: (activeModel.vertices.A.x + activeModel.vertices.B.x) / 2,
      y: (activeModel.vertices.A.y + activeModel.vertices.B.y) / 2,
    };
    const sKo = toScreen(circumMath, originOffset, scale);
    const pxRo = (activeModel.C / 2) * scale;

    const unit = (from: Point2D, to: Point2D): Point2D => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    };
    const uCB = unit(sC, sB);
    const uCA = unit(sC, sA);
    const raSize = Math.min(18, Math.max(8, pxR * 0.42));
    const sq1 = { x: sC.x + uCB.x * raSize, y: sC.y + uCB.y * raSize };
    const sq2 = { x: sC.x + (uCB.x + uCA.x) * raSize, y: sC.y + (uCB.y + uCA.y) * raSize };
    const sq3 = { x: sC.x + uCA.x * raSize, y: sC.y + uCA.y * raSize };

    const centroid = { x: (sA.x + sB.x + sC.x) / 3, y: (sA.y + sB.y + sC.y) / 3 };
    const outward = (pt: Point2D, d = 18): Point2D => {
      const dx = pt.x - centroid.x;
      const dy = pt.y - centroid.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: pt.x + (dx / len) * d, y: pt.y + (dy / len) * d };
    };

    const midBC = { x: (sB.x + sC.x) / 2, y: (sB.y + sC.y) / 2 };
    const midAC = { x: (sA.x + sC.x) / 2, y: (sA.y + sC.y) / 2 };
    const midAB = { x: (sA.x + sB.x) / 2, y: (sA.y + sB.y) / 2 };

    return {
      sA,
      sB,
      sC,
      sI,
      sTa,
      sTb,
      sTc,
      pxR,
      sKo,
      pxRo,
      sq1,
      sq2,
      sq3,
      outward,
      midBC,
      midAC,
      midAB,
    };
  }, [activeModel, originOffset, scale]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${heightClass} bg-slate-50 border border-slate-200 rounded-xl overflow-hidden select-none`}
    >
      {/* Top Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-xs pointer-events-auto">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap ${
              showGrid ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.grid}
          </button>

          {showGrid && (
            <div className="flex items-center gap-1 pl-0.5 pr-1 border-r border-slate-200">
              <button
                type="button"
                onClick={handleToggleGridMode}
                title={gridMode === 'auto' ? copy.gridAuto : copy.gridManual}
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition whitespace-nowrap ${
                  gridMode === 'manual'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {gridMode === 'auto' ? copy.gridAuto : copy.gridManual}
              </button>
              {gridMode === 'manual' && (
                <div className="flex items-center gap-1">
                  <select
                    aria-label="Preset grid step"
                    value={gridInfo.presetSteps.includes(gridInfo.gridStep) ? String(gridInfo.gridStep) : ''}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) handleManualStepPreset(val);
                    }}
                    className="px-1.5 py-0.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-slate-800"
                  >
                    <option value="" disabled>
                      step
                    </option>
                    {gridInfo.presetSteps.map((s) => (
                      <option key={s} value={String(s)}>
                        {formatGridNumber(s, 6, s < 1e-4 || s >= 1e7)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="Manual grid step"
                    value={manualStepInput}
                    onChange={(e) => handleManualStepInputChange(e.target.value)}
                    className="w-16 px-1.5 py-0.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap ${
              showLabels ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.labels}
          </button>
          <button
            type="button"
            onClick={() => setShowAngles((v) => !v)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap ${
              showAngles ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.angles}
          </button>
          <button
            type="button"
            onClick={() => setShowRadii((v) => !v)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap ${
              showRadii ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.radii}
          </button>
          <button
            type="button"
            onClick={() => setShowPartition((v) => !v)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap ${
              showPartition ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.partition}
          </button>
          <button
            type="button"
            onClick={() => setShowCircumcircle((v) => !v)}
            className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition whitespace-nowrap ${
              showCircumcircle ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {copy.thales}
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-xs pointer-events-auto ml-auto">
          {canonical?.frameType === 'WORLD_TRANSFORMED' && onToggleWorldFrame && (
            <>
              <button
                type="button"
                onClick={onToggleWorldFrame}
                className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md whitespace-nowrap"
              >
                {useWorldFrame ? copy.worldFrame : copy.canonicalFrame}
              </button>
              <div className="w-px h-4 bg-slate-200 mx-0.5" />
            </>
          )}
          <button
            type="button"
            onClick={() => handleZoomButton(1.22)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            title={copy.zoomIn}
            aria-label={copy.zoomIn}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomButton(0.82)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            title={copy.zoomOut}
            aria-label={copy.zoomOut}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            className={`px-2 py-1 text-xs font-medium rounded-md flex items-center gap-1 whitespace-nowrap ${
              isAutoFit
                ? 'bg-slate-900 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
            }`}
            title={copy.resetScale}
            aria-label={copy.resetScale}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{copy.fitView}</span>
          </button>
          <button
            type="button"
            onClick={handleFitView}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            title={copy.resetScale}
            aria-label={copy.resetScale}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
        className={`w-full h-full bg-slate-50 ${activeDrag === 'pan' ? 'cursor-grabbing' : 'cursor-crosshair'}`}
        onPointerDown={handleBackgroundPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label="Canonical right triangle with incircle and tangency points"
      >
        <CoordinateGrid
          width={dimensions.width}
          height={dimensions.height}
          origin={originOffset}
          scale={scale}
          showGrid={showGrid}
          showAxes={true}
          gridMode={gridMode}
          manualGridStep={manualGridStep}
          objectBounds={objectBounds}
          unitLabel={unitLabel}
        />

        {activeModel && geom && (
          <g>
            {/* Optional Thales Circumcircle Ko */}
            {showCircumcircle && (
              <g>
                <circle
                  cx={geom.sKo.x}
                  cy={geom.sKo.y}
                  r={geom.pxRo}
                  fill="#7c3aed"
                  fillOpacity="0.04"
                  stroke="#7c3aed"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                  className="cursor-pointer"
                  onPointerEnter={() =>
                    setHoveredItem({
                      id: 'Ko',
                      title: copy.circumcircle,
                      details: `R_o = C/2 = ${fmtVal(activeModel.C / 2)}${unitSuffix} · D_o = ${fmtVal(activeModel.C)}${unitSuffix}`,
                    })
                  }
                  onPointerLeave={() => setHoveredItem(null)}
                />
                <circle cx={geom.sKo.x} cy={geom.sKo.y} r="3.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.2" />
              </g>
            )}

            {/* Optional Incenter Partition S = S_A + S_B + S_C = pr */}
            {showPartition && (
              <g>
                <polygon
                  points={`${geom.sI.x},${geom.sI.y} ${geom.sB.x},${geom.sB.y} ${geom.sC.x},${geom.sC.y}`}
                  fill="#0284c7"
                  fillOpacity="0.10"
                />
                <polygon
                  points={`${geom.sI.x},${geom.sI.y} ${geom.sA.x},${geom.sA.y} ${geom.sC.x},${geom.sC.y}`}
                  fill="#059669"
                  fillOpacity="0.10"
                />
                <polygon
                  points={`${geom.sI.x},${geom.sI.y} ${geom.sA.x},${geom.sA.y} ${geom.sB.x},${geom.sB.y}`}
                  fill="#d97706"
                  fillOpacity="0.10"
                />
                <g stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3">
                  <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sA.x} y2={geom.sA.y} />
                  <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sB.x} y2={geom.sB.y} />
                  <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sC.x} y2={geom.sC.y} />
                </g>
              </g>
            )}

            {/* Triangle Body */}
            <polygon
              points={`${geom.sC.x},${geom.sC.y} ${geom.sB.x},${geom.sB.y} ${geom.sA.x},${geom.sA.y}`}
              fill="#2563eb"
              fillOpacity="0.07"
              stroke="#1d4ed8"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {/* Angle arcs at A (alpha) and B (beta) */}
            {showAngles && geom.pxR > 8 && (
              <>
                <path
                  d={describeSectorArc(geom.sA.x, geom.sA.y, Math.min(26, geom.pxR * 0.85), geom.sB, geom.sC)}
                  fill="#2563eb"
                  fillOpacity="0.16"
                  stroke="#2563eb"
                  strokeWidth="1"
                  className="pointer-events-none"
                />
                <path
                  d={describeSectorArc(geom.sB.x, geom.sB.y, Math.min(26, geom.pxR * 0.85), geom.sC, geom.sA)}
                  fill="#2563eb"
                  fillOpacity="0.16"
                  stroke="#2563eb"
                  strokeWidth="1"
                  className="pointer-events-none"
                />
              </>
            )}

            {/* Right angle marker at C */}
            <polyline
              points={`${geom.sq1.x},${geom.sq1.y} ${geom.sq2.x},${geom.sq2.y} ${geom.sq3.x},${geom.sq3.y}`}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="1.6"
              className="pointer-events-none"
            />

            {/* Side hit lines */}
            <line
              x1={geom.sC.x}
              y1={geom.sC.y}
              x2={geom.sB.x}
              y2={geom.sB.y}
              stroke="transparent"
              strokeWidth="12"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'side-A',
                  title: copy.sideA,
                  details: `A = |BC| = ${formatSideLabel('A', activeModel.A)}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />
            <line
              x1={geom.sC.x}
              y1={geom.sC.y}
              x2={geom.sA.x}
              y2={geom.sA.y}
              stroke="transparent"
              strokeWidth="12"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'side-B',
                  title: copy.sideB,
                  details: `B = |AC| = ${formatSideLabel('B', activeModel.B)}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />
            <line
              x1={geom.sA.x}
              y1={geom.sA.y}
              x2={geom.sB.x}
              y2={geom.sB.y}
              stroke="transparent"
              strokeWidth="12"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'side-C',
                  title: copy.sideC,
                  details: `C = |AB| = ${formatSideLabel('C', activeModel.C)}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />

            {/* Incircle Ki */}
            <circle
              cx={geom.sI.x}
              cy={geom.sI.y}
              r={geom.pxR}
              fill="#059669"
              fillOpacity="0.11"
              stroke="#059669"
              strokeWidth="2.3"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'Ki',
                  title: copy.incircle,
                  details: `r = ${fmtVal(activeModel.incircle.r)}${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />

            {/* Radii to Touch Points Ta, Tb, Tc */}
            {showRadii && (
              <g stroke="#059669" strokeWidth="1.5" strokeDasharray="4 3" className="pointer-events-none">
                <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sTa.x} y2={geom.sTa.y} />
                <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sTb.x} y2={geom.sTb.y} />
                <line x1={geom.sI.x} y1={geom.sI.y} x2={geom.sTc.x} y2={geom.sTc.y} />
              </g>
            )}

            {/* Touch points Ta, Tb, Tc */}
            <circle
              cx={geom.sTa.x}
              cy={geom.sTa.y}
              r="4.2"
              fill="#ffffff"
              stroke="#059669"
              strokeWidth="2"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'Ta',
                  title: copy.touchTa,
                  details: `Ta = (${fmtVal(activeModel.incircle.touchPoints.Ta.x)}, ${fmtVal(activeModel.incircle.touchPoints.Ta.y)})${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />
            <circle
              cx={geom.sTb.x}
              cy={geom.sTb.y}
              r="4.2"
              fill="#ffffff"
              stroke="#059669"
              strokeWidth="2"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'Tb',
                  title: copy.touchTb,
                  details: `Tb = (${fmtVal(activeModel.incircle.touchPoints.Tb.x)}, ${fmtVal(activeModel.incircle.touchPoints.Tb.y)})${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />
            <circle
              cx={geom.sTc.x}
              cy={geom.sTc.y}
              r="4.2"
              fill="#ffffff"
              stroke="#059669"
              strokeWidth="2"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'Tc',
                  title: copy.touchTc,
                  details: `Tc = (${fmtVal(activeModel.incircle.touchPoints.Tc.x)}, ${fmtVal(activeModel.incircle.touchPoints.Tc.y)})${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />

            {/* Incenter I */}
            <circle
              cx={geom.sI.x}
              cy={geom.sI.y}
              r="5"
              fill="#d97706"
              stroke="#ffffff"
              strokeWidth="1.8"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'I',
                  title: copy.incenter,
                  details: `I = (${fmtVal(activeModel.incircle.center.x)}, ${fmtVal(activeModel.incircle.center.y)})${unitSuffix}, r = ${fmtVal(activeModel.incircle.r)}${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />

            {/* Fixed Vertex C */}
            <circle
              cx={geom.sC.x}
              cy={geom.sC.y}
              r="5"
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth="2"
              className="cursor-pointer"
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'C',
                  title: copy.vertexC,
                  details: `C = (${fmtVal(activeModel.vertices.C.x)}, ${fmtVal(activeModel.vertices.C.y)})${unitSuffix}`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            />

            {/* Drag Guidelines */}
            {activeDrag === 'A' && (
              <line
                x1={geom.sA.x}
                y1={0}
                x2={geom.sA.x}
                y2={dimensions.height}
                stroke="#2563eb"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.7"
              />
            )}
            {activeDrag === 'B' && (
              <line
                x1={0}
                y1={geom.sB.y}
                x2={dimensions.width}
                y2={geom.sB.y}
                stroke="#059669"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.7"
              />
            )}

            {/* Vertex A */}
            <g
              className={isDraggableFrame ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
              onPointerDown={(e) => {
                if (!isDraggableFrame) return;
                e.stopPropagation();
                setActiveDrag('A');
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'A',
                  title: copy.vertexA,
                  details: `A = (${fmtVal(activeModel.vertices.A.x)}, ${fmtVal(activeModel.vertices.A.y)})${unitSuffix} · α = ${fmtVal(activeModel.alphaDeg)}°`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            >
              <circle cx={geom.sA.x} cy={geom.sA.y} r="14" fill="transparent" />
              {activeDrag === 'A' && (
                <circle cx={geom.sA.x} cy={geom.sA.y} r="12" fill="#2563eb" fillOpacity="0.22" />
              )}
              <circle
                cx={geom.sA.x}
                cy={geom.sA.y}
                r={activeDrag === 'A' ? 7.5 : 6}
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth="2.2"
              />
            </g>

            {/* Vertex B */}
            <g
              className={isDraggableFrame ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
              onPointerDown={(e) => {
                if (!isDraggableFrame) return;
                e.stopPropagation();
                setActiveDrag('B');
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerEnter={() =>
                setHoveredItem({
                  id: 'B',
                  title: copy.vertexB,
                  details: `B = (${fmtVal(activeModel.vertices.B.x)}, ${fmtVal(activeModel.vertices.B.y)})${unitSuffix} · β = ${fmtVal(activeModel.betaDeg)}°`,
                })
              }
              onPointerLeave={() => setHoveredItem(null)}
            >
              <circle cx={geom.sB.x} cy={geom.sB.y} r="14" fill="transparent" />
              {activeDrag === 'B' && (
                <circle cx={geom.sB.x} cy={geom.sB.y} r="12" fill="#059669" fillOpacity="0.22" />
              )}
              <circle
                cx={geom.sB.x}
                cy={geom.sB.y}
                r={activeDrag === 'B' ? 7.5 : 6}
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="2.2"
              />
            </g>

            {/* Labels */}
            {showLabels && (
              <g className="pointer-events-none select-none font-mono">
                <text
                  x={geom.outward(geom.midBC, 16).x}
                  y={geom.outward(geom.midBC, 16).y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-xs font-bold fill-emerald-700"
                >
                  A = {formatSideLabel('A', activeModel.A)}
                </text>
                <text
                  x={geom.outward(geom.midAC, 20).x}
                  y={geom.outward(geom.midAC, 20).y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-xs font-bold fill-blue-700"
                >
                  B = {formatSideLabel('B', activeModel.B)}
                </text>
                <text
                  x={geom.outward(geom.midAB, 18).x}
                  y={geom.outward(geom.midAB, 18).y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-xs font-bold fill-slate-900"
                >
                  C = {formatSideLabel('C', activeModel.C)}
                </text>

                <text
                  x={geom.sA.x + 12}
                  y={geom.sA.y - 8}
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-[11px] font-bold fill-blue-900"
                >
                  A ({fmtVal(activeModel.vertices.A.x)}, {fmtVal(activeModel.vertices.A.y)})
                </text>
                <text
                  x={geom.sB.x + 10}
                  y={geom.sB.y - 10}
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-[11px] font-bold fill-emerald-900"
                >
                  B ({fmtVal(activeModel.vertices.B.x)}, {fmtVal(activeModel.vertices.B.y)})
                </text>
                <text
                  x={geom.sC.x - 10}
                  y={geom.sC.y + 16}
                  textAnchor="end"
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-[11px] font-bold fill-slate-800"
                >
                  C ({fmtVal(activeModel.vertices.C.x)}, {fmtVal(activeModel.vertices.C.y)})
                </text>

                <text
                  x={geom.sI.x + 8}
                  y={geom.sI.y - 8}
                  stroke="#f8fafc"
                  strokeWidth="3.5"
                  style={{ paintOrder: 'stroke' }}
                  className="text-[11px] font-bold fill-amber-800"
                >
                  I ({fmtVal(activeModel.incircle.center.x)}, {fmtVal(activeModel.incircle.center.y)})
                </text>
                {showRadii && geom.pxR >= 18 && (
                  <text
                    x={geom.sI.x}
                    y={geom.sI.y + Math.max(14, geom.pxR * 0.48)}
                    textAnchor="middle"
                    stroke="#f8fafc"
                    strokeWidth="3"
                    style={{ paintOrder: 'stroke' }}
                    className="text-[10px] font-bold fill-emerald-900"
                  >
                    Ki · r={fmtVal(activeModel.incircle.r)}{unitSuffix}
                  </text>
                )}

                {geom.pxR >= 16 && (
                  <>
                    <text
                      x={geom.outward(geom.sTa, 12).x}
                      y={geom.outward(geom.sTa, 12).y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      stroke="#f8fafc"
                      strokeWidth="3"
                      style={{ paintOrder: 'stroke' }}
                      className="text-[10px] font-semibold fill-emerald-800"
                    >
                      Ta
                    </text>
                    <text
                      x={geom.outward(geom.sTb, 12).x}
                      y={geom.outward(geom.sTb, 12).y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      stroke="#f8fafc"
                      strokeWidth="3"
                      style={{ paintOrder: 'stroke' }}
                      className="text-[10px] font-semibold fill-emerald-800"
                    >
                      Tb
                    </text>
                    <text
                      x={geom.outward(geom.sTc, 12).x}
                      y={geom.outward(geom.sTc, 12).y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      stroke="#f8fafc"
                      strokeWidth="3"
                      style={{ paintOrder: 'stroke' }}
                      className="text-[10px] font-semibold fill-emerald-800"
                    >
                      Tc
                    </text>
                  </>
                )}

                {showAngles && geom.pxR >= 18 && (
                  <>
                    <text
                      x={geom.sA.x + 16}
                      y={geom.sA.y + 28}
                      stroke="#f8fafc"
                      strokeWidth="3"
                      style={{ paintOrder: 'stroke' }}
                      className="text-[10px] font-semibold fill-blue-700"
                    >
                      α={formatMathDisplayValue(activeModel.alphaDeg)}°
                    </text>
                    <text
                      x={geom.sB.x - 42}
                      y={geom.sB.y - 12}
                      stroke="#f8fafc"
                      strokeWidth="3"
                      style={{ paintOrder: 'stroke' }}
                      className="text-[10px] font-semibold fill-blue-700"
                    >
                      β={formatMathDisplayValue(activeModel.betaDeg)}°
                    </text>
                  </>
                )}
              </g>
            )}
          </g>
        )}
      </svg>

      {/* Honest Overlay when no unique/active geometric triangle exists */}
      {!activeModel && (
        <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
          <div className="max-w-md bg-white/96 border border-slate-300 rounded-xl p-5 shadow-sm text-center space-y-2 pointer-events-auto">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{solverStatus}</span>
            </div>
            <div className="text-sm font-semibold text-slate-900">{copy.noTriangleTitle}</div>
            <p className="text-xs text-slate-600 leading-relaxed">{solverExplanation}</p>
          </div>
        </div>
      )}

      {/* Bottom HUD: Scale, Grid Step & Inspector */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 shadow-xs font-mono tabular-nums">
          <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>
            {copy.gridStepLabel}:{' '}
            <strong className="text-slate-900">
              {showGrid
                ? `${formatGridNumber(gridInfo.gridStep, gridInfo.displayPrecision, gridInfo.useScientific)}${unitSuffix}`
                : copy.hiddenGrid}
            </strong>{' '}
            <span className="text-slate-400">({gridMode === 'auto' ? copy.gridAuto : copy.gridManual})</span>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            {copy.scaleLabel}: <strong className="text-slate-900">{scaleDisplayInfo.pxPerUnitLabel}</strong> px/
            {unitLabel && unitLabel !== 'unit' ? unitLabel : 'u'}
          </span>
          <span className="hidden md:inline text-slate-400">({scaleDisplayInfo.ratioDisplay})</span>
        </div>

        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-200 text-xs shadow-xs max-w-md truncate ml-auto">
          <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          {hoveredItem ? (
            <span className="truncate">
              <strong className="text-slate-900">{hoveredItem.title}:</strong>{' '}
              <span className="text-slate-600 font-mono text-[11px]">{hoveredItem.details}</span>
            </span>
          ) : (
            <span className="text-slate-500 truncate">{isDraggableFrame ? copy.dragHint : copy.worldDragHint}</span>
          )}
        </div>
      </div>
    </div>
  );
};
