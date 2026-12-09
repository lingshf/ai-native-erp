// FA-20 (FAMA-38, D1086): an asset costing 100,000.00 with a residual value of 4,000.00 over five
// years, double declining balance selected; depreciable amount 96,000.00. Every expected value is a
// hand-calculated constant, never computed by the system under test (D841). Own data in the style
// of textbook examples.
import type {
  DepreciationEntryLineExpectation,
  DepreciationRowExpectation,
  DepreciationSampleInputs,
  DepreciationScenario,
} from "./fixed-asset-depreciation-types.ts";

/** A year: opening, depreciation, accumulated, closing. */
export const year = (
  number: number,
  opening: string,
  depreciation: string,
  accumulated: string,
  closing: string,
): DepreciationRowExpectation => ({ year: number, opening, depreciation, accumulated, closing });
/** Year 1's entry: debit administrative expenses, credit accumulated depreciation. */
export const firstYearEntry = (amount: string): DepreciationEntryLineExpectation[] => [
  { account: "administrativeExpenses", side: "debit", amount },
  { account: "accumulatedDepreciation", side: "credit", amount },
];

export const fa20Inputs: DepreciationSampleInputs = {
  cost: "100000.00",
  residualValue: "4000.00",
  usefulLifeYears: "5",
  method: "doubleDeclining",
};

/** 96,000.00 × k / 5: 19,200.00 every year. */
const straightLine = [
  year(1, "100000.00", "19200.00", "19200.00", "80800.00"),
  year(2, "80800.00", "19200.00", "38400.00", "61600.00"),
  year(3, "61600.00", "19200.00", "57600.00", "42400.00"),
  year(4, "42400.00", "19200.00", "76800.00", "23200.00"),
  year(5, "23200.00", "19200.00", "96000.00", "4000.00"),
];
/** Opening × 2 / 5 for years 1–3; years 4 and 5 share 21,600.00 − 4,000.00 = 17,600.00. */
const doubleDeclining = [
  year(1, "100000.00", "40000.00", "40000.00", "60000.00"),
  year(2, "60000.00", "24000.00", "64000.00", "36000.00"),
  year(3, "36000.00", "14400.00", "78400.00", "21600.00"),
  year(4, "21600.00", "8800.00", "87200.00", "12800.00"),
  year(5, "12800.00", "8800.00", "96000.00", "4000.00"),
] as const;
const [ddb1, ddb2, , , ddb5] = doubleDeclining;
/** 96,000.00 × 5/15, 4/15, 3/15, 2/15, 1/15. */
const sumOfYears = [
  year(1, "100000.00", "32000.00", "32000.00", "68000.00"),
  year(2, "68000.00", "25600.00", "57600.00", "42400.00"),
  year(3, "42400.00", "19200.00", "76800.00", "23200.00"),
  year(4, "23200.00", "12800.00", "89600.00", "10400.00"),
  year(5, "10400.00", "6400.00", "96000.00", "4000.00"),
];

export const fa20FixedAssetDepreciation: DepreciationScenario = {
  id: "FA-20",
  title: "固定资产折旧方法 / Depreciation methods",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["11 Long-Term Assets"] },
    { book: "chuji-shiwu", chapters: ["第四章 固定资产折旧"] },
    { book: "cpa-kuaiji", chapters: ["固定资产"] },
  ],
  inputs: fa20Inputs,
  schedules: { straightLine, doubleDeclining, sumOfYears },
  expected: {
    status: "ok",
    method: "doubleDeclining",
    depreciableAmount: "96000.00",
    firstYear: { straightLine: "19200.00", doubleDeclining: "40000.00", sumOfYears: "32000.00" },
    scheduleRows: 5,
    scheduleExcerpt: [ddb1, ddb2, ddb5],
    switchYear: 4,
    cappedYear: null,
    equalYears: false,
    entry: firstYearEntry("40000.00"),
  },
};

/** The sample with some inputs changed. */
export const fa20With = (changes: Partial<DepreciationSampleInputs>): DepreciationSampleInputs => ({
  ...fa20Inputs,
  ...changes,
});
