// FA-34 (FAMA-66, D1261): an adjusting event after the reporting period (CAS 29). A lawsuit
// pending at the reporting date had a provision of 800,000.00; before the statements were
// authorised for issue the court set the settlement at 1,000,000.00. The condition existed at the
// reporting date, so the reporting year's loss increases by 200,000.00 through the prior-year
// profit and loss adjustment; at a 25% tax rate income tax expense falls by 50,000.00, net profit
// by 150,000.00, and with a 10% reserve the surplus reserve by 15,000.00 and retained earnings by
// 135,000.00. The PO's own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an integer-cent script (design/tasks/FAMA-66-evidence),
// never computed by the system under test.
import type {
  SubsequentEventsContrast,
  SubsequentEventsExpectation,
  SubsequentEventsIssueCase,
  SubsequentEventsSampleClaims,
  SubsequentEventsSampleInputs,
  SubsequentEventsScenario,
} from "./subsequent-events-types.ts";

export const fa34Inputs = {
  conditionExisted: "yes",
  recognisedProvision: "800000.00",
  settlement: "1000000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
} as const satisfies SubsequentEventsSampleInputs;

export type Fa34Change = Partial<SubsequentEventsSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa34(change: Fa34Change): SubsequentEventsSampleInputs {
  return { ...fa34Inputs, ...change };
}

/** D, T, N, R and U, in the result's order. */
export type Fa34Figures = readonly [string, string, string, string, string];
type Claims = readonly [
  SubsequentEventsSampleClaims["classification"],
  SubsequentEventsSampleClaims["effect"],
];

/** A result from its five figures and its two claims. */
export function fa34Expectation(
  [d, t, n, r, u]: Fa34Figures,
  [classification, effect]: Claims,
): SubsequentEventsExpectation {
  return {
    status: "calculated",
    lossAdjustment: d,
    taxExpenseReduction: t,
    netProfitReduction: n,
    surplusReserveReduction: r,
    retainedEarningsReduction: u,
    claims: { classification, effect },
  };
}

/** One contrast: the change, its figures and its claims. */
export const fa34Contrast = (
  change: Fa34Change,
  figures: Fa34Figures,
  claims: Claims,
): SubsequentEventsContrast => ({
  inputs: withFa34(change),
  expected: fa34Expectation(figures, claims),
});

export const fa34SubsequentEvents: SubsequentEventsScenario = {
  id: "FA-34",
  title: "资产负债表日后调整事项 / Adjusting events after the reporting period",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["资产负债表日后事项"] }],
  inputs: fa34Inputs,
  expected: fa34Expectation(
    ["200000.00", "50000.00", "150000.00", "15000.00", "135000.00"],
    ["adjusting", "loss_increase"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const fa34FieldErrors: readonly SubsequentEventsIssueCase[] = [
  { inputs: withFa34({ recognisedProvision: "" }), issues: ["recognisedProvision required"] },
  { inputs: withFa34({ conditionExisted: "" }), issues: ["conditionExisted required"] },
  { inputs: withFa34({ taxRate: "100.01" }), issues: ["taxRate out_of_range"] },
  { inputs: withFa34({ settlement: "1000000.001" }), issues: ["settlement invalid"] },
];
