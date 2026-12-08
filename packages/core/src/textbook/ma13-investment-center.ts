// MA-13 (FAMA-26, D1007): an investment centre whose manager, judged by ROI, would turn down a
// project that is good for the company. Own data in the style of textbook examples; every expected
// value is a hand-calculated constant, never computed by the system under test (D841).
import type {
  InvestmentCenterContrast,
  InvestmentCenterExpectation,
  InvestmentCenterSampleInputs,
  InvestmentCenterScenario,
} from "./investment-center-types.ts";

const centre: InvestmentCenterSampleInputs = {
  sales: "2000000.00",
  operatingIncome: "200000.00",
  averageAssets: "1000000.00",
  requiredRate: "15.00",
  projectInvestment: "300000.00",
  projectIncome: "54000.00",
};
const withProject = (projectIncome: string): InvestmentCenterSampleInputs => ({
  ...centre,
  projectIncome,
});

// Now: 200,000 / 2,000,000 = 10 %, 2,000,000 / 1,000,000 = 2 times, ROI 20 %, required 15 % of
// 1,000,000 = 150,000, residual income 50,000. Every case below but 5 keeps this centre.
const current: InvestmentCenterExpectation["current"] = {
  margin: "10.00",
  turnover: "2.00",
  roi: "20.00",
  requiredReturn: "150000.00",
  residualIncome: "50000.00",
};
const verdict = (accept: boolean) => (accept ? "accept" : "reject");
/** A 300,000 project: its ROI and residual income, then the centre after accepting it. */
const projectCase = (
  [projectRoi, projectRi]: readonly [string, string],
  [operatingIncome, roi, residualIncome, roiChange]: readonly [string, string, string, string],
  [byRoi, byRi]: readonly [boolean, boolean],
): InvestmentCenterExpectation => ({
  current,
  project: { roi: projectRoi, requiredReturn: "45000.00", residualIncome: projectRi },
  after: {
    operatingIncome,
    averageAssets: "1300000.00",
    roi,
    requiredReturn: "195000.00",
    residualIncome,
    roiChange,
    residualIncomeChange: projectRi,
  },
  decision: {
    byRoi: verdict(byRoi),
    byResidualIncome: verdict(byRi),
    goalConflict: byRoi !== byRi,
  },
});
const noProject = { projectInvestment: "", projectIncome: "" } as const;
/** A centre with no project: its margin, turnover and ROI, then required return and RI. */
const currentOnly = (
  [margin, turnover, roi]: readonly [string, string, string],
  [requiredReturn, residualIncome]: readonly [string, string],
): InvestmentCenterExpectation => ({
  current: { margin, turnover, roi, requiredReturn, residualIncome },
  project: null,
  after: null,
  decision: null,
});
/** Case 7's small centre: sales 1,000, income 100, a 15 % required rate, no project. */
const small: InvestmentCenterSampleInputs = {
  ...centre,
  ...noProject,
  sales: "1000.00",
  operatingIncome: "100.00",
};

export const ma13InvestmentCenter: InvestmentCenterScenario = {
  id: "MA-13",
  title: "一个事业部的投资报酬率与剩余收益 / A division's ROI and residual income",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["9 Responsibility Accounting and Decentralization"] },
    { book: "renda-guanli", chapters: ["业绩评价"] },
    { book: "cpa-caiwu-chengben", chapters: ["业绩评价"] },
  ],
  inputs: centre,
  // Project 54,000 / 300,000 = 18 % (> 15 % required, < 20 % now); 54,000 − 45,000 = 9,000.
  // After: 254,000 / 1,300,000 = 19.538… % → 19.54, change −0.46; RI 59,000. ROI rejects.
  expected: projectCase(
    ["18.00", "9000.00"],
    ["254000.00", "19.54", "59000.00", "-0.46"],
    [false, true],
  ),
};

