import React, { useMemo, useState } from 'react';
import type { GlucosePoint, GlucoseUnit } from '../types/glucose';
import { formatGlucoseValue, mgdlToMmol, unitLabel } from '../utils/glucoseHelpers';

interface GlucoseChartProps {
  points: GlucosePoint[];
  unit: GlucoseUnit;
  lowThresholdMgDl: number;
  highThresholdMgDl: number;
}

export const GlucoseChart: React.FC<GlucoseChartProps> = ({
  points,
  unit,
  lowThresholdMgDl,
  highThresholdMgDl,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 880;
  const height = 270;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;

  const minMg = 40;
  const maxMg = 290;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yForMg = (mg: number) => {
    const clamped = Math.max(minMg, Math.min(maxMg, mg));
    return padTop + plotH - ((clamped - minMg) / (maxMg - minMg)) * plotH;
  };

  const xForIndex = (idx: number, total: number) => {
    if (total <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (total - 1)) * plotW;
  };

  const coords = useMemo(() => {
    return points.map((p, idx) => ({
      ...p,
      x: xForIndex(idx, points.length),
      y: yForMg(p.mgdl),
    }));
  }, [points]);

  const pathData = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  }, [coords]);

  const yTicksMg = unit === 'mmol' ? [54, 70, 108, 144, 180, 250] : [55, 70, 110, 145, 180, 250];
  const lowY = yForMg(lowThresholdMgDl);
  const highY = yForMg(highThresholdMgDl);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (coords.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let nearestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        nearestIdx = i;
      }
    }
    setHoverIndex(nearestIdx);
  };

  const activePoint = hoverIndex !== null ? coords[hoverIndex] : null;

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

  const xLabelIndices = useMemo(() => {
    if (coords.length < 2) return [];
    const step = Math.max(1, Math.floor((coords.length - 1) / 5));
    const indices: number[] = [];
    for (let i = 0; i < coords.length; i += step) {
      indices.push(i);
    }
    if (indices[indices.length - 1] !== coords.length - 1) {
      indices.push(coords.length - 1);
    }
    return indices;
  }, [coords]);

  if (points.length === 0) {
    return (
      <div className="h-[270px] flex items-center justify-center border border-slate-200 rounded-lg bg-slate-50 text-sm text-slate-500">
        Žádná data pro vykreslení křivky glykémie.
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>12hodinový trend</span>
          <span aria-hidden="true">·</span>
          <span>
            Cílové pásmo {formatGlucoseValue(lowThresholdMgDl, unit)}–{formatGlucoseValue(highThresholdMgDl, unit)}{' '}
            {unitLabel(unit)}
          </span>
        </div>
        <div className="h-5 flex items-center text-xs font-mono tabular-nums text-slate-700">
          {activePoint ? (
            <span>
              {formatTime(activePoint.timestamp)} ·{' '}
              <strong className="text-slate-900">
                {formatGlucoseValue(activePoint.mgdl, unit)} {unitLabel(unit)}
              </strong>
            </span>
          ) : (
            <span className="text-slate-400">Najeďte myší na křivku pro odečet hodnoty</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none cursor-crosshair overflow-visible"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIndex(null)}
        role="img"
        aria-label="12hodinový graf vývoje glykémie"
      >
        {/* Target range band */}
        <rect
          x={padLeft}
          y={highY}
          width={plotW}
          height={Math.max(2, lowY - highY)}
          fill="#10B981"
          fillOpacity={0.09}
        />

        {/* Horizontal grid lines & Y axis labels */}
        {yTicksMg.map((mg) => {
          const y = yForMg(mg);
          const label = unit === 'mmol' ? mgdlToMmol(mg).toFixed(1) : String(mg);
          return (
            <g key={mg}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Threshold dashed lines */}
        <line
          x1={padLeft}
          y1={highY}
          x2={width - padRight}
          y2={highY}
          stroke="#D97706"
          strokeWidth={1}
          strokeDasharray="4 4"
          strokeOpacity={0.65}
        />
        <line
          x1={padLeft}
          y1={lowY}
          x2={width - padRight}
          y2={lowY}
          stroke="#E11D48"
          strokeWidth={1}
          strokeDasharray="4 4"
          strokeOpacity={0.65}
        />

        {/* Glucose line */}
        <path
          d={pathData}
          fill="none"
          stroke="#0F172A"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Point markers */}
        {coords.map((pt, i) => {
          const color =
            pt.mgdl < lowThresholdMgDl
              ? '#E11D48'
              : pt.mgdl > highThresholdMgDl
                ? '#D97706'
                : '#059669';
          const isLast = i === coords.length - 1;
          const isHovered = hoverIndex === i;
          return (
            <circle
              key={`${pt.timestamp}-${i}`}
              cx={pt.x}
              cy={pt.y}
              r={isHovered ? 5 : isLast ? 4 : 2.3}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={isHovered || isLast ? 1.75 : 0.75}
            />
          );
        })}

        {/* X axis timestamps */}
        {xLabelIndices.map((idx) => {
          const pt = coords[idx];
          return (
            <text
              key={idx}
              x={pt.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-400 text-[11px] font-mono tabular-nums"
            >
              {formatTime(pt.timestamp)}
            </text>
          );
        })}

        {/* Active crosshair */}
        {activePoint && (
          <g pointerEvents="none">
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={height - padBottom}
              stroke="#0284C7"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
