// FA-21 (FAMA-41, D1103): revenue recognition's five steps. A contract of 100,000.00 sells
// equipment (stand-alone 80,000.00, delivered), installation (10,000.00, half done) and a year's
// maintenance (30,000.00, a quarter done); the customer has paid 90,000.00. The 20,000.00
// discount is shared in proportion to the stand-alone prices, 77,083.34 is recognised and the
// 12,916.66 received beyond it is a contract liability when nothing due is unpaid. Own data in the
// style of textbook examples; every expected value is a hand-calculated constant, never computed
// by the system under test (D841).
import type {
  RevenueObligationExpectation,
  RevenueRecognitionSampleInputs,
  RevenueRecognitionSampleObligation,
  RevenueRecognitionScenario,
} from "./revenue-recognition-types.ts";

/** An obligation satisfied at a point in time, done or not. */
export const atPoint = (ssp: string, satisfied: boolean): RevenueRecognitionSampleObligation => ({
  ssp,
  method: "point",
  satisfied,
  progress: "",
});
/** An obligation satisfied over time, `progress` percent done. */
export const overTime = (ssp: string, progress: string): RevenueRecognitionSampleObligation => ({
  ssp,
  method: "over",
  satisfied: false,
  progress,
});

/** One expected row: index, SSP, `true`/`false` (point) or progress in bp (over), allocated, recognised. */
export function row(
  index: number,
  ssp: string,
  performance: boolean | number,
  allocated: string,
  recognised: string,
): RevenueObligationExpectation {
  const method =
    typeof performance === "boolean"
      ? { method: "point" as const, satisfied: performance }
      : { method: "over" as const, progressBp: performance };
  return { index, ssp, ...method, allocated, recognised };
}

export const fa21Inputs: RevenueRecognitionSampleInputs = {
  transactionPrice: "100000.00",
  obligations: [atPoint("80000.00", true), overTime("10000.00", "50"), overTime("30000.00", "25")],
  received: "90000.00",
};

export const fa21RevenueRecognition: RevenueRecognitionScenario = {
  id: "FA-21",
  title: "收入确认五步法 / Revenue recognition in five steps",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["4 The Adjustment Process"] },
    { book: "chuji-shiwu", chapters: ["收入、费用和利润"] },
    { book: "cpa-kuaiji", chapters: ["收入"] },
  ],
  names: {
    zh: ["设备", "安装", "维护"],
    en: ["Equipment", "Installation", "Maintenance"],
  },
  inputs: fa21Inputs,
  expected: {
    status: "ok",
    transactionPrice: "100000.00",
    sspTotal: "120000.00",
    discount: "20000.00", // 120,000 − 100,000
    obligations: [
      // floor(100,000 × 80/120) = 66,666.66, the one cent left to its largest remainder (.67)
      row(1, "80000.00", true, "66666.67", "66666.67"),
      // 8,333.33 × 50% = 4,166.665, rounded once to 4,166.67
      row(2, "10000.00", 5000, "8333.33", "4166.67"),
      row(3, "30000.00", 2500, "25000.00", "6250.00"),
    ],
    recognisedTotal: "77083.34",
    received: "90000.00",
    gap: "12916.66", // 90,000 − 77,083.34
    gapSide: "receivedExceeds",
    assumption: "noDueUnpaidConsideration",
  },
};

/** The sample with some inputs changed. */
export const fa21With = (
  changes: Partial<RevenueRecognitionSampleInputs>,
): RevenueRecognitionSampleInputs => ({ ...fa21Inputs, ...changes });
