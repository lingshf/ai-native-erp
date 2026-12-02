import type { JournalDraftDto } from "@erp/core/contracts/journals";

/**
 * AI-02 (D835, D850): one in-memory hand-off from the command bar to a target page. Taken once and
 * then cleared; never written to localStorage, sessionStorage or the address, so a reload drops it.
 */
export type AiHandoff = { company: string; page: "journals"; draft: JournalDraftDto };

let pending: AiHandoff | null = null;
const listeners = new Set<() => void>();

export function offerAiHandoff(value: AiHandoff) {
  pending = value;
  for (const listener of [...listeners]) listener();
}

/** Returns and clears the pending hand-off for `page` when `accept` takes it; otherwise null. */
export function takeAiHandoff(page: AiHandoff["page"], accept: (value: AiHandoff) => boolean) {
  const value = pending;
  if (!value || value.page !== page || !accept(value)) return null;
  pending = null;
  return value;
}

/** Calls `listener` on every later offer; returns the unsubscribe function. */
export function watchAiHandoff(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
