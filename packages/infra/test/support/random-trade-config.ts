import type { TradeConfigContext } from "@erp/core/application";

// AI-31 (D1167 ⑤, S63 rule 33): random rows the trade master domain accepts, the five kinds in
// turn, for the D990 length test. Names, codes, list lengths and numbers each take a random size
// up to their schema maximum, within the domain's rules: percentages at most 100, date ranges
// in order, distinct codes, the accounts each product type requires, and tax rate segments that
// sit inside the code's dates without overlapping.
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
/** 0 to 100, with up to six decimals; 100 itself takes no fraction above zero. */
const percent = (next: Next) => {
  const whole = next(101);
  if (whole === 100 || !next(2)) return String(whole);
  return `${whole}.${String(next(1_000_000)).padStart(6, "0")}`;
};
const pad = (value: number) => String(value).padStart(2, "0");
/** A day in `year`, the month drawn from `firstMonth` to `firstMonth + 5`. */
const dayIn = (next: Next, year: number, firstMonth: number) =>
  `${year}-${pad(firstMonth + next(6))}-${pad(1 + next(28))}`;
const day = (next: Next) => dayIn(next, 1900 + next(8099), 1 + next(7));
const dateRange = (next: Next) => {
  const [from, to] = [day(next), day(next)].sort();
  return { from, to };
};

/** Up to `max` distinct codes: the first 20 sent, the rest counted as omitted. */
function listed(next: Next, max: number) {
  const total = next(max + 1);
  const sent = new Set<string>();
  while (sent.size < Math.min(total, 20)) sent.add(code(next));
  return { sent: [...sent], omitted: total - sent.size };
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

/** Exactly the accounts the domain requires for the type (`requiredProductAccounts`). */
function product(next: Next): Omit<Of<"tradeProduct">, keyof Common> {
  const type = pick(next, ["expense", "service", "stock"] as const);
  const stock = type === "stock";
  const when = (needed: boolean) => (needed ? account(next) : null);
  return {
    configKind: "tradeProduct",
    type,
    expenseAccount: when(type === "expense"),
    revenueAccount: when(type !== "expense"),
    inventoryAccount: when(stock),
    cogsAccount: when(stock),
    shrinkageAccount: when(stock),
    overageAccount: when(stock),
    ...lists(next),
  };
}

/**
 * One to 100 rate segments, segment i in year `first + i`, from the first half of the year to
 * the second, so none overlap. The code's own dates start on or before the first segment and end
 * on or after the last year, which leaves room for the omitted segments `savedRowOf` adds.
 */
function taxCode(next: Next) {
  const total = 1 + next(100);
  const first = 1900 + next(9998 - 1900 - total + 2);
  const last = first + total - 1;
  const sent = Math.min(total, 20);
  const mode = pick(next, ["ordinary", "zero", "exempt"] as const);
  const accounts = mode === "ordinary" || next(2) === 1;
  return {
    configKind: "taxCode" as const,
    from: `${first - next(first - 1899)}-01-01`,
    to: `${last + next(9999 - last)}-12-31`,
    mode,
    deductiblePercent: percent(next),
    inputAccount: accounts ? account(next) : null,
    outputAccount: accounts ? account(next) : null,
    rates: Array.from({ length: sent }, (_, i) => ({
      from: dayIn(next, first + i, 1),
      to: dayIn(next, first + i, 7),
      ratePercent: mode === "ordinary" ? percent(next) : "0",
    })),
    omittedRates: total - sent,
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
    default:
      return taxCode(next);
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
    ...dateRange(next),
  };
  return { ...common, ...kindData(next, index) } as TradeConfigContext;
}
