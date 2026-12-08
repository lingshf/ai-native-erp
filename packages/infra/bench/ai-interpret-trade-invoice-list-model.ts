// AI-18 bench fixture rules (see ai-interpret-trade-invoice-list.ts for the bench) and the
// `tradeInvoiceList` context those rules give, computed without the code under test.
import type { TradeInvoiceListContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import { fixtureGross } from "../test/support/trade-invoice-list-fixture.ts";

export const INVOICES = 10_000;
const SCALE = 2;
const DAY_MS = 86_400_000;

export const partyOf = (n: number) =>
  n % 100 === 0 ? "P01" : `P${String(2 + (n % 49)).padStart(2, "0")}`;
export const sideOf = (n: number): "AP" | "AR" => (n % 2 ? "AP" : "AR");
export const dateOf = (n: number) =>
  n <= 50
    ? "2025-12-15"
    : new Date(Date.UTC(2026, 0, 1 + ((n - 51) % 334))).toISOString().slice(0, 10);
export const dueOf = (n: number) =>
  new Date(Date.parse(`${dateOf(n)}T00:00:00Z`) + 30 * DAY_MS).toISOString().slice(0, 10);
const states = ["settled", "open", "open", "cancelled"] as const;
export const stateOf = (n: number) => {
  const s = (Math.floor(n / 2) + Math.floor(n / 100)) % 4;
  const gross = fixtureGross(n);
  return { status: states[s], remaining: s === 1 ? gross : s === 2 ? Math.floor(gross / 2) : 0 };
};
export const parties = Array.from(
  { length: 50 },
  (_, index) => `P${String(index + 1).padStart(2, "0")}`,
);

export type Filter = { party?: string; side?: "AP" | "AR"; from?: string; to?: string };
export const scenarios: readonly { name: string; filter: Filter }[] = [
  { name: "(a) unfiltered", filter: {} },
  { name: "(b) party=P01", filter: { party: "P01" } },
  { name: "(c) side=AR", filter: { side: "AR" } },
  { name: "(d) December 2025 accounting dates", filter: { from: "2025-12-01", to: "2025-12-31" } },
];
const matches = (n: number, { party, side, from, to }: Filter) =>
  (!party || partyOf(n) === party) &&
  (!side || sideOf(n) === side) &&
  (!from || dateOf(n) >= from) &&
  (!to || dateOf(n) <= to);

export const buckets = [
  "notDue",
  "overdue1_30",
  "overdue31_60",
  "overdue61_90",
  "overdue91Plus",
] as const;
function bucketOf(day: string, n: number): (typeof buckets)[number] {
  const days = Math.trunc(
    (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${dueOf(n)}T00:00:00Z`)) / DAY_MS,
  );
  if (days <= 0) return "notDue";
  if (days <= 30) return "overdue1_30";
  if (days <= 60) return "overdue31_60";
  return days <= 90 ? "overdue61_90" : "overdue91Plus";
}

const counts = ["invoiceCount", "aiFilledCount", "openCount", "settledCount", "cancelledCount"];
const amounts = ["gross", "cancelledGross", "remaining", ...buckets];

/** The context the rules give for `filter` on `day`, built without the code under test. */
export function expectedContext(day: string, filter: Filter): TradeInvoiceListContext {
  const sums = new Map<string, Record<string, number>>();
  for (let n = 1; n <= INVOICES; n++) {
    if (!matches(n, filter)) continue;
    const side = sideOf(n);
    let sum = sums.get(side);
    if (!sum) {
      sum = Object.fromEntries([...counts, ...amounts].map((key) => [key, 0]));
      sums.set(side, sum);
    }
    const { status, remaining } = stateOf(n);
    sum.invoiceCount += 1;
    sum.aiFilledCount += n % 2 === 0 ? 1 : 0;
    sum[`${status}Count`] += 1;
    sum.gross += fixtureGross(n);
    if (status === "cancelled") sum.cancelledGross += fixtureGross(n);
    sum.remaining += remaining;
    sum[bucketOf(day, n)] += remaining;
  }
  const groups = [...sums]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([side, sum]) => ({
      side: side as "AP" | "AR",
      currency: "CNY",
      ...Object.fromEntries(counts.map((key) => [key, sum[key]])),
      ...Object.fromEntries(amounts.map((key) => [key, formatMinor(sum[key] as number, SCALE)])),
    })) as unknown as TradeInvoiceListContext["groups"];
  return {
    scope: "tradeInvoiceList",
    teaching: true,
    language: "zh",
    businessDay: day,
    filter: {
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      partyFiltered: filter.party !== undefined,
    },
    invoiceCount: groups.reduce((total, group) => total + group.invoiceCount, 0),
    groups,
  };
}

export const request = (filter: Filter) => ({
  company: "DEFAULT",
  month: "2026-12",
  scope: { kind: "tradeInvoiceList" as const, ...filter },
  teaching: true,
  language: "zh" as const,
});
