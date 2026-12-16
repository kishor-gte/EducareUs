export type CellStatus =
  | 'AVAILABLE'
  | 'NOT_AVAILABLE'
  | 'NOT_APPLICABLE'
  | 'NOT_COMPARABLE'
  | 'AWAITING_VERIFICATION'
  | 'UNAVAILABLE';

export type CellHighlight =
  | 'LOWER_FEE'
  | 'SHORTER_DURATION'
  | 'HIGHER_PLACEMENT'
  | 'MORE_COMPETITIVE_RANK';

export interface ComparisonCell {
  display: string;
  status: CellStatus;
  numericValue?: number | null;
  comparableGroupKey?: string | null;
  highlight?: CellHighlight | null;
  highlightReason?: string | null;
  sourceUrl?: string | null;
  note?: string | null;
}

export interface ComparisonRow {
  key: string;
  label: string;
  hint?: string;
  cells: ComparisonCell[];
  isIdentical: boolean;
  hasDifference: boolean;
}

export interface ComparisonSection {
  id: string;
  title: string;
  description?: string;
  rows: ComparisonRow[];
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

export function formatInr(val?: number | string | null): string | null {
  if (val === undefined || val === null) return null;
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  return `₹${n.toLocaleString('en-IN')}`;
}

export function buildComparisonRow(
  key: string,
  label: string,
  cells: ComparisonCell[],
  options?: {
    hint?: string;
    highlightMode?: CellHighlight;
    highlightReason?: string;
  },
): ComparisonRow {
  const resultCells = cells.map((c) => ({ ...c }));

  // Neutral comparability highlighting only when >=2 available cells share a strict comparableGroupKey
  if (options?.highlightMode) {
    const comparable = resultCells
      .map((cell, idx) => ({ cell, idx }))
      .filter(
        ({ cell }) =>
          cell.status === 'AVAILABLE' &&
          typeof cell.numericValue === 'number' &&
          !Number.isNaN(cell.numericValue),
      );

    if (comparable.length >= 2) {
      const groupKeys = new Set(
        comparable.map(({ cell }) => cell.comparableGroupKey ?? 'DEFAULT'),
      );
      if (groupKeys.size === 1) {
        const nums = comparable.map(({ cell }) => cell.numericValue as number);
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        if (min < max) {
          const target =
            options.highlightMode === 'HIGHER_PLACEMENT' ? max : min;
          for (const { cell } of comparable) {
            if (cell.numericValue === target) {
              cell.highlight = options.highlightMode;
              cell.highlightReason = options.highlightReason ?? null;
            }
          }
        }
      }
    }
  }

  const normalized = resultCells.map((c) =>
    c.status === 'AVAILABLE'
      ? `AVAIL::${c.comparableGroupKey ?? ''}::${c.display.trim().toLowerCase()}`
      : `STATUS::${c.status}::${c.display.trim().toLowerCase()}`,
  );
  const distinct = new Set(normalized);
  const allAvailable = resultCells.every((c) => c.status === 'AVAILABLE');
  const isIdentical = allAvailable && distinct.size === 1;
  const hasDifference = distinct.size > 1 || !allAvailable;

  return {
    key,
    label,
    hint: options?.hint,
    cells: resultCells,
    isIdentical,
    hasDifference,
  };
}
