'use client';

import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import type {
  ForecastRange,
  HistoricalCutoffPoint,
} from '@/services/predictors.service';

interface CutoffTrendChartProps {
  institutionName: string;
  historicalCutoffs: HistoricalCutoffPoint[];
  forecastRange: ForecastRange | null;
  studentRank?: number | null;
  studentScore?: number | null;
  studentPercentile?: number | null;
}

export function CutoffTrendChart({
  institutionName,
  historicalCutoffs,
  forecastRange,
  studentRank,
  studentScore,
  studentPercentile,
}: CutoffTrendChartProps) {
  const sorted = [...historicalCutoffs].sort((a, b) => a.year - b.year);
  const useRank = sorted.some((h) => h.closingRank !== null);
  const usePercentile = !useRank && sorted.some((h) => h.percentile !== null);

  const studentRefValue = useRank
    ? studentRank ?? null
    : usePercentile
      ? studentPercentile ?? null
      : studentScore ?? null;

  const numericValues: number[] = [];
  for (const h of sorted) {
    if (useRank) {
      if (h.openingRank !== null) numericValues.push(h.openingRank);
      if (h.closingRank !== null) numericValues.push(h.closingRank);
    } else if (usePercentile) {
      if (h.percentile !== null) numericValues.push(h.percentile);
    } else {
      if (h.openingScore !== null) numericValues.push(h.openingScore);
      if (h.closingScore !== null) numericValues.push(h.closingScore);
    }
  }
  if (studentRefValue !== null) numericValues.push(studentRefValue);
  if (forecastRange) {
    numericValues.push(
      forecastRange.optimisticValue,
      forecastRange.conservativeValue,
    );
  }

  const minVal = numericValues.length > 0 ? Math.min(...numericValues) : 0;
  const maxVal = numericValues.length > 0 ? Math.max(...numericValues) : 100;
  const span = Math.max(maxVal - minVal, 1);

  // Chart dimensions
  const width = 520;
  const height = 180;
  const padX = 48;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const totalColumns = sorted.length + (forecastRange ? 1 : 0);
  const getX = (idx: number) =>
    totalColumns <= 1
      ? padX + plotW / 2
      : padX + (idx / (totalColumns - 1)) * plotW;

  const getY = (val: number) =>
    padY + plotH - ((val - minVal) / span) * plotH;

  const metricLabel = useRank
    ? 'Rank (Lower is better)'
    : usePercentile
      ? 'Percentile (%ile)'
      : 'Score / Marks';

  return (
    <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[var(--color-text)]">
            Historical Cutoff Trend — {institutionName}
          </p>
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Metric: {metricLabel} • Missing years are omitted, never fabricated.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
            Official Historical
          </span>
          {forecastRange && (
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[var(--color-warning)]" />
              Predicted ({forecastRange.targetYear})
            </span>
          )}
          {studentRefValue !== null && (
            <span className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3 bg-[var(--color-secondary)]" />
              Your {useRank ? 'Rank' : usePercentile ? '%ile' : 'Score'} (
              {studentRefValue.toLocaleString('en-IN')})
            </span>
          )}
        </div>
      </div>

      {sorted.length > 0 && numericValues.length > 0 ? (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[340px] max-h-[200px]"
            role="img"
            aria-label={`Cutoff trend chart for ${institutionName}`}
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((t) => {
              const y = padY + plotH * (1 - t);
              const val = Math.round(minVal + span * t);
              return (
                <g key={t}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padX - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                  >
                    {val.toLocaleString('en-IN')}
                  </text>
                </g>
              );
            })}

            {/* Student reference line */}
            {studentRefValue !== null && (
              <line
                x1={padX}
                y1={getY(studentRefValue)}
                x2={width - padX}
                y2={getY(studentRefValue)}
                stroke="#0d9488"
                strokeWidth="1.75"
                strokeDasharray="5 4"
              />
            )}

            {/* Historical closing line */}
            {sorted.length > 1 && (
              <polyline
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2"
                points={sorted
                  .map((h, i) => {
                    const v = useRank
                      ? h.closingRank
                      : usePercentile
                        ? h.percentile
                        : h.closingScore;
                    return v !== null ? `${getX(i)},${getY(v)}` : null;
                  })
                  .filter(Boolean)
                  .join(' ')}
              />
            )}

            {/* Historical points */}
            {sorted.map((h, i) => {
              const x = getX(i);
              const closing = useRank
                ? h.closingRank
                : usePercentile
                  ? h.percentile
                  : h.closingScore;
              const opening = useRank ? h.openingRank : h.openingScore;
              return (
                <g key={`${h.year}-${i}`}>
                  {opening !== null && closing !== null && (
                    <line
                      x1={x}
                      y1={getY(opening)}
                      x2={x}
                      y2={getY(closing)}
                      stroke="#a5b4fc"
                      strokeWidth="3"
                    />
                  )}
                  {closing !== null && (
                    <circle
                      cx={x}
                      cy={getY(closing)}
                      r="4.5"
                      fill="#4f46e5"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  )}
                  <text
                    x={x}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#0f172a"
                    fontWeight="600"
                  >
                    {h.year}
                  </text>
                </g>
              );
            })}

            {/* Forecast band */}
            {forecastRange && (
              <g>
                {(() => {
                  const fx = getX(sorted.length);
                  const yOpt = getY(forecastRange.optimisticValue);
                  const yCons = getY(forecastRange.conservativeValue);
                  const yExp = getY(forecastRange.expectedValue);
                  return (
                    <>
                      <line
                        x1={fx}
                        y1={Math.min(yOpt, yCons)}
                        x2={fx}
                        y2={Math.max(yOpt, yCons)}
                        stroke="#f59e0b"
                        strokeWidth="6"
                        strokeLinecap="round"
                        opacity="0.45"
                      />
                      <circle
                        cx={fx}
                        cy={yExp}
                        r="4.5"
                        fill="#d97706"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x={fx}
                        y={height - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#b45309"
                        fontWeight="600"
                      >
                        {forecastRange.targetYear}*
                      </text>
                    </>
                  );
                })()}
              </g>
            )}
          </svg>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] py-2">
          <Info className="h-4 w-4 shrink-0" />
          <span>No multi-year numeric cutoff points available to plot.</span>
        </div>
      )}

      {/* Tabular breakdown */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
              <th className="py-1.5 pr-3 font-medium">Year</th>
              <th className="py-1.5 pr-3 font-medium">Round</th>
              <th className="py-1.5 pr-3 font-medium">Opening</th>
              <th className="py-1.5 pr-3 font-medium">Closing</th>
              <th className="py-1.5 pr-3 font-medium">Status</th>
              <th className="py-1.5 font-medium">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {sorted.map((h, i) => (
              <tr key={`${h.year}-${i}`}>
                <td className="py-1.5 pr-3 font-medium text-[var(--color-text)]">
                  {h.year}
                </td>
                <td className="py-1.5 pr-3 text-[var(--color-text-secondary)]">
                  {h.round ?? 'Final / Published'}
                </td>
                <td className="py-1.5 pr-3 text-[var(--color-text)]">
                  {h.openingRank !== null
                    ? `Rank ${h.openingRank.toLocaleString('en-IN')}`
                    : h.openingScore !== null
                      ? h.openingScore
                      : '—'}
                </td>
                <td className="py-1.5 pr-3 font-medium text-[var(--color-text)]">
                  {h.closingRank !== null
                    ? `Rank ${h.closingRank.toLocaleString('en-IN')}`
                    : h.percentile !== null
                      ? `${h.percentile}%ile`
                      : h.closingScore !== null
                        ? h.closingScore
                        : '—'}
                </td>
                <td className="py-1.5 pr-3">
                  <span
                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      h.isOfficial
                        ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {h.isOfficial ? 'Official' : 'Supplementary'}
                  </span>
                </td>
                <td className="py-1.5">
                  {h.sourceUrl ? (
                    <a
                      href={h.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
            {forecastRange && (
              <tr className="bg-[var(--color-warning-soft)]/50">
                <td className="py-1.5 pr-3 font-medium text-[var(--color-warning)]">
                  {forecastRange.targetYear} (Pred.)
                </td>
                <td className="py-1.5 pr-3 text-[var(--color-text-secondary)]">
                  Projected Range
                </td>
                <td className="py-1.5 pr-3 text-[var(--color-text)]">
                  {forecastRange.optimisticValue.toLocaleString('en-IN')}
                </td>
                <td className="py-1.5 pr-3 font-medium text-[var(--color-text)]">
                  {forecastRange.expectedValue.toLocaleString('en-IN')} (range{' '}
                  {forecastRange.conservativeValue.toLocaleString('en-IN')}–
                  {forecastRange.optimisticValue.toLocaleString('en-IN')})
                </td>
                <td className="py-1.5 pr-3">
                  <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-[var(--color-warning-soft)] text-[var(--color-warning)]">
                    Predicted
                  </span>
                </td>
                <td className="py-1.5 text-[11px] text-[var(--color-text-secondary)]">
                  Model Projection
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
