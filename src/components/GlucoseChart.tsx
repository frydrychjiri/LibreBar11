import React, { useMemo, useState } from 'react';
import type { GlucosePoint, GlucoseUnit } from '../types/glucose';
import { filterPointsByHours, formatGlucoseValue, unitLabel } from '../utils/glucoseHelpers';

interface GlucoseChartProps {
  points: GlucosePoint[];
  unit: GlucoseUnit;
  targetLowMgDl: number;
  targetHighMgDl: number;
  chartHours: number;
  lowThresholdMgDl?: number;
  highThresholdMgDl?: number;
}

export const GlucoseChart: React.FC<GlucoseChartProps> = ({
  points,
  unit,
  targetLowMgDl,
  targetHighMgDl,
  chartHours,
  lowThresholdMgDl,
  highThresholdMgDl,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 880;
  const height = 270;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const visiblePoints = useMemo(
    () => filterPointsByHours(points, chartHours),
    [points, chartHours],
  );

  const { minMg, maxMg, yTicks } = useMemo(() => {
    const values = visiblePoints.map((p) => p.mgdl);
    values.push(targetLowMgDl, targetHighMgDl);
    if (lowThresholdMgDl !== undefined) values.push(lowThresholdMgDl);
    if (highThresholdMgDl !== undefined) values.push(highThresholdMgDl);

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);

    if (unit === 'mmol') {
      const dataMinMmol = rawMin / 18.0182;
      const dataMaxMmol = rawMax / 18.0182;
      const roughSpan = Math.max(4.0, dataMaxMmol - dataMinMmol);
      const step = roughSpan > 16 ? 4.0 : roughSpan > 11 ? 3.0 : roughSpan > 7 ? 2.0 : roughSpan > 4.5 ? 1.5 : 1.0;

      const minMmol = Math.max(1.0, Math.floor((dataMinMmol - 0.25) / step) * step);
      let maxMmol = Math.ceil((dataMaxMmol + 0.25) / step) * step;
      while (maxMmol < dataMaxMmol + 0.15) {
        maxMmol += step;
      }
      while (maxMmol - minMmol < step * 3) {
        maxMmol += step;
      }

      const tickCount = Math.max(2, Math.round((maxMmol - minMmol) / step));
      const adjustedMaxMmol = minMmol + tickCount * step;

      const ticks: Array<{ mg: number; label: string }> = [];
      for (let i = 0; i <= tickCount; i++) {
        const v = minMmol + i * step;
        ticks.push({ mg: v * 18.0182, label: v.toFixed(1) });
      }
      return {
        minMg: minMmol * 18.0182,
        maxMg: adjustedMaxMmol * 18.0182,
        yTicks: ticks,
      };
    }

    const roughSpanMg = Math.max(80, rawMax - rawMin);
    const stepMg = roughSpanMg > 300 ? 75 : roughSpanMg > 200 ? 50 : roughSpanMg > 130 ? 40 : 25;

    const minRound = Math.max(20, Math.floor((rawMin - 5) / stepMg) * stepMg);
    let maxRound = Math.ceil((rawMax + 6) / stepMg) * stepMg;
    while (maxRound < rawMax + 3) {
      maxRound += stepMg;
    }
    while (maxRound - minRound < stepMg * 3) {
      maxRound += stepMg;
    }

    const tickCount = Math.max(2, Math.round((maxRound - minRound) / stepMg));
    const adjustedMaxMg = minRound + tickCount * stepMg;

    const ticks: Array<{ mg: number; label: string }> = [];
    for (let i = 0; i <= tickCount; i++) {
      const v = minRound + i * stepMg;
      ticks.push({ mg: v, label: String(v) });
    }
    return { minMg: minRound, maxMg: adjustedMaxMg, yTicks: ticks };
  }, [visiblePoints, unit, targetLowMgDl, targetHighMgDl, lowThresholdMgDl, highThresholdMgDl]);

  const { windowStart, windowEnd } = useMemo(() => {
    const lastTs = visiblePoints.length > 0 ? visiblePoints[visiblePoints.length - 1].timestamp : Date.now();
    const end = Math.max(Date.now(), lastTs);
    return {
      windowStart: end - Math.max(1, Math.min(24, chartHours)) * 3600_000,
      windowEnd: end,
    };
  }, [visiblePoints, chartHours]);

  const yForMg = (mg: number) => {
    const clamped = Math.max(minMg, Math.min(maxMg, mg));
    return padTop + plotH - ((clamped - minMg) / Math.max(1, maxMg - minMg)) * plotH;
  };

  const xForTs = (ts: number) => {
    const ratio = (ts - windowStart) / Math.max(1, windowEnd - windowStart);
    return padLeft + Math.max(0, Math.min(1, ratio)) * plotW;
  };

  const coords = useMemo(() => {
    return visiblePoints.map((p) => ({
      ...p,
      x: xForTs(p.timestamp),
      y: yForMg(p.mgdl),
    }));
  }, [visiblePoints, windowStart, windowEnd, minMg, maxMg]);

  const pathData = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  }, [coords]);

  const hourlyMarkers = useMemo(() => {
    const markers: Array<{ ts: number; x: number; label: string; showLabel: boolean }> = [];
    const startDate = new Date(windowStart);
    startDate.setMinutes(0, 0, 0);
    if (startDate.getTime() < windowStart) {
      startDate.setHours(startDate.getHours() + 1);
    }

    const labelStepHours = chartHours <= 7 ? 1 : chartHours <= 14 ? 2 : 3;
    let cur = startDate.getTime();
    let idx = 0;
    while (cur <= windowEnd) {
      const d = new Date(cur);
      markers.push({
        ts: cur,
        x: xForTs(cur),
        label: d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }),
        showLabel: idx % labelStepHours === 0,
      });
      cur += 3600_000;
      idx += 1;
    }
    return markers;
  }, [windowStart, windowEnd, chartHours]);

  const targetLowY = yForMg(targetLowMgDl);
  const targetHighY = yForMg(targetHighMgDl);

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

  if (visiblePoints.length === 0) {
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
          <span>{chartHours}hodinový trend</span>
          <span aria-hidden="true">·</span>
          <span>
            Cílové rozmezí {formatGlucoseValue(targetLowMgDl, unit)}–{formatGlucoseValue(targetHighMgDl, unit)}{' '}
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
        aria-label={`${chartHours}hodinový graf vývoje glykémie`}
      >
        {/* Target range band */}
        <rect
          x={padLeft}
          y={targetHighY}
          width={plotW}
          height={Math.max(2, targetLowY - targetHighY)}
          fill="#10B981"
          fillOpacity={0.09}
        />

        {/* Horizontal grid lines & dynamic Y axis labels */}
        {yTicks.map((tick) => {
          const y = yForMg(tick.mg);
          return (
            <g key={tick.label}>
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
                {tick.label}
              </text>
            </g>
          );
        })}

        {/* Vertical hourly grid lines & baseline hourly dots */}
        {hourlyMarkers.map((m) => (
          <g key={m.ts}>
            <line
              x1={m.x}
              y1={padTop}
              x2={m.x}
              y2={height - padBottom}
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            <circle
              cx={m.x}
              cy={height - padBottom}
              r={2.4}
              fill="#94A3B8"
            />
            {m.showLabel && (
              <text
                x={m.x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {m.label}
              </text>
            )}
          </g>
        ))}

        {/* Target range dashed boundary lines */}
        <line
          x1={padLeft}
          y1={targetHighY}
          x2={width - padRight}
          y2={targetHighY}
          stroke="#D97706"
          strokeWidth={1}
          strokeDasharray="4 4"
          strokeOpacity={0.65}
        />
        <line
          x1={padLeft}
          y1={targetLowY}
          x2={width - padRight}
          y2={targetLowY}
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
            pt.mgdl < targetLowMgDl
              ? '#E11D48'
              : pt.mgdl > targetHighMgDl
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
