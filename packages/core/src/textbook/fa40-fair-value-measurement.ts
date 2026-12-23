// FA-40 (FAMA-82, D1321): fair value measurement in the principal or most advantageous market.
// With no principal market, market A sells at 26 with 3 of transaction and 2 of transport costs
// and market B at 25 with 1 and 2. B nets 22 against A's 21, so B is the most advantageous market
// and fair value is its price less transport, 23 — below A's 24, since transaction costs only pick
// the market. The PO's own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an integer-cent script (design/tasks/FAMA-82-evidence),
// never computed by the system under test.
import type {
  FairValueMeasurementContrast,
  FairValueMeasurementExpectation,
  FairValueMeasurementIssueCase,
  FairValueMeasurementSampleBasis,
  FairValueMeasurementSampleInputs,
  FairValueMeasurementScenario,
} from "./fair-value-measurement-types.ts";

export const fa40Inputs = {
  principalMarket: "none",
  priceA: "26.00",
  transactionCostA: "3.00",
  transportCostA: "2.00",
  priceB: "25.00",
  transactionCostB: "1.00",
  transportCostB: "2.00",
} as const satisfies FairValueMeasurementSampleInputs;

export type Fa40Change = Partial<FairValueMeasurementSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa40(change: Fa40Change): FairValueMeasurementSampleInputs {
  return { ...fa40Inputs, ...change };
}

/** NA, NB, FA, FB and FV, the result's order. */
export type Fa40Amounts = readonly [string, string, string, string, string];

/** A result from its five amounts, the market used and its claim. */
export function fa40Expectation(
  [netA, netB, priceLessTransportA, priceLessTransportB, fairValue]: Fa40Amounts,
  market: "A" | "B",
  basis: FairValueMeasurementSampleBasis,
): FairValueMeasurementExpectation {
  return {
    status: "calculated",
    netA,
    netB,
    priceLessTransportA,
    priceLessTransportB,
    fairValue,
    market,
    claims: { basis },
  };
}

/** One contrast: the change, its amounts, the market used and its claim. */
export const fa40Contrast = (
  change: Fa40Change,
  amounts: Fa40Amounts,
  market: "A" | "B",
  basis: FairValueMeasurementSampleBasis,
): FairValueMeasurementContrast => ({
  inputs: withFa40(change),
  expected: fa40Expectation(amounts, market, basis),
});

export const fa40FairValueMeasurement: FairValueMeasurementScenario = {
  id: "FA-40",
  title: "公允价值计量 / Fair value measurement",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["公允价值计量"] }],
  inputs: fa40Inputs,
  expected: fa40Expectation(
    ["21.00", "22.00", "24.00", "23.00", "23.00"],
    "B",
    "mostAdvantageousNotHighest",
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "26.00".padStart(21, "0");

/** Cases n1–n4 and the other field errors: the inputs and every issue they raise, in Tab order. */
export const fa40FieldErrors: readonly FairValueMeasurementIssueCase[] = [
  // n1–n4, the task book's own.
  { inputs: withFa40({ priceA: "0" }), issues: ["priceA out_of_range"] },
  { inputs: withFa40({ transactionCostB: "1.005" }), issues: ["transactionCostB invalid"] },
  { inputs: withFa40({ transportCostB: "2元" }), issues: ["transportCostB invalid"] },
  { inputs: withFa40({ priceB: "" }), issues: ["priceB required"] },
  { inputs: withFa40({ principalMarket: "" }), issues: ["principalMarket required"] },
  { inputs: withFa40({ principalMarket: "C" }), issues: ["principalMarket invalid"] },
  { inputs: withFa40({ transactionCostA: "" }), issues: ["transactionCostA required"] },
  { inputs: withFa40({ transportCostA: "-0" }), issues: ["transportCostA invalid"] },
  { inputs: withFa40({ priceB: "1000000000" }), issues: ["priceB out_of_range"] },
  { inputs: withFa40({ transactionCostA: "1e3" }), issues: ["transactionCostA invalid"] },
  { inputs: withFa40({ priceA: twentyOne }), issues: ["priceA invalid"] },
  // With a field issue the whole-set rules are not judged.
  {
    inputs: withFa40({ transactionCostA: "2", priceB: "" }),
    issues: ["priceB required"],
  },
  {
    inputs: withFa40({ principalMarket: "", priceA: "0", transportCostB: "2元" }),
    issues: ["principalMarket required", "priceA out_of_range", "transportCostB invalid"],
  },
];

/** Cases d and e: tied nets without a principal market, and a net not above zero. */
export const fa40RuleBreaks: readonly FairValueMeasurementIssueCase[] = [
  { inputs: withFa40({ transactionCostA: "2" }), issues: ["markets_tied"] },
  { inputs: withFa40({ transportCostA: "23" }), issues: ["net_not_positive"] },
  // Both rules broken (both nets 0.00): only the first, a net not above zero, is reported.
  {
    inputs: withFa40({ transportCostA: "23", priceB: "2", transactionCostB: "0" }),
    issues: ["net_not_positive"],
  },
];
