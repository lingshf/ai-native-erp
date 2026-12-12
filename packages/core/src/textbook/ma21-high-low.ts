// MA-21 (FAMA-51, D1166): the high-low method. A workshop's maintenance cost against machine hours
// over six periods; the highest activity is period 4 (7,000 hours, 21,000.00) and the lowest
// period 3 (3,000 hours, 12,600.00), so b = 8,400 / 4,000 = 2.1000 a hour and a = 21,000 −
// 14,700 = 6,300.00; at 6,500 hours y0 = 6,300 + 13,650 = 19,950.00. Own data in the style of
// textbook examples; every expected value is a hand-calculated constant checked by an
// exact-fraction script, never computed by the system under test (D841).
import type { HighLowSampleInputs, HighLowScenario } from "./high-low-types.ts";

/** The sample's six periods; the contrasts change one cell of them. */
export const ma21Rows = [
  { activity: "4000", cost: "15000.00" },
  { activity: "5500", cost: "17800.00" },
  { activity: "3000", cost: "12600.00" },
  { activity: "7000", cost: "21000.00" },
  { activity: "6000", cost: "19700.00" },
  { activity: "4500", cost: "16300.00" },
] as const;

export const ma21Inputs = {
  rows: ma21Rows,
  forecast: "6500",
} as const satisfies HighLowSampleInputs;

/** The sample with one period's cell changed (`period` counts from 1). */
export function withMa21Cell(
  period: number,
  cell: Partial<{ activity: string; cost: string }>,
): HighLowSampleInputs {
  const rows = ma21Rows.map((row, at) => (at === period - 1 ? { ...row, ...cell } : row));
  return { ...ma21Inputs, rows };
}

export const ma21HighLow: HighLowScenario = {
  id: "MA-21",
  title: "高低点法 / High-low method",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["2 Building Blocks of Managerial Accounting"] },
    { book: "renda-guanli", chapters: ["第二章 成本性态分析"] },
    { book: "cpa-caiwu-chengben", chapters: ["成本性态分析"] },
  ],
  inputs: ma21Inputs,
  expected: {
    status: "calculated",
    high: { row: 4, activity: "7000", cost: "21000.00" },
    low: { row: 3, activity: "3000", cost: "12600.00" },
    variableRate: "2.1000",
    fixedCost: "6300.00",
    forecastCost: "19950.00",
    claims: {
      variable: "positive",
      fixed: "positive",
      extremes: "same",
      prediction: "withinRange",
    },
  },
};

/** Case 11: period 1 at 7,000 hours ties period 4 for the highest activity. */
export const ma21Tie = withMa21Cell(1, { activity: "7000" });
/** A field error per rule: a blank activity, a fraction of an hour and a cost of three places. */
export const ma21FieldErrors = {
  ...ma21Inputs,
  rows: [
    { activity: "", cost: "15000.00" },
    { activity: "5500.5", cost: "17800.00" },
    ...ma21Rows.slice(2, 3),
    { activity: "7000", cost: "1.234" },
  ],
} as const satisfies HighLowSampleInputs;
