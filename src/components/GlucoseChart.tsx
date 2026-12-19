import React, { useMemo, useState } from 'react';
import type { GlucosePoint, GlucoseUnit } from '../types/glucose';
import {
  buildSmoothChartPath,
  filterPointsByHours,
  formatGlucoseValue,
  type GlucosePredictionResult,
  PREDICTIVE_CHART_PROJECTION_MINUTES,
  unitLabel,
} from '../utils/glucoseHelpers';

interface GlucoseChartProps {
  points: GlucosePoint[];
  unit: GlucoseUnit;
  targetLowMgDl: number;
  targetHighMgDl: number;
  chartHours: number;
  lowThresholdMgDl?: number;
  highThresholdMgDl?: number;
  enablePredictiveAlarms?: boolean;
  nowLabel?: string;
  prediction?: GlucosePredictionResult;
}

export const GlucoseChart: React.FC<GlucoseChartProps> = ({
  points,
  unit,
  targetLowMgDl,
  targetHighMgDl,
  chartHours,
  lowThresholdMgDl,
  highThresholdMgDl,
  enablePredictiveAlarms = true,
  nowLabel = 'Teď',
  prediction,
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

  const showFutureZone = Boolean(enablePredictiveAlarms);
  const histPlotW = showFutureZone ? plotW * 0.85 : plotW;
  const futurePlotW = showFutureZone ? plotW - histPlotW : 0;
  const dividerX = padLeft + histPlotW;

  const visiblePoints = useMemo(
    () => filterPointsByHours(points, chartHours),
    [points, chartHours],
  );

  const predAvailable = Boolean(showFutureZone && visiblePoints.length >= 2 && prediction?.available);

  const { minMg, maxMg, yTicks } = useMemo(() => {
    const values = visiblePoints.map((p) => p.mgdl);
    values.push(targetLowMgDl, targetHighMgDl);

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);

    if (unit === 'mmol') {
      const floorCapMmol = rawMin < 2.0 * 18.0182 ? 1.0 : rawMin < 3.0 * 18.0182 ? 2.0 : 3.0;
      const minMmolRaw = Math.max(floorCapMmol, rawMin / 18.0182 - 0.15);
      const maxMmolRaw = rawMax / 18.0182 + 0.15;
      const candidates = [1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];
      let bestStep = 2.0;
      let bestMin = floorCapMmol;
      let bestTicks = 5;
      let bestExcess = Number.POSITIVE_INFINITY;
      let foundInRange = false;

      for (const candStep of candidates) {
        let candMin = Math.max(floorCapMmol, Math.floor(minMmolRaw / candStep) * candStep);
        if (minMmolRaw - candMin > candStep * 0.85 && candMin + 1.0 <= minMmolRaw) {
          candMin = Math.max(floorCapMmol, Math.floor(minMmolRaw));
        }
        const candTicks = Math.max(3, Math.ceil((maxMmolRaw - candMin) / candStep));
        const candMax = candMin + candTicks * candStep;
        const excess = candMax - maxMmolRaw;
        const inRange = candTicks >= 3 && candTicks <= 6;

        if ((inRange && !foundInRange) || (inRange === foundInRange && excess < bestExcess - 1e-6)) {
          foundInRange = inRange;
          bestExcess = excess;
          bestStep = candStep;
          bestMin = candMin;
          bestTicks = candTicks;
        }
      }

      const ticks: Array<{ mg: number; label: string }> = [];
      for (let i = 0; i <= bestTicks; i++) {
        const v = bestMin + i * bestStep;
        ticks.push({ mg: v * 18.0182, label: v.toFixed(1) });
      }
      return {
        minMg: bestMin * 18.0182,
        maxMg: (bestMin + bestTicks * bestStep) * 18.0182,
        yTicks: ticks,
      };
    }

    const floorCapMg = rawMin < 36.0 ? 20.0 : rawMin < 54.0 ? 36.0 : 54.0;
    const minMgRaw = Math.max(floorCapMg, rawMin - 4.0);
    const maxMgRaw = rawMax + 5.0;
    const candidatesMg = [20.0, 25.0, 30.0, 40.0, 50.0, 75.0, 100.0];
    let bestStepMg = 30.0;
    let bestMinMg = floorCapMg;
    let bestTicksMg = 5;
    let bestExcessMg = Number.POSITIVE_INFINITY;
    let foundInRangeMg = false;

    for (const candStep of candidatesMg) {
      let candMin = Math.max(floorCapMg, Math.floor(minMgRaw / candStep) * candStep);
      if (minMgRaw - candMin > candStep * 0.85 && candMin + 10.0 <= minMgRaw) {
        candMin = Math.max(floorCapMg, Math.floor(minMgRaw / 10.0) * 10.0);
      }
      const candTicks = Math.max(3, Math.ceil((maxMgRaw - candMin) / candStep));
      const candMax = candMin + candTicks * candStep;
      const excess = candMax - maxMgRaw;
      const inRange = candTicks >= 3 && candTicks <= 6;

      if ((inRange && !foundInRangeMg) || (inRange === foundInRangeMg && excess < bestExcessMg - 1e-6)) {
        foundInRangeMg = inRange;
        bestExcessMg = excess;
        bestStepMg = candStep;
        bestMinMg = candMin;
        bestTicksMg = candTicks;
      }
    }

    const ticks: Array<{ mg: number; label: string }> = [];
    for (let i = 0; i <= bestTicksMg; i++) {
      const v = bestMinMg + i * bestStepMg;
      ticks.push({ mg: v, label: String(Math.round(v)) });
    }
    return {
      minMg: bestMinMg,
      maxMg: bestMinMg + bestTicksMg * bestStepMg,
      yTicks: ticks,
    };
  }, [visiblePoints, unit, targetLowMgDl, targetHighMgDl]);

  const { windowStart, windowEnd } = useMemo(() => {
    const lastTs = visiblePoints.length > 0 ? visiblePoints[visiblePoints.length - 1].timestamp : Date.now();
    const end = Math.max(Date.now(), lastTs);
    return {
      windowStart: end - Math.max(1, Math.min(24, chartHours)) * 3600_000,
      windowEnd: end,
    };
  }, [visiblePoints, chartHours]);

  const unclampedYForMg = (mg: number) => {
    return padTop + plotH - ((mg - minMg) / Math.max(1, maxMg - minMg)) * plotH;
  };

  const yForMg = (mg: number) => {
    const clamped = Math.max(minMg, Math.min(maxMg, mg));
    return padTop + plotH - ((clamped - minMg) / Math.max(1, maxMg - minMg)) * plotH;
  };

  const xForTs = (ts: number) => {
    const ratio = (ts - windowStart) / Math.max(1, windowEnd - windowStart);
    return padLeft + Math.max(0, Math.min(1, ratio)) * histPlotW;
  };

  const xForFutureMin = (mins: number) => {
    const ratio = Math.max(0, Math.min(1, mins / PREDICTIVE_CHART_PROJECTION_MINUTES));
    return dividerX + ratio * futurePlotW;
  };

  const coords = useMemo(() => {
    return visiblePoints.map((p) => ({
      ...p,
      x: xForTs(p.timestamp),
      y: yForMg(p.mgdl),
    }));
  }, [visiblePoints, windowStart, windowEnd, histPlotW, minMg, maxMg]);

  const pathData = useMemo(() => {
    if (coords.length === 0) return '';
    const sorted = [...coords]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((pt) => ({ x: pt.x, y: pt.y, timestampMs: pt.timestamp }));
    return buildSmoothChartPath(sorted, histPlotW, padTop, padTop + plotH);
  }, [coords, histPlotW, padTop, plotH]);

  const predictionPath = useMemo(() => {
    if (!predAvailable || !prediction || prediction.curvePoints.length < 2 || coords.length === 0 || futurePlotW <= 4) {
      return '';
    }
    const sorted = [...coords].sort((a, b) => a.timestamp - b.timestamp);
    const last = sorted[sorted.length - 1];
    const screenPts = prediction.curvePoints.map((pt, idx) => ({
      x: idx === 0 ? last.x : xForFutureMin(pt.minutes),
      y: unclampedYForMg(idx === 0 ? last.mgdl : pt.mgdl),
    }));

    const yMinPlot = padTop;
    const yMaxPlot = padTop + plotH;
    const parts: string[] = [];
    let activeChain = false;
    let prevX = 0;
    let prevY = 0;

    for (let i = 1; i < screenPts.length; i++) {
      const p1 = screenPts[i - 1];
      const p2 = screenPts[i];
      let t0 = 0;
      let t1 = 1;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;

      if (Math.abs(dy) < 1e-6) {
        if (p1.y < yMinPlot || p1.y > yMaxPlot) {
          t1 = -1;
        }
      } else {
        const ta = (yMinPlot - p1.y) / dy;
        const tb = (yMaxPlot - p1.y) / dy;
        t0 = Math.max(t0, Math.min(ta, tb));
        t1 = Math.min(t1, Math.max(ta, tb));
      }

      if (t1 <= t0) {
        activeChain = false;
        continue;
      }

      const cx1 = p1.x + t0 * dx;
      const cy1 = p1.y + t0 * dy;
      const cx2 = p1.x + t1 * dx;
      const cy2 = p1.y + t1 * dy;

      if (!activeChain || Math.abs(cx1 - prevX) > 0.5 || Math.abs(cy1 - prevY) > 0.5) {
        parts.push(`M ${cx1.toFixed(2)} ${cy1.toFixed(2)}`);
      }
      parts.push(`L ${cx2.toFixed(2)} ${cy2.toFixed(2)}`);
      prevX = cx2;
      prevY = cy2;
      activeChain = t1 >= 1 - 1e-6;
    }

    return parts.join(' ');
  }, [predAvailable, prediction, coords, dividerX, futurePlotW, minMg, maxMg, padTop, plotH]);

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
      const x = xForTs(cur);
      const tooCloseToNow = showFutureZone && Math.abs(x - dividerX) < 44;
      markers.push({
        ts: cur,
        x,
        label: d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }),
        showLabel: idx % labelStepHours === 0 && !tooCloseToNow,
      });
      cur += 3600_000;
      idx += 1;
    }
    return markers;
  }, [windowStart, windowEnd, chartHours, histPlotW, showFutureZone, dividerX]);

  const targetLowY = yForMg(targetLowMgDl);
  const targetHighY = yForMg(targetHighMgDl);
  const highAlarmY =
    highThresholdMgDl !== undefined && highThresholdMgDl >= minMg && highThresholdMgDl <= maxMg
      ? Math.max(padTop, Math.min(padTop + plotH, unclampedYForMg(highThresholdMgDl)))
      : null;
  const lowAlarmY =
    lowThresholdMgDl !== undefined && lowThresholdMgDl >= minMg && lowThresholdMgDl <= maxMg
      ? Math.max(padTop, Math.min(padTop + plotH, unclampedYForMg(lowThresholdMgDl)))
      : null;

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
      <div className="flex items-center justify-end mb-2">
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
        {/* Future zone shading */}
        {showFutureZone && futurePlotW > 4 && (
          <rect
            x={dividerX}
            y={padTop}
            width={futurePlotW}
            height={plotH}
            fill="#2D5F8B"
            fillOpacity={0.05}
          />
        )}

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

        {/* Vertical hourly grid lines */}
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

        {/* "Teď" divider & future (+30 m / +1 h) markers */}
        {showFutureZone && futurePlotW > 4 && (
          <g>
            <line
              x1={dividerX}
              y1={padTop}
              x2={dividerX}
              y2={height - padBottom}
              stroke="#64748B"
              strokeWidth={1}
              strokeDasharray="4 3"
              strokeOpacity={0.75}
            />
            <text
              x={dividerX}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] font-mono font-semibold tabular-nums"
            >
              {nowLabel}
            </text>
            <line
              x1={xForFutureMin(30)}
              y1={padTop}
              x2={xForFutureMin(30)}
              y2={height - padBottom}
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            {futurePlotW >= 80 && (
              <text
                x={xForFutureMin(30) - 5}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                +30 m
              </text>
            )}
            <line
              x1={xForFutureMin(60)}
              y1={padTop}
              x2={xForFutureMin(60)}
              y2={height - padBottom}
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            <text
              x={width - padRight}
              y={height - 10}
              textAnchor="end"
              className="fill-slate-400 text-[11px] font-mono tabular-nums"
            >
              +1 h
            </text>
          </g>
        )}

        {/* Alarm threshold dashed lines */}
        {highAlarmY !== null && (
          <line
            x1={padLeft}
            y1={highAlarmY}
            x2={width - padRight}
            y2={highAlarmY}
            stroke="#D97706"
            strokeWidth={1}
            strokeDasharray="4 4"
            strokeOpacity={0.65}
          />
        )}
        {lowAlarmY !== null && (
          <line
            x1={padLeft}
            y1={lowAlarmY}
            x2={width - padRight}
            y2={lowAlarmY}
            stroke="#E11D48"
            strokeWidth={1}
            strokeDasharray="4 4"
            strokeOpacity={0.65}
          />
        )}

        {/* Glucose line */}
        <path
          d={pathData}
          fill="none"
          stroke="#0F172A"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dashed prediction curve */}
        {predictionPath && (
          <g pointerEvents="none">
            <path
              d={predictionPath}
              fill="none"
              stroke="#8B5CF6"
              strokeWidth={1.8}
              strokeDasharray="3 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Active crosshair dot */}
        {activePoint && (
          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r={4.5}
            fill="#0284C7"
            stroke="#FFFFFF"
            strokeWidth={1.75}
            pointerEvents="none"
          />
        )}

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
