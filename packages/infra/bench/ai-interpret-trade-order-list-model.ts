// AI-19 bench model (see ai-interpret-trade-order-list.ts for the bench): the `tradeOrderList`
// context the shared TORD fixture rules give, computed without the code under test. Amounts are
// summed as bigint, as in the scope.
import type { TradeOrderListContext } from "@erp/core/application";
import { minorDecimal } from "@erp/core/domain";
import {
  dateOf,
  invoicingOf,
  lineCount,
  orders,
  partyOf,
  sideOf,
} from "./trade-order-list-fixture.ts";

const SCALE = 2;
// Every fixture line: net 100.00, tax 13.00, gross 113.00.
const LINE = { net: 10_000n, tax: 1_300n, gross: 11_300n } as const;

export type Filter = {
  party?: string;
  side?: "AP" | "AR";
  from?: string;
  to?: string;
  invoicing?: "none" | "partial" | "full";
};
export const scenarios: readonly { name: string; filter: Filter; index: string }[] = [
  { name: "(a) unfiltered", filter: {}, index: "PRIMARY KEY" },
  { name: "(b) party=P01", filter: { party: "P01" }, index: "INDEX trade_orders_party" },
  { name: "(c) side=AR", filter: { side: "AR" }, index: "PRIMARY KEY" },
  {
    name: "(d) December order dates",
    filter: { from: "2026-12-01", to: "2026-12-31" },
    index: "PRIMARY KEY",
  },
  {
    name: "(e) invoicing=full",
    filter: { invoicing: "full" },
    index: "INDEX trade_order_invoicing_status",
  },
];
const matches = (n: number, { party, side, from, to, invoicing }: Filter) =>
  (!party || partyOf(n) === party) &&
  (!side || sideOf(n) === side) &&
  (!from || dateOf(n) >= from) &&
  (!to || dateOf(n) <= to) &&
  (!invoicing || invoicingOf(n) === invoicing);

const statuses = ["none", "partial", "full"] as const;
type Sum = Record<
  "orderCount" | "aiFilledCount" | "lineCount" | `${(typeof statuses)[number]}Count`,
  number
> &
  Record<"net" | "tax" | "gross" | `${(typeof statuses)[number]}Gross`, bigint>;
const emptySum = (): Sum => ({
  orderCount: 0,
  aiFilledCount: 0,
  lineCount: 0,
  noneCount: 0,
  partialCount: 0,
  fullCount: 0,
  net: 0n,
  tax: 0n,
  gross: 0n,
  noneGross: 0n,
  partialGross: 0n,
  fullGross: 0n,
});

function addOrder(sum: Sum, n: number) {
  const lines = lineCount(n);
  const gross = LINE.gross * BigInt(lines);
  const status = invoicingOf(n);
  sum.orderCount += 1;
  sum.aiFilledCount += n % 2 === 0 ? 1 : 0;
  sum.lineCount += lines;
  sum.net += LINE.net * BigInt(lines);
  sum.tax += LINE.tax * BigInt(lines);
  sum.gross += gross;
  sum[`${status}Count`] += 1;
  sum[`${status}Gross`] += gross;
}

const decimal = (amount: bigint) => minorDecimal(amount, SCALE);

/** The context the rules give for `filter`, built without the code under test. */
export function expectedContext(filter: Filter): TradeOrderListContext {
  const sums = new Map<"AP" | "AR", Sum>();
  for (let n = 1; n <= orders; n++) {
    if (!matches(n, filter)) continue;
    const side = sideOf(n);
    const sum = sums.get(side) ?? emptySum();
    sums.set(side, sum);
    addOrder(sum, n);
  }
  const groups = [...sums]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([side, sum]) => ({
      side,
      currency: "CNY",
      ...sum,
      net: decimal(sum.net),
      tax: decimal(sum.tax),
      gross: decimal(sum.gross),
      noneGross: decimal(sum.noneGross),
      partialGross: decimal(sum.partialGross),
      fullGross: decimal(sum.fullGross),
    }));
  return {
    scope: "tradeOrderList",
    teaching: true,
    language: "zh",
    filter: {
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      invoicing: filter.invoicing ?? null,
      partyFiltered: filter.party !== undefined,
    },
    orderCount: groups.reduce((total, group) => total + group.orderCount, 0),
    groups,
  };
}

/** The task brief's unfiltered constants (AI-19 "性能考虑"), written out by hand. */
export const briefUnfilteredGroups = [
  {
    side: "AP",
    currency: "CNY",
    orderCount: 5000,
    aiFilledCount: 0,
    lineCount: 55000,
    noneCount: 1666,
    partialCount: 1667,
    fullCount: 1667,
    net: "5500000.00",
    tax: "715000.00",
    gross: "6215000.00",
    noneGross: "2070838.00",
    partialGross: "2072420.00",
    fullGross: "2071742.00",
  },
  {
    side: "AR",
    currency: "CNY",
    orderCount: 5000,
    aiFilledCount: 5000,
    lineCount: 50000,
    noneCount: 1667,
    partialCount: 1666,
    fullCount: 1667,
    net: "5000000.00",
    tax: "650000.00",
    gross: "5650000.00",
    noneGross: "1883371.00",
    partialGross: "1882580.00",
    fullGross: "1884049.00",
  },
];
export const request = (filter: Filter) => ({
  company: "DEFAULT",
  month: "2026-12",
  scope: { kind: "tradeOrderList" as const, ...filter },
  teaching: true,
  language: "zh" as const,
});
