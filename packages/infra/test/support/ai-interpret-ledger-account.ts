// AI-25 `ledgerAccount` (D1088) interpretation tests: account 1403 (a non-built-in asset) in company
// AI, its page snapshot read from the ledger route and the interpret body built from that snapshot.
import { DimensionService } from "@erp/core/application";
import { expect } from "vitest";
import type { aiHttpFixture } from "./ai-http.ts";
import { httpCall, postStep } from "./textbook-http.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
type Line = { account: string; debit: string; credit: string; dimensions?: Record<string, string> };

export const LEDGER_ACCOUNT = "1403";
export const LEDGER_MONTH = "2026-02";

const entry = (id: string, date: string, debit: Line, credit: Line) => ({
  id,
  date,
  description: `Synthetic memo ${id}`,
  kind: "normal" as const,
  lines: [debit, credit],
});
const dr = (account: string, amount: string, dimensions?: Record<string, string>) => ({
  account,
  debit: amount,
  credit: "0",
  ...(dimensions ? { dimensions } : {}),
});
const cr = (account: string, amount: string) => ({ account, debit: "0", credit: amount });

/** Posts `id` on `date`: Dr `debit`, Cr `credit` for `amount`, source ref `SRC-<id>`. */
export async function postLedgerEntry(
  fixture: Fixture,
  id: string,
  date: string,
  [debit, credit, amount]: readonly [string, string, string],
  dimensions?: Record<string, string>,
) {
  const step = entry(id, date, dr(debit, amount, dimensions), cr(credit, amount));
  await postStep(httpCall(fixture.base), "AI", step, `SRC-${id}`);
}

/** January buys 500 of materials; February buys 200 more and issues 120 to cost of sales. */
export async function postMaterials(fixture: Fixture) {
  await postLedgerEntry(fixture, "JAN", "2026-01-10", ["1403", "2211", "500.00"]);
  await postLedgerEntry(fixture, "FEB1", "2026-02-03", ["1403", "2211", "200.00"]);
  await postLedgerEntry(fixture, "FEB2", "2026-02-20", ["5401", "1403", "120.00"]);
}

/** Adds dimension DEPT with value OPS1 to company AI. */
export async function saveDepartment(fixture: Fixture) {
  const dimensions = new DimensionService(fixture.store),
    base = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  await dimensions.save("AI", { ...base, kind: "dimension", code: "DEPT", name: "Department" });
  await dimensions.save("AI", {
    ...base,
    kind: "value",
    dimension: "DEPT",
    code: "OPS1",
    name: "Ops",
  });
}

/** The ledger page's own snapshot, as the web page pins it. */
export async function pinLedger(fixture: Fixture, filter = "") {
  const url = `/api/v1/ledger?company=AI&account=${LEDGER_ACCOUNT}&month=${LEDGER_MONTH}&limit=500&stage=adjusted${filter}`;
  const page = await httpCall(fixture.base)("GET", url);
  return { watermark: page.watermark as number, accountRevision: page.accountRevision as number };
}

export const ledgerAccountBody = (
  snapshot: { watermark: number; accountRevision: number },
  scope: object = {},
  overrides: object = {},
) => ({
  company: "AI",
  month: LEDGER_MONTH,
  scope: {
    kind: "ledgerAccount",
    account: LEDGER_ACCOUNT,
    stage: "adjusted",
    ...snapshot,
    ...scope,
  },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** The February context for account 1403 after `postMaterials`. */
export const februaryContext = {
  scope: "ledgerAccount",
  teaching: true,
  language: "zh",
  account: { code: "1403", name: "原材料 / Raw materials", category: "ASSET" },
  month: "2026-02",
  stage: "adjusted",
  currency: "CNY",
  opening: "500.00",
  debit: "200.00",
  credit: "120.00",
  closing: "580.00",
  total: 2,
  filtered: false,
  excerpt: [
    { date: "2026-02-03", debit: "200.00", credit: "0.00", balance: "700.00" },
    { date: "2026-02-20", debit: "0.00", credit: "120.00", balance: "580.00" },
  ],
};

/** Asserts no source ref, memo, company name, dimension or journal id reached the AI. */
export function expectHidden(context: unknown, extra: readonly string[] = []) {
  const wire = JSON.stringify(context);
  for (const hidden of ["SRC-", "Synthetic", "memo", "entryId", "lineNo", "sourceRef", ...extra])
    expect(wire).not.toContain(hidden);
}
