// AI-09 (D867): the period close checklist, computed from `closeState` with fixed rules and no AI.
// Each blocker is one row with its count and the page that resolves it; links never come from AI.

/** A path with its query string; AI-05's home list and this checklist build links the same way. */
export function insightHref(path: string, params: Record<string, string>): string {
  return `${path}?${new URLSearchParams(params)}`;
}

/** The close blockers' counts; `earliestPrior` is the earliest month counted in `priorPeriods`. */
export interface CloseChecklistState {
  readonly priorPeriods: number;
  readonly drafts: number;
  readonly queue: number;
  readonly earliestPrior: string | null;
}
export type CloseChecklistKey = "priorPeriods" | "drafts" | "queue";
export interface CloseChecklistItem {
  readonly key: CloseChecklistKey;
  readonly count: number;
  /** Only on `priorPeriods`: the month its link opens. */
  readonly earliestPrior?: string;
  readonly href: string;
}

/** The fixed order: earlier periods first, then journal drafts, then the transfer queue. */
export const closeChecklistOrder: readonly CloseChecklistKey[] = [
  "priorPeriods",
  "drafts",
  "queue",
];

function checklistItem(
  key: CloseChecklistKey,
  state: CloseChecklistState,
  company: string,
): CloseChecklistItem {
  const count = state[key];
  if (key === "drafts") return { key, count, href: insightHref("/journals", { company }) };
  if (key === "queue")
    return { key, count, href: insightHref("/events", { company, view: "queue" }) };
  const month = state.earliestPrior;
  if (month === null) throw new TypeError("priorPeriods counted without its earliest month");
  return {
    key,
    count,
    earliestPrior: month,
    href: insightHref("/period-close", { company, month }),
  };
}

/** The rows whose count is above zero, in `closeChecklistOrder`. */
export function closeChecklist(state: CloseChecklistState, company: string): CloseChecklistItem[] {
  return closeChecklistOrder
    .filter((key) => state[key] > 0)
    .map((key) => checklistItem(key, state, company));
}
