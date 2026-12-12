import type { TradeConfigContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-31 (D1167 ③ ⑤, D990): `tradeConfig` demo contexts — one row of each kind, the
// counterexamples of the §4 claim list, and the widest context of each kind the reader can build
// from a row the domain accepts: a 160-character full-width name, codes at the company code
// maximum (60), 20 listed items whose first fills the 40-character list slot plus the largest
// rest, 3650-day terms, the widest legal percentages (100.000000), the longest dates and the
// inactive state.
type Of<K extends TradeConfigContext["configKind"]> = Extract<
  TradeConfigContext,
  { configKind: K }
>;

const span = {
  scope: "tradeConfig",
  teaching: true,
  language: "zh",
  active: true,
  from: "2026-01-01",
  to: "2026-12-31",
} as const;

const party: Of<"tradeParty"> = {
  ...span,
  configKind: "tradeParty",
  code: "B1",
  name: "华东贸易",
  role: "both",
  apProfile: "PAY",
  arProfile: "REC",
  terms: "N30",
  allowedTaxCodes: ["T13", "T00"],
  omittedTaxCodes: 0,
  defaultDimensions: { DEPT: "D01" },
  omittedDimensions: 0,
};
/** Vendor only, inactive, no lists: no AR profile, no precedence claim. */
const vendor: Of<"tradeParty"> = {
  ...party,
  code: "V1",
  name: "上游供应商",
  role: "vendor",
  arProfile: null,
  allowedTaxCodes: [],
  defaultDimensions: {},
  active: false,
};
const customer: Of<"tradeParty"> = { ...party, code: "C1", role: "customer", apProfile: null };

const product: Of<"tradeProduct"> = {
  ...span,
  configKind: "tradeProduct",
  code: "RENT",
  name: "房租",
  type: "expense",
  expenseAccount: "6600",
  revenueAccount: null,
  inventoryAccount: null,
  cogsAccount: null,
  shrinkageAccount: null,
  overageAccount: null,
  allowedTaxCodes: ["T06"],
  omittedTaxCodes: 0,
  defaultDimensions: {},
  omittedDimensions: 0,
};
const stockProduct: Of<"tradeProduct"> = {
  ...product,
  code: "BOLT",
  name: "螺栓",
  type: "stock",
  expenseAccount: null,
  revenueAccount: "6001",
  inventoryAccount: "1405",
  cogsAccount: "6401",
  shrinkageAccount: "6711",
  overageAccount: "6301",
  defaultDimensions: { SITE: "HQ" },
};

const profile: Of<"tradeProfile"> = {
  ...span,
  configKind: "tradeProfile",
  code: "PAY",
  name: "国内应付",
  side: "AP",
  controlAccount: "2202",
  advanceAccount: "1123",
  cashAccount: "1002",
  discountAccount: "6603",
};

/** 2 % within 10 days, whole settlements only: the §4 part-paid-then-settled counterexample. */
const terms: Of<"tradeTerms"> = {
  ...span,
  configKind: "tradeTerms",
  code: "N30",
  name: "30 天，10 天内 2%",
  dueDays: 30,
  discountDays: 10,
  discountPercent: "2",
  allowPartialDiscount: false,
};
const partialTerms: Of<"tradeTerms"> = { ...terms, code: "N30P", allowPartialDiscount: true };
/** A 0 % rate: no discount sentence at all, whatever `allowPartialDiscount` says. */
const plainTerms: Of<"tradeTerms"> = {
  ...terms,
  code: "N60",
  name: "60 天",
  dueDays: 60,
  discountDays: 0,
  discountPercent: "0",
  allowPartialDiscount: true,
};

const tax: Of<"taxCode"> = {
  ...span,
  configKind: "taxCode",
  code: "T13",
  name: "增值税 13%",
  mode: "ordinary",
  deductiblePercent: "60",
  inputAccount: "2221",
  outputAccount: "2222",
  rates: [
    { from: "2026-01-01", to: "2026-06-30", ratePercent: "13" },
    { from: "2026-07-01", to: "2026-12-31", ratePercent: "9" },
  ],
  omittedRates: 0,
};
const fullTax: Of<"taxCode"> = { ...tax, code: "T09", deductiblePercent: "100" };
const exemptTax: Of<"taxCode"> = {
  ...tax,
  code: "EX",
  name: "免税",
  mode: "exempt",
  deductiblePercent: "100",
  inputAccount: null,
  outputAccount: null,
  rates: [{ from: "2026-01-01", to: "2026-12-31", ratePercent: "0" }],
};

const wideName = "账".repeat(160);
const wideCode = (letter: string, index = 0, width = 60) =>
  `${letter}${String(index).padStart(width - 1, "9")}`;
const twenty = <T>(item: (index: number) => T) => Array.from({ length: 20 }, (_, i) => item(i));
/**
 * Lists that fill the 40-character list slot exactly with their first item and then count the
 * largest rest (99 tax codes, 31 dimensions). A wider first item would name nothing and print no
 * rest, so it is not the widest case.
 */
const wideLists = {
  allowedTaxCodes: twenty((i) => wideCode("T", i, 40)),
  omittedTaxCodes: 80,
  defaultDimensions: Object.fromEntries(
    twenty((i) => [wideCode("K", i, 19), wideCode("V", i, 20)]),
  ),
  omittedDimensions: 12,
};
/** Inactive, with the longest dates in words, so every optional sentence is there. */
const wide = {
  ...span,
  code: wideCode("W"),
  name: wideName,
  active: false,
  from: "1900-12-31",
  to: "9998-12-31",
};
const widestParty: Of<"tradeParty"> = {
  ...party,
  ...wide,
  ...wideLists,
  apProfile: wideCode("P"),
  arProfile: wideCode("R"),
  terms: wideCode("N"),
};
const widestProduct: Of<"tradeProduct"> = {
  ...product,
  ...wide,
  ...wideLists,
  // A stock product carries every account but the expense one (requiredProductAccounts).
  type: "stock",
  expenseAccount: null,
  revenueAccount: "9992",
  inventoryAccount: "9993",
  cogsAccount: "9994",
  shrinkageAccount: "9995",
  overageAccount: "9996",
};
const widestProfile: Of<"tradeProfile"> = { ...profile, ...wide, side: "AR" };
const widestTerms = (allowPartialDiscount: boolean): Of<"tradeTerms"> => ({
  ...terms,
  ...wide,
  dueDays: 3650,
  discountDays: 3650,
  discountPercent: "100.000000",
  allowPartialDiscount,
});
const widestTax: Of<"taxCode"> = {
  ...tax,
  ...wide,
  deductiblePercent: "99.999999",
  // Inside the code's dates and apart from each other. "Dec 31, 1900 to Jan 1, 1901: 100.000000%"
  // fills the 40-character slot in English; in Chinese no segment does, so the bound test covers
  // that branch.
  rates: twenty((i) => ({
    from: `${1900 + 2 * i}-12-31`,
    to: `${1901 + 2 * i}-01-01`,
    ratePercent: "100.000000",
  })),
  omittedRates: 80,
};

export const tradeConfigContexts = {
  party,
  vendor,
  customer,
  product,
  stockProduct,
  profile,
  terms,
  partialTerms,
  plainTerms,
  tax,
  fullTax,
  exemptTax,
  widestParty,
  widestProduct,
  widestProfile,
  widestWholeTerms: widestTerms(false),
  widestPartialTerms: widestTerms(true),
  widestTax,
};

export const tradeConfigAnswerCases: readonly AnswerCase[] = Object.entries(
  tradeConfigContexts,
).map(([name, context]) => ({ name: `AI-31 ${name}`, context }));
