import { type LineDraft, type Failure, blankLine } from "./order-draft.ts";
import { MAX_ORDER_LINES, type LineField } from "./order-entry-fields.tsx";

// Pure line edits shared by every entry form whose draft has order lines (orders, quotes).
export const withLineValue = (
  lines: readonly LineDraft[],
  index: number,
  field: LineField,
  value: string,
) => lines.map((line, i) => (i === index ? { ...line, [field]: value } : line));

/** One more blank line with the first unused "L<n>" id, or the same lines at the limit. */
export function withAddedLine(lines: readonly LineDraft[]) {
  if (lines.length >= MAX_ORDER_LINES) return [...lines];
  const used = new Set(lines.map((line) => line.lineId));
  let n = lines.length + 1;
  while (used.has(`L${n}`)) n += 1;
  return [...lines, blankLine(n)];
}

export const withoutLine = (lines: readonly LineDraft[], lineId: string) =>
  lines.filter((line) => line.lineId !== lineId);

/** The failure without the removed line's issues, so they cannot point at a missing line. */
export const withoutLineIssues = (failure: Failure | null, lineId: string) =>
  failure && {
    ...failure,
    issues: failure.issues.filter(
      (issue) => issue.path !== `line:${lineId}` && !issue.path.startsWith(`line:${lineId}.`),
    ),
  };
