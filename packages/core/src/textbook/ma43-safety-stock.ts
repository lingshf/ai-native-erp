// MA-43 (FAMA-93, D1348): safety stock by the lowest total of stockout and carrying cost. 12
// orders a year, a stockout costs 4 a piece and carrying one piece a year 3; lead-time demand 80,
// 90, 100, 110 and 120 with probabilities 5, 20, 50, 20 and 5%. The mean is 100; 10 of safety
// stock is lowest (24.00 + 30.00 = 54.00) and still expects 0.50 short per order. The PO's own
// data in the style of textbook examples; every expected value is a constant checked by the
// exact-fraction script design/tasks/FAMA-93-evidence/recompute-fama93.py, never computed by the
// system under test.
import type {
  SafetyStockContrast,
  SafetyStockExpectation,
  SafetyStockIssueCase,
  SafetyStockSampleClaims,
  SafetyStockSampleInputs,
  SafetyStockSampleOption,
  SafetyStockScenario,
} from "./safety-stock-types.ts";

export const ma43Inputs = {
  ordersPerYear: "12",
  stockoutCostPerUnit: "4",
  carryingCostPerUnit: "3",
  demand1: "80",
  probability1: "5",
  demand2: "90",
  probability2: "20",
  demand3: "100",
  probability3: "50",
  demand4: "110",
  probability4: "20",
  demand5: "120",
  probability5: "5",
} as const satisfies SafetyStockSampleInputs;

export type Ma43Change = Partial<SafetyStockSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa43(change: Ma43Change): SafetyStockSampleInputs {
  return { ...ma43Inputs, ...change };
}

/** The five demand levels and their five probabilities, as the contrasts list them. */
export function ma43Distribution(demand: readonly string[], probability: readonly string[]) {
  const pairs = demand.flatMap((text, row) => [
    [`demand${row + 1}`, text],
    [`probability${row + 1}`, probability[row]],
  ]);
  return Object.fromEntries(pairs) as Ma43Change;
}

/** Safety stock, reorder point, expected shortage and the three annual costs: a table row. */
export type Ma43Option = readonly [string, string, string, string, string, string];

/** One option's shown values from its row. */
export function ma43Option([
  safetyStock,
  reorderPoint,
  expectedShortage,
  stockoutCost,
  carryingCost,
  totalCost,
]: Ma43Option): SafetyStockSampleOption {
  return { safetyStock, reorderPoint, expectedShortage, stockoutCost, carryingCost, totalCost };
}

export const ma43Claims = (
  safetyStock: SafetyStockSampleClaims["safetyStock"],
  stockout: SafetyStockSampleClaims["stockout"],
): SafetyStockSampleClaims => ({ safetyStock, stockout });

/** A result from the mean, every option's row, the lowest one's index and the claims; no tie. */
export function ma43Expectation(
  meanDemand: string,
  rows: readonly Ma43Option[],
  lowestIndex: number,
  claims: SafetyStockSampleClaims,
): SafetyStockExpectation {
  const options = rows.map(ma43Option);
  const lowest = options[lowestIndex];
  if (!lowest) throw new RangeError(`MA-43: no option ${lowestIndex}`);
  return { meanDemand, options, lowestIndex, lowest, tie: false, claims };
}

/** One contrast: the change, then the expectation's arguments. */
export const ma43Contrast = (
  change: Ma43Change,
  ...expected: Parameters<typeof ma43Expectation>
): SafetyStockContrast => ({ inputs: withMa43(change), expected: ma43Expectation(...expected) });

/** The same contrast whose least total is shared, so the smaller safety stock is taken. */
export const ma43Tied = ({ inputs, expected }: SafetyStockContrast): SafetyStockContrast => ({
  inputs,
  expected: { ...expected, tie: true },
});

export const ma43SafetyStock: SafetyStockScenario = {
  id: "MA-43",
  title: "保险储备 / Safety stock",
  source: "自编，仿教材例题风格",
  // MA-20's chapter, so the sample joins its group after MA-42 (D1348).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma43Inputs,
  expected: ma43Expectation(
    "100.00",
    [
      ["0.00", "100.00", "3.00", "144.00", "0.00", "144.00"],
      ["10.00", "110.00", "0.50", "24.00", "30.00", "54.00"],
      ["20.00", "120.00", "0.00", "0.00", "60.00", "60.00"],
    ],
    1,
    ma43Claims("positive", "remaining"),
  ),
};

/** Cases n1–n10: the inputs and every field issue they raise, in Tab order. */
export const ma43FieldErrors: readonly SafetyStockIssueCase[] = [
  { inputs: withMa43({ ordersPerYear: "" }), issues: ["ordersPerYear required"] },
  { inputs: withMa43({ stockoutCostPerUnit: "   " }), issues: ["stockoutCostPerUnit required"] },
  { inputs: withMa43({ demand1: "80.5" }), issues: ["demand1 invalid"] },
  { inputs: withMa43({ probability2: "-0" }), issues: ["probability2 invalid"] },
  { inputs: withMa43({ carryingCostPerUnit: "1e3" }), issues: ["carryingCostPerUnit invalid"] },
  { inputs: withMa43({ demand3: "1".repeat(21) }), issues: ["demand3 invalid"] },
  { inputs: withMa43({ ordersPerYear: "0" }), issues: ["ordersPerYear out_of_range"] },
  { inputs: withMa43({ probability3: "100.01" }), issues: ["probability3 out_of_range"] },
  { inputs: withMa43({ demand5: "10000000" }), issues: ["demand5 out_of_range"] },
  {
    inputs: withMa43({ stockoutCostPerUnit: "1000000" }),
    issues: ["stockoutCostPerUnit out_of_range"],
  },
];

const STEPS = ["80", "90", "100", "110", "120"];

/** Cases x1, x1′, x2, x2″ and x1+x2: each breaks a whole-set rule; the first is reported. */
export const ma43RuleBreaks: readonly SafetyStockIssueCase[] = [
  { inputs: withMa43({ probability5: "4.99" }), issues: ["probability_sum"] },
  { inputs: withMa43({ probability5: "5.01" }), issues: ["probability_sum"] },
  { inputs: withMa43({ demand4: "100" }), issues: ["levels_not_increasing"] },
  {
    inputs: withMa43({
      ...ma43Distribution(STEPS, ["5", "20", "75", "0", "0"]),
      demand5: "105",
    }),
    issues: ["levels_not_increasing"],
  },
  {
    inputs: withMa43(
      ma43Distribution(["120", "110", "100", "90", "80"], ["5", "20", "50", "20", "6"]),
    ),
    issues: ["probability_sum"],
  },
];
