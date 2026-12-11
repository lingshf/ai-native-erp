// FA-22 (FAMA-43, D1129): research and development spending and the intangible asset it forms.
// Research 300,000.00 and development not meeting the capitalisation criteria 200,000.00 are
// expensed; development meeting them, 1,200,000.00, is a 10-year intangible asset ready for use in
// April of year 1 and amortised from that month (9 months in year 1). At the end of year 3 the
// carrying amount 870,000.00 is above the recoverable 800,000.00: a 70,000.00 impairment, then
// 800,000.00 over the 87 months left. Own data in the style of textbook examples; every expected
// value is a hand-calculated constant, never computed by the system under test (D841).
import type {
  IntangibleAssetSampleInputs,
  IntangibleAssetScenario,
  IntangibleYearExpectation,
} from "./intangible-asset-types.ts";

/** One expected year: number, months, amortisation, impairment loss, carrying amount at year end. */
export const year = (
  seq: number,
  months: number,
  amortisation: string,
  impairment: string,
  carryingEnd: string,
): IntangibleYearExpectation => ({ seq, months, amortisation, impairment, carryingEnd });

/** The sample's input; the contrasts change one or two fields of it. */
export const fa22Inputs: IntangibleAssetSampleInputs = {
  research: "300000.00",
  developmentExpensed: "200000.00",
  developmentCapitalised: "1200000.00",
  lifeYears: "10",
  startMonth: "4",
  impairment: { year: "3", recoverable: "800000.00" },
};

/** The sample's spending split, shared by every contrast that keeps the amounts. */
export const fa22Expensed = {
  research: "300000.00",
  development: "200000.00",
  total: "500000.00",
};

/** Years 1–2 before any test: 1,200,000 × 9 / 120 and × 12 / 120. */
export const fa22FirstYears = [
  year(1, 9, "90000.00", "0.00", "1110000.00"),
  year(2, 12, "120000.00", "0.00", "990000.00"),
];

export const fa22IntangibleAsset: IntangibleAssetScenario = {
  id: "FA-22",
  title: "无形资产与研发支出 / Intangible assets and R&D spending",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["11 Long-Term Assets"] },
    { book: "cpa-kuaiji", chapters: ["无形资产"] },
  ],
  names: { zh: "新型电池管理软件", en: "Battery management software" },
  inputs: fa22Inputs,
  expected: {
    status: "ok",
    expensed: fa22Expensed,
    capitalised: "1200000.00",
    lifeYears: 10,
    startMonth: 4,
    years: [
      ...fa22FirstYears,
      // Year 3 ends at 870,000 before the test; 870,000 − 800,000 = 70,000 written off.
      year(3, 12, "120000.00", "70000.00", "800000.00"),
      // 800,000 over [12 × 7, 3]: 110,344.827… each, the 6 cents left to years 4–9 (input order).
      year(4, 12, "110344.83", "0.00", "689655.17"),
      year(5, 12, "110344.83", "0.00", "579310.34"),
      year(6, 12, "110344.83", "0.00", "468965.51"),
      year(7, 12, "110344.83", "0.00", "358620.68"),
      year(8, 12, "110344.83", "0.00", "248275.85"),
      year(9, 12, "110344.83", "0.00", "137931.02"),
      year(10, 12, "110344.82", "0.00", "27586.20"),
      year(11, 3, "27586.20", "0.00", "0.00"),
    ],
    impairment: {
      year: 3,
      recoverable: "800000.00",
      carryingBefore: "870000.00",
      loss: "70000.00",
    },
    // 300,000 + 200,000 + 90,000
    firstYearExpense: "590000.00",
  },
};
