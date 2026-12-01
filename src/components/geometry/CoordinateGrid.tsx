/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React from 'react';
import type { Point2D } from '../../types/geometry.ts';
import {
  computeAdaptiveGridScale,
  formatGridNumber,
  type BoundingBox2D,
  type GridStepMode,
} from '../../geometry/adaptiveGrid.ts';

interface CoordinateGridProps {
  width: number;
  height: number;
  origin: Point2D;
  scale: number;
  showGrid?: boolean;
  showAxes?: boolean;
  gridMode?: GridStepMode;
  manualGridStep?: number;
  objectBounds?: BoundingBox2D;
  unitLabel?: string;
}

export const CoordinateGrid: React.FC<CoordinateGridProps> = ({
  width,
  height,
  origin,
  scale,
  showGrid = true,
  showAxes = true,
  gridMode = 'auto',
  manualGridStep,
  objectBounds,
  unitLabel,
}) => {
  const safeWidth = Math.max(100, width);
  const safeHeight = Math.max(100, height);
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 50;

  const gridConfig = computeAdaptiveGridScale({
    viewportWidth: safeWidth,
    viewportHeight: safeHeight,
    scale: safeScale,
    origin,
    objectBounds,
    mode: gridMode,
    manualGridStep,
    unitLabel,
  });

  const { gridStep, lineStride, labelStride, displayPrecision, useScientific } = gridConfig;
  const effectiveStep = gridStep * lineStride;
  const effectiveStepPx = effectiveStep * safeScale;

  const lines: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];

  if (showGrid && Number.isFinite(effectiveStepPx) && effectiveStepPx > 1) {
    // Integer-indexed vertical grid lines (drift-free around mathematical origin x=0)
    const kMinX = Math.floor((0 - origin.x) / effectiveStepPx) - 1;
    const kMaxX = Math.ceil((safeWidth - origin.x) / effectiveStepPx) + 1;
    const axisLabelY = Math.min(safeHeight - 12, Math.max(18, origin.y + 14));

    for (let k = kMinX; k <= kMaxX; k++) {
      const mathX = k * effectiveStep;
      const x = origin.x + mathX * safeScale;
      if (x < -1 || x > safeWidth + 1) continue;
      const isAxis = k === 0;
      lines.push(
        <line
          key={`v-${k}`}
          x1={x}
          y1={0}
          x2={x}
          y2={safeHeight}
          stroke={isAxis ? '#94a3b8' : '#e2e8f0'}
          strokeWidth={isAxis ? 1.5 : 0.75}
          strokeDasharray={isAxis ? undefined : '2,2'}
        />
      );
      const stepIndex = k * lineStride;
      if (!isAxis && stepIndex % labelStride === 0) {
        const labelStr = formatGridNumber(mathX, displayPrecision, useScientific);
        labels.push(
          <text
            key={`lbl-x-${k}`}
            x={x}
            y={axisLabelY}
            textAnchor="middle"
            stroke="#f8fafc"
            strokeWidth="2.5"
            style={{ paintOrder: 'stroke' }}
            className="text-[10px] font-mono fill-slate-500 select-none pointer-events-none"
          >
            {labelStr}
          </text>
        );
      }
    }

    // Integer-indexed horizontal grid lines (drift-free around mathematical origin y=0)
    const kMinY = Math.floor((origin.y - safeHeight) / effectiveStepPx) - 1;
    const kMaxY = Math.ceil(origin.y / effectiveStepPx) + 1;
    const axisLabelX = Math.max(36, Math.min(safeWidth - 18, origin.x - 8));

    for (let k = kMinY; k <= kMaxY; k++) {
      const mathY = k * effectiveStep;
      const y = origin.y - mathY * safeScale;
      if (y < -1 || y > safeHeight + 1) continue;
      const isAxis = k === 0;
      lines.push(
        <line
          key={`h-${k}`}
          x1={0}
          y1={y}
          x2={safeWidth}
          y2={y}
          stroke={isAxis ? '#94a3b8' : '#e2e8f0'}
          strokeWidth={isAxis ? 1.5 : 0.75}
          strokeDasharray={isAxis ? undefined : '2,2'}
        />
      );
      const stepIndex = k * lineStride;
      if (!isAxis && stepIndex % labelStride === 0) {
        const labelStr = formatGridNumber(mathY, displayPrecision, useScientific);
        labels.push(
          <text
            key={`lbl-y-${k}`}
            x={axisLabelX}
            y={y + 3}
            textAnchor="end"
            stroke="#f8fafc"
            strokeWidth="2.5"
            style={{ paintOrder: 'stroke' }}
            className="text-[10px] font-mono fill-slate-500 select-none pointer-events-none"
          >
            {labelStr}
          </text>
        );
      }
    }
  }

  const axisUnitSuffix = unitLabel && unitLabel !== 'unit' ? ` (${unitLabel})` : '';
  const originVisibleX = origin.x >= 44 && origin.x <= safeWidth - 16;
  const originVisibleY = origin.y >= 16 && origin.y <= safeHeight - 20;

  return (
    <g className="coordinate-grid">
      {lines}
      {showAxes && (
        <>
          {/* Main X Axis */}
          {origin.y >= -2 && origin.y <= safeHeight + 2 && (
            <line
              x1={0}
              y1={origin.y}
              x2={safeWidth}
              y2={origin.y}
              stroke="#64748b"
              strokeWidth={1.5}
            />
          )}
          {/* Main Y Axis */}
          {origin.x >= -2 && origin.x <= safeWidth + 2 && (
            <line
              x1={origin.x}
              y1={0}
              x2={origin.x}
              y2={safeHeight}
              stroke="#64748b"
              strokeWidth={1.5}
            />
          )}
          {/* Origin Label */}
          {originVisibleX && originVisibleY && (
            <text
              x={origin.x - 8}
              y={origin.y + 16}
              textAnchor="end"
              stroke="#f8fafc"
              strokeWidth="3"
              style={{ paintOrder: 'stroke' }}
              className="text-xs font-mono font-semibold fill-slate-600 select-none pointer-events-none"
            >
              O (0,0)
            </text>
          )}
          {/* Axis Labels */}
          <text
            x={safeWidth - 14}
            y={Math.min(safeHeight - 12, Math.max(24, origin.y - 8))}
            textAnchor="end"
            stroke="#f8fafc"
            strokeWidth="3"
            style={{ paintOrder: 'stroke' }}
            className="text-xs font-mono font-bold fill-slate-600 select-none pointer-events-none"
          >
            +X{axisUnitSuffix}
          </text>
          <text
            x={Math.max(14, Math.min(safeWidth - 64, origin.x + 8))}
            y={48}
            stroke="#f8fafc"
            strokeWidth="3"
            style={{ paintOrder: 'stroke' }}
            className="text-xs font-mono font-bold fill-slate-600 select-none pointer-events-none"
          >
            +Y{axisUnitSuffix}
          </text>
        </>
      )}
      {labels}
    </g>
  );
};
