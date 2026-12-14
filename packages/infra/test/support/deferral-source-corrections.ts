// FG32-A §4a (D1197): reverses, replaces or reclassifies a source journal through the original
// journal channel's HTTP routes (draft → preview → confirm), which this task leaves unchanged.
import { expect } from "vitest";
import type { SourceLine } from "./deferral-schedule-seed.ts";
import type { Call } from "./fx-worker-api.ts";
import { idCounter, SEED_TODAY } from "./deferral-schedule-http.ts";

export type Correction = "reverse" | "replace" | "reclassify";
/** Draft, command and source-ref ids for correction journals, apart from every other test id. */
const ids = idCounter(7000);

const draftOf = (operation: Correction, originalId: string, lines: readonly SourceLine[]) => ({
  id: ids(),
  revision: 0,
  sourceRef: `FG32A-CORRECTION-${ids()}`,
  date: SEED_TODAY,
  memo: `FG32-A source ${operation}`,
  kind: "normal",
  operation,
  originalId,
  headerDimensions: {},
  lines: lines.map(({ account, debit = "", credit = "" }) => ({
    account,
    debit,
    credit,
    dimensions: {},
    suspense: null,
  })),
});

/** Corrects `originalId` in `company` and returns the journal ids the correction posted. */
export async function correctJournal(
  call: Call,
  company: string,
  operation: Correction,
  originalId: string,
  lines: readonly SourceLine[] = [],
): Promise<readonly string[]> {
  const draft = draftOf(operation, originalId, operation === "reverse" ? [] : lines);
  const saved = await call("POST", `/api/v1/journals/${operation}`, { company, draft });
  expect(saved.status, JSON.stringify(saved.body)).toBe(201);
  const { aiFilled: _, ...savedDraft } = saved.body as {
    id: string;
    revision: number;
    aiFilled: boolean;
  };
  const shown = await call("POST", "/api/v1/journals/preview", { company, draft: savedDraft });
  expect(shown.status, JSON.stringify(shown.body)).toBe(200);
  const confirmed = await call("POST", "/api/v1/journals/confirm", {
    company,
    draftId: savedDraft.id,
    revision: savedDraft.revision,
    fingerprint: (shown.body as { fingerprint: string }).fingerprint,
    idempotencyKey: ids(),
    confirmation: "POST",
  });
  expect(confirmed.status, JSON.stringify(confirmed.body)).toBe(200);
  return (confirmed.body as { journalIds: readonly string[] }).journalIds;
}
