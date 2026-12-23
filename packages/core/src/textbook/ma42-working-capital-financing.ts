// MA-42 (FAMA-91, D1341): the working capital financing strategy by the long-term funding ratio.
// Long-term assets 5,000,000; permanent current assets 2,000,000 and another 3,000,000 at the
// peak; equity 4,000,000, long-term debt 2,500,000 and spontaneous current liabilities 1,000,000.
// Long-term sources of 7,500,000 leave 500,000 idle at the trough (ratio 1.25, conservative) and
// need 2,500,000 of temporary debt at the peak (ratio 0.50). The PO's own data in the style of
// textbook examples; every expected value is a constant checked by the exact-fraction script
// design/tasks/FAMA-91-evidence/recompute-fama91.py, never computed by the system under test.
import type {
  WorkingCapitalFinancingContrast,
  WorkingCapitalFinancingExpectation,
  WorkingCapitalFinancingIssueCase,
  WorkingCapitalFinancingSampleClaims,
  WorkingCapitalFinancingSampleInputs,
  WorkingCapitalFinancingSamplePoint,
  WorkingCapitalFinancingScenario,
} from "./working-capital-financing-types.ts";

export const ma42Inputs = {
  longTermAssets: "5000000",
  stableCurrentAssets: "2000000",
  volatileCurrentAssets: "3000000",
  equity: "4000000",
  longTermDebt: "2500000",
  operatingCurrentLiabilities: "1000000",
} as const satisfies WorkingCapitalFinancingSampleInputs;

export type Ma42Change = Partial<WorkingCapitalFinancingSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa42(change: Ma42Change): WorkingCapitalFinancingSampleInputs {
  return { ...ma42Inputs, ...change };
}

/** Operating current assets, total assets, temporary debt, idle funds and the ratio: a column. */
export type Ma42Point = readonly [string, string, string, string, string];

/** One point's shown values from its column. */
export function ma42Point([
  operatingCurrentAssets,
  totalAssets,
  temporaryDebt,
  idleFunds,
  ratio,
]: Ma42Point): WorkingCapitalFinancingSamplePoint {
  return { operatingCurrentAssets, totalAssets, temporaryDebt, idleFunds, ratio };
}

export const ma42Claims = (
  strategy: WorkingCapitalFinancingSampleClaims["strategy"],
  peakBorrowing: WorkingCapitalFinancingSampleClaims["peakBorrowing"],
): WorkingCapitalFinancingSampleClaims => ({ strategy, peakBorrowing });

/** A result from long-term sources, both points' columns and the claims. */
export const ma42Expectation = (
  longTermSources: string,
  trough: Ma42Point,
  peak: Ma42Point,
  claims: WorkingCapitalFinancingSampleClaims,
): WorkingCapitalFinancingExpectation => ({
  longTermSources,
  trough: ma42Point(trough),
  peak: ma42Point(peak),
  claims,
});

/** One contrast: the change, long-term sources, both points and the claims. */
export const ma42Contrast = (
  change: Ma42Change,
  longTermSources: string,
  trough: Ma42Point,
  peak: Ma42Point,
  claims: WorkingCapitalFinancingSampleClaims,
): WorkingCapitalFinancingContrast => ({
  inputs: withMa42(change),
  expected: ma42Expectation(longTermSources, trough, peak, claims),
});

export const ma42WorkingCapitalFinancing: WorkingCapitalFinancingScenario = {
  id: "MA-42",
  title: "营运资本筹资策略 / Working capital financing",
  source: "自编，仿教材例题风格",
  // MA-37's chapter, so the sample joins its group after MA-37 (D1341).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma42Inputs,
  expected: ma42Expectation(
    "7500000.00",
    ["2000000.00", "7000000.00", "0.00", "500000.00", "1.25"],
    ["5000000.00", "10000000.00", "2500000.00", "0.00", "0.50"],
    ma42Claims("conservative", "some"),
  ),
};

/** Cases n1–n8: the inputs and every field issue they raise, in Tab order. */
export const ma42FieldErrors: readonly WorkingCapitalFinancingIssueCase[] = [
  { inputs: withMa42({ longTermAssets: "" }), issues: ["longTermAssets required"] },
  { inputs: withMa42({ equity: "   " }), issues: ["equity required"] },
  { inputs: withMa42({ longTermDebt: "-1" }), issues: ["longTermDebt invalid"] },
  {
    inputs: withMa42({ volatileCurrentAssets: "1.234" }),
    issues: ["volatileCurrentAssets invalid"],
  },
  {
    inputs: withMa42({ operatingCurrentLiabilities: "1e3" }),
    issues: ["operatingCurrentLiabilities invalid"],
  },
  { inputs: withMa42({ equity: "1".repeat(21) }), issues: ["equity invalid"] },
  { inputs: withMa42({ stableCurrentAssets: "0" }), issues: ["stableCurrentAssets out_of_range"] },
  {
    inputs: withMa42({ longTermAssets: "1000000000" }),
    issues: ["longTermAssets out_of_range"],
  },
];

/** Cases x1, x2 and x1+x2: each breaks a whole-set rule; the first is reported. */
export const ma42RuleBreaks: readonly WorkingCapitalFinancingIssueCase[] = [
  { inputs: withMa42({ longTermAssets: "7500000.01" }), issues: ["long_term_assets_not_covered"] },
  { inputs: withMa42({ stableCurrentAssets: "24999.99" }), issues: ["ratio_over_hundred"] },
  {
    inputs: withMa42({ longTermAssets: "7500000.01", stableCurrentAssets: "0.01" }),
    issues: ["long_term_assets_not_covered"],
  },
];
