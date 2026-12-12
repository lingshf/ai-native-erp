import type { TradeConfigContext } from "@erp/core/application";

// AI-31 (D1167 ⑤): random rows inside the trade master schema (contracts/trade-master.ts), the
// five kinds in turn, for the D990 length test. Names, codes, list lengths and numbers each take
// a random size up to their schema maximum.
type Next = (bound: number) => number;
type Of<K extends TradeConfigContext["configKind"]> = Extract<
  TradeConfigContext,
  { configKind: K }
>;

/** mulberry32: the same rows for the same seed on every run. */
export function seededRandom(seed: number): Next {
  let state = seed >>> 0;
  return (bound) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * bound);
  };
}

const pick = <T>(next: Next, values: readonly T[]) => values[next(values.length)];
const text = (next: Next, max: number, alphabet: string) =>
  Array.from({ length: 1 + next(max) }, () => pick(next, [...alphabet])).join("");
const code = (next: Next) => pick(next, [..."AXZ09"]) + text(next, 60, "ABCXYZ0189_.:-").slice(1);
const name = (next: Next) => text(next, 160, "账户A华东B贸易");
const account = (next: Next) => String(1000 + next(9000));
const maybe = <T>(next: Next, value: () => T) => (next(2) ? value() : null);
const percent = (next: Next) => {
  const whole = String(next(1000));
  return next(2) ? `${whole}.${String(next(1_000_000)).padStart(6, "0")}` : whole;
};
const day = (next: Next) =>
  `${1900 + next(8099)}-${String(1 + next(12)).padStart(2, "0")}-${String(1 + next(28)).padStart(2, "0")}`;

/** A list of up to `max` codes: the first 20 sent, the rest counted as omitted. */
function listed(next: Next, max: number) {
  const total = next(max + 1);
  const sent = Math.min(total, 20);
  return { sent: Array.from({ length: sent }, () => code(next)), omitted: total - sent };
}

function lists(next: Next) {
  const taxCodes = listed(next, 100);
  const dimensions = listed(next, 32);
  return {
    allowedTaxCodes: taxCodes.sent,
    omittedTaxCodes: taxCodes.omitted,
    defaultDimensions: Object.fromEntries(
      dimensions.sent.map((key) => [key, maybe(next, () => code(next))]),
    ),
    omittedDimensions: dimensions.omitted,
  };
}

function party(next: Next): Omit<Of<"tradeParty">, keyof Common> {
  const role = pick(next, ["vendor", "customer", "both"] as const);
  return {
    configKind: "tradeParty",
    role,
    apProfile: role === "customer" ? null : code(next),
    arProfile: role === "vendor" ? null : code(next),
    terms: code(next),
    ...lists(next),
  };
}

function product(next: Next): Omit<Of<"tradeProduct">, keyof Common> {
  return {
    configKind: "tradeProduct",
    type: pick(next, ["expense", "service", "stock"] as const),
    expenseAccount: maybe(next, () => account(next)),
    revenueAccount: maybe(next, () => account(next)),
    inventoryAccount: maybe(next, () => account(next)),
    cogsAccount: maybe(next, () => account(next)),
    shrinkageAccount: maybe(next, () => account(next)),
    overageAccount: maybe(next, () => account(next)),
    ...lists(next),
  };
}

function kindData(next: Next, index: number) {
  switch (index % 5) {
    case 0:
      return party(next);
    case 1:
      return product(next);
    case 2:
      return {
        configKind: "tradeProfile" as const,
        side: pick(next, ["AP", "AR"] as const),
        controlAccount: account(next),
        advanceAccount: account(next),
        cashAccount: account(next),
        discountAccount: account(next),
      };
    case 3: {
      const dueDays = next(3651);
      return {
        configKind: "tradeTerms" as const,
        dueDays,
        discountDays: next(dueDays + 1),
        discountPercent: next(3) ? percent(next) : "0",
        allowPartialDiscount: next(2) === 1,
      };
    }
    default: {
      const rates = listed(next, 100);
      const mode = pick(next, ["ordinary", "zero", "exempt"] as const);
      return {
        configKind: "taxCode" as const,
        mode,
        deductiblePercent: percent(next),
        inputAccount: mode === "ordinary" || next(2) ? account(next) : null,
        outputAccount: mode === "ordinary" || next(2) ? account(next) : null,
        rates: rates.sent.map(() => ({
          from: day(next),
          to: day(next),
          ratePercent: mode === "ordinary" ? percent(next) : "0",
        })),
        omittedRates: rates.omitted,
      };
    }
  }
}

type Common = Pick<
  TradeConfigContext,
  "scope" | "teaching" | "language" | "code" | "name" | "active" | "from" | "to"
>;

/** Row `index` takes kind `index % 5`, so the kinds come out evenly. */
export function randomTradeConfig(next: Next, index: number): TradeConfigContext {
  const common: Common = {
    scope: "tradeConfig",
    teaching: true,
    language: "zh",
    code: code(next),
    name: name(next),
    active: next(2) === 1,
    from: day(next),
    to: day(next),
  };
  return { ...common, ...kindData(next, index) } as TradeConfigContext;
}
