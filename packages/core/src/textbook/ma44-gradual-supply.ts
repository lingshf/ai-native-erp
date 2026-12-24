// MA-44 (FAMA-95, D1353): the economic lot with gradual supply, and make or buy. 3,600 pieces a
// year used at 10 a day, carried at 20%; making costs 600 a run and 3 a piece at 50 a day, buying
// 10 an order and 4 a piece. Making's lot is 3,000 (total 12,240.00), buying's 300 (total
// 14,640.00): making costs less in total, buying less to hold. The PO's own data in the style of
// textbook examples; every expected value is a constant checked by the exact-fraction script
// design/tasks/FAMA-95-evidence/recompute-fama95.py, never computed by the system under test.
import type {
  GradualSupplyContrast,
  GradualSupplyExpectation,
  GradualSupplyIssueCase,
  GradualSupplySampleBuy,
  GradualSupplySampleClaims,
  GradualSupplySampleInputs,
  GradualSupplySampleMake,
  GradualSupplyScenario,
} from "./gradual-supply-types.ts";

export const ma44Inputs = {
  annualDemand: "3600",
  dailyUsage: "10",
  carryingRate: "20",
  setupCost: "600",
  makeUnitCost: "3",
  dailyOutput: "50",
  orderCost: "10",
  buyUnitPrice: "4",
} as const satisfies GradualSupplySampleInputs;

export type Ma44Change = Partial<GradualSupplySampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa44(change: Ma44Change): GradualSupplySampleInputs {
  return { ...ma44Inputs, ...change };
}

/**
 * The buying column as the table lists it: carrying cost per unit, lot, peak stock, average
 * stock, lots per year, inventory cost, acquisition cost and total cost.
 */
export type Ma44Buy = readonly [string, string, string, string, string, string, string, string];

/** The making column as the table lists it: the buying column's rows with the delivery days third. */
export type Ma44Make = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

/** The buying column's shown values from its rows. */
export function ma44Buy([
  carryingCost,
  lot,
  peakStock,
  averageStock,
  lotsPerYear,
  inventoryCost,
  acquisitionCost,
  totalCost,
]: Ma44Buy): GradualSupplySampleBuy {
  return {
    carryingCost,
    lot,
    peakStock,
    averageStock,
    lotsPerYear,
    inventoryCost,
    acquisitionCost,
    totalCost,
  };
}

/** The making column's shown values from its rows. */
export function ma44Make([
  carryingCost,
  lot,
  deliveryDays,
  ...rest
]: Ma44Make): GradualSupplySampleMake {
  return { ...ma44Buy([carryingCost, lot, ...rest]), deliveryDays };
}

export const ma44Claims = (
  cheaper: GradualSupplySampleClaims["cheaper"],
  tradeOff: GradualSupplySampleClaims["tradeOff"],
): GradualSupplySampleClaims => ({ cheaper, tradeOff });

/** A result from both columns' rows and the claims. */
export const ma44Expectation = (
  make: Ma44Make,
  buy: Ma44Buy,
  claims: GradualSupplySampleClaims,
): GradualSupplyExpectation => ({ make: ma44Make(make), buy: ma44Buy(buy), claims });

/** One contrast: the change, then the expectation's arguments. */
export const ma44Contrast = (
  change: Ma44Change,
  ...expected: Parameters<typeof ma44Expectation>
): GradualSupplyContrast => ({ inputs: withMa44(change), expected: ma44Expectation(...expected) });

/** The sample's buying column, which every contrast that keeps Kb and Ub shares. */
export const ma44SampleBuy: Ma44Buy = [
  "0.80",
  "300.00",
  "300.00",
  "150.00",
  "12.00",
  "240.00",
  "14400.00",
  "14640.00",
];

export const ma44GradualSupply: GradualSupplyScenario = {
  id: "MA-44",
  title: "陆续供应与自制外购 / Gradual supply and make or buy",
  source: "自编，仿教材例题风格",
  // MA-20's and MA-43's chapter, so the sample joins its group after MA-43 (D1353).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma44Inputs,
  expected: ma44Expectation(
    ["0.60", "3000.00", "60.00", "2400.00", "1200.00", "1.20", "1440.00", "10800.00", "12240.00"],
    ma44SampleBuy,
    ma44Claims("make", "yes"),
  ),
};

/** Cases n1–n10: the inputs and every field issue they raise, in Tab order. */
export const ma44FieldErrors: readonly GradualSupplyIssueCase[] = [
  { inputs: withMa44({ annualDemand: "" }), issues: ["annualDemand required"] },
  { inputs: withMa44({ setupCost: "   " }), issues: ["setupCost required"] },
  { inputs: withMa44({ annualDemand: "3600.5" }), issues: ["annualDemand invalid"] },
  { inputs: withMa44({ dailyUsage: "-0" }), issues: ["dailyUsage invalid"] },
  { inputs: withMa44({ orderCost: "1e3" }), issues: ["orderCost invalid"] },
  { inputs: withMa44({ buyUnitPrice: "1".repeat(21) }), issues: ["buyUnitPrice invalid"] },
  { inputs: withMa44({ annualDemand: "0" }), issues: ["annualDemand out_of_range"] },
  { inputs: withMa44({ carryingRate: "100.01" }), issues: ["carryingRate out_of_range"] },
  { inputs: withMa44({ dailyOutput: "0" }), issues: ["dailyOutput out_of_range"] },
  { inputs: withMa44({ makeUnitCost: "1000000" }), issues: ["makeUnitCost out_of_range"] },
];

/** Cases x1 and x2: the daily output at or below the daily usage breaks the whole-set rule. */
export const ma44RuleBreaks: readonly GradualSupplyIssueCase[] = [
  { inputs: withMa44({ dailyOutput: "10" }), issues: ["output_not_above_usage"] },
  { inputs: withMa44({ dailyOutput: "9.99" }), issues: ["output_not_above_usage"] },
];