/** The task book's contrast cases 1–8 with 7b and 7c (D1007). */
export const ma13Contrasts = {
  // 1. 66,000: 22 % and 21,000; 266,000 / 1,300,000 = 20.4615… % → 20.46 (+0.46). Both accept.
  bothAccept: {
    inputs: withProject("66000.00"),
    expected: projectCase(
      ["22.00", "21000.00"],
      ["266000.00", "20.46", "71000.00", "0.46"],
      [true, true],
    ),
  },
  // 2. 36,000: 12 % and −9,000; 236,000 / 1,300,000 = 18.1538… % → 18.15 (−1.85). Both reject.
  bothReject: {
    inputs: withProject("36000.00"),
    expected: projectCase(
      ["12.00", "-9000.00"],
      ["236000.00", "18.15", "41000.00", "-1.85"],
      [false, false],
    ),
  },
  // 3. 60,000: 20 % exactly; 260,000 / 1,300,000 = 20 % exactly, equal, so ROI accepts.
  roiEqual: {
    inputs: withProject("60000.00"),
    expected: projectCase(
      ["20.00", "15000.00"],
      ["260000.00", "20.00", "65000.00", "0.00"],
      [true, true],
    ),
  },
  // 4. 45,000: 15 % and residual income exactly 0, so RI accepts; 245,000 / 1,300,000 =
  // 18.846… % → 18.85 (−1.1538… → −1.15), so ROI rejects.
  residualIncomeZero: {
    inputs: withProject("45000.00"),
    expected: projectCase(
      ["15.00", "0.00"],
      ["245000.00", "18.85", "50000.00", "-1.15"],
      [false, true],
    ),
  },
  // 5. A loss of 50,000 and no project: −2.5 %, 2 times, −5 %; 150,000 required; RI −200,000.
  lossNoProject: {
    inputs: { ...centre, operatingIncome: "-50000.00", ...noProject },
    expected: currentOnly(["-2.50", "2.00", "-5.00"], ["150000.00", "-200000.00"]),
  },
  // 6. The reverse conflict. Income 100,000: 5 %, ROI 10 %, RI −50,000. The 36,000 project earns
  // 12 % (< 15 % required, RI −9,000), yet 136,000 / 1,300,000 = 10.4615… % → 10.46 (+0.46), so
  // a manager judged by ROI accepts what residual income rejects.
  reverseConflict: {
    inputs: { ...withProject("36000.00"), operatingIncome: "100000.00" },
    expected: {
      ...projectCase(
        ["12.00", "-9000.00"],
        ["136000.00", "10.46", "-59000.00", "0.46"],
        [true, false],
      ),
      current: { ...current, margin: "5.00", roi: "10.00", residualIncome: "-50000.00" },
    },
  },
  // 7. Precision: 15 % of 333.33 is exactly 49.9995 and 100 − 49.9995 = 50.0005; both show 50.00.
  // 1,000 / 333.33 = 3.00003 times; 100 / 333.33 = 30.0003 %.
  precision: {
    inputs: { ...small, averageAssets: "333.33" },
    expected: currentOnly(["10.00", "3.00", "30.00"], ["50.00", "50.00"]),
  },
  // 7, second set: 100 / 300 = 1/3 → 33.33 %; 1,000 / 300 = 3.33 times; 45.00 required, RI 55.00.
  oneThird: {
    inputs: { ...small, averageAssets: "300.00" },
    expected: currentOnly(["10.00", "3.33", "33.33"], ["45.00", "55.00"]),
  },
  // 7b. 15 % of 333.30 is exactly 49.995 → 50.00 and 100 − 49.995 = 50.005 → 50.01 (half away from
  // zero): the two shown add to 100.01, a cent above the shown income, by rounding alone.
  shownCentApart: {
    inputs: { ...small, averageAssets: "333.30" },
    expected: currentOnly(["10.00", "3.00", "30.00"], ["50.00", "50.01"]),
  },
  // 7c. As 7b with a loss of 100: −100 − 49.995 = −149.995 → −150.00 (half away from zero).
  negativeHalf: {
    inputs: { ...small, averageAssets: "333.30", operatingIncome: "-100.00" },
    expected: currentOnly(["-10.00", "3.00", "-30.00"], ["50.00", "-150.00"]),
  },
  // 8. Only one project field filled: the whole-set rule refuses it.
  projectIncomplete: {
    inputs: { ...centre, projectIncome: "" },
    expected: { status: "invalid", issues: [{ code: "project_incomplete" }] },
  },
} as const satisfies Record<string, InvestmentCenterContrast>;
