// FA-25 (FAMA-50, D1149): the task book's contrasts 2–12″ (case 1 is the sample), every key by
// hand (D841); each is the counterexample to some claim value: the suspension (2, 2′, 7), the cap
// exactly and by a cent either way (2e–2e″, 5), no interest (5′, 12″), no specific or general
// borrowing (3, 4), no excess (6), part of the year (7, 8), the idle-yield boundary (9), nothing
// capitalised (10), the limits (11) and the smallest roundings (12, 12′).
import type { BorrowingCostsContrast } from "./borrowing-costs-types.ts";
import { fa25Inputs } from "./fa25-borrowing-costs.ts";
import {
  atCapGeneral,
  eightMonths,
  expected,
  MAX,
  noRows,
  oneGeneral,
  sampleGeneral,
  sampleSpecific,
  singleMonth,
  smallest,
  threeMonths,
  wholeYear,
  wholeYearGeneral,
  wholeYearSpecific,
} from "./fa25-borrowing-costs-builders.ts";

export const fa25Contrasts = {
  // 2. May–July is three months: not suspended. W = 500,000 × 9 / 12 + 1,500,000 × 4 / 12.
  threeMonths: {
    inputs: threeMonths,
    expected: expected(
      wholeYear({ suspension: "notLongEnough" }),
      wholeYearSpecific,
      wholeYearGeneral,
      ["175750.00", "280500.00"],
    ),
  },
  // 2′. Four months, but a normal interruption: not suspended either.
  normal: {
    inputs: { ...fa25Inputs, interruption: { from: "5", to: "8", abnormal: false } },
    expected: expected(wholeYear({ suspension: "normal" }), wholeYearSpecific, wholeYearGeneral, [
      "175750.00",
      "280500.00",
    ]),
  },
  // 2e. 875,000 × 6.8% = 59,500 = A exactly.
  atCap: {
    inputs: oneGeneral("875000.00", "6.8"),
    expected: expected(
      wholeYear({ suspension: "notLongEnough", general: "atCap" }),
      wholeYearSpecific,
      atCapGeneral,
      ["175750.00", "0.00"],
    ),
  },
  // 2e′. Ig* 59,500.00068 > A 59,500: the same shown figures, below the cap.
  aCentMore: {
    inputs: oneGeneral("875000.01", "6.8"),
    expected: expected(
      wholeYear({ suspension: "notLongEnough" }),
      wholeYearSpecific,
      atCapGeneral,
      ["175750.00", "0.00"],
    ),
  },
  // 2e″. Ig* 59,499.99932 < A 59,500: the same shown figures, capped.
  aCentLess: {
    inputs: oneGeneral("874999.99", "6.8"),
    expected: expected(
      wholeYear({ suspension: "notLongEnough", general: "capped" }),
      wholeYearSpecific,
      atCapGeneral,
      ["175750.00", "0.00"],
    ),
  },
  // 5′. One general borrowing at 0%: nothing to capitalise.
  generalAtZero: {
    inputs: { ...fa25Inputs, general: [{ principal: "1000000.00", rate: "0" }] },
    expected: expected(
      eightMonths({ general: "noInterest" }),
      sampleSpecific,
      ["0.00", "0.0000", "708333.33", "0.00", "0.00"],
      ["76250.00", "40000.00"],
    ),
  },
  // 3. No specific borrowing: W = (1,500,000 × 3 + 2,500,000 × 0 + 4,000,000 × 4) / 12 over the
  // eight months; × 6.8% = 130,333.33.
  noSpecific: {
    inputs: { ...fa25Inputs, specific: { principal: "0.00", rate: "6", idleYield: "0" } },
    expected: expected(
      eightMonths({
        specific: "absent",
        idle: "notApplicable",
        specificAllocation: "notApplicable",
      }),
      ["0.00", "0.00", "0.00", "0.00", "0.00"],
      ["340000.00", "6.8000", "1916666.67", "130333.33", "209666.67"],
      ["130333.33", "209666.67"],
    ),
  },
  // 4. Excess expenditure but no general borrowing row.
  noGeneral: {
    inputs: { ...fa25Inputs, general: [] },
    expected: expected(
      eightMonths({ general: "noGeneralBorrowing" }),
      sampleSpecific,
      ["0.00", null, "708333.33", "0.00", "0.00"],
      ["76250.00", "40000.00"],
    ),
  },
  // 5. 200,000 at 10%: A 70,833.33 is limited to the interest of 20,000.
  capped: {
    inputs: { ...fa25Inputs, general: [{ principal: "200000.00", rate: "10" }] },
    expected: expected(
      eightMonths({ general: "capped" }),
      sampleSpecific,
      ["20000.00", "10.0000", "708333.33", "20000.00", "0.00"],
      ["96250.00", "40000.00"],
    ),
  },
  // 6. Ps 5,000,000 covers every month's spending. Ic 200,000; Y = (3.5 + 3.5 + 3.5 + 2.5 + 1
  // × 4) million × 0.25% = 42,500.
  noExcess: {
    inputs: { ...fa25Inputs, specific: { ...fa25Inputs.specific, principal: "5000000.00" } },
    expected: expected(
      eightMonths({ general: "noExcess" }),
      ["300000.00", "200000.00", "42500.00", "157500.00", "100000.00"],
      ["340000.00", "6.8000", "0.00", "0.00", "340000.00"],
      ["157500.00", "440000.00"],
    ),
  },
  // 7. April to September, no interruption: k 6; Y = 500,000 × 0.25% × 2; W = 3,500,000 / 12.
  midYear: {
    inputs: {
      ...fa25Inputs,
      start: "4",
      end: "9",
      interruption: null,
      expenditures: [
        { month: "4", amount: "1500000.00" },
        { month: "6", amount: "1000000.00" },
        { month: "9", amount: "1500000.00" },
      ],
    },
    expected: expected(
      { months: 6, suspended: [], claims: { suspension: "noneEntered" } },
      ["120000.00", "60000.00", "2500.00", "57500.00", "60000.00"],
      ["340000.00", "6.8000", "291666.67", "19833.33", "320166.67"],
      ["77333.33", "380166.67"],
    ),
  },
  // 8. December only, the funds spent in it: no idle income; W = 1,000,000 / 12.
  december: {
    inputs: singleMonth("12", "3000000.00"),
    expected: expected(
      { months: 1, suspended: [], claims: { suspension: "noneEntered", idle: "noIdleFunds" } },
      ["120000.00", "10000.00", "0.00", "10000.00", "110000.00"],
      ["340000.00", "6.8000", "83333.33", "5666.67", "334333.33"],
      ["15666.67", "444333.33"],
    ),
  },
  // 9. i × 12 = rs: allowed. Y = 500,000 × 0.5% × 3.
  idleAtRate: {
    inputs: { ...fa25Inputs, specific: { ...fa25Inputs.specific, idleYield: "0.5" } },
    expected: expected(
      eightMonths(),
      ["120000.00", "80000.00", "7500.00", "72500.00", "40000.00"],
      sampleGeneral,
      ["120666.67", "331833.33"],
    ),
  },
  // 10. May to August, all suspended: k 0; everything is expensed.
  allSuspended: {
    inputs: { ...singleMonth("5", "3000000.00"), end: "8", interruption: fa25Inputs.interruption },
    expected: expected(
      {
        months: 0,
        suspended: [5, 6, 7, 8],
        claims: {
          period: "none",
          idle: "noCapitalisedMonths",
          specificAllocation: "noCapitalisedMonths",
          general: "noCapitalisedMonths",
        },
      },
      ["120000.00", "0.00", "0.00", "0.00", "120000.00"],
      ["340000.00", "6.8000", "0.00", "0.00", "340000.00"],
      ["0.00", "460000.00"],
    ),
  },
  // 11. Every field at its limit: W = 4 × MAX, capped at 3 × MAX of interest.
  largest: {
    inputs: {
      ...fa25Inputs,
      interruption: null,
      specific: { principal: MAX, rate: "100", idleYield: "8.33" },
      general: Array.from({ length: 3 }, () => ({ principal: MAX, rate: "100" })),
      expenditures: Array.from({ length: 5 }, () => ({ month: "1", amount: MAX })),
    },
    expected: expected(
      wholeYear({ suspension: "noneEntered", idle: "noIdleFunds", general: "capped" }),
      [MAX, MAX, "0.00", MAX, "0.00"],
      ["2999999999.97", "100.0000", "3999999999.96", "2999999999.97", "0.00"],
      ["3999999999.96", "0.00"],
    ),
  },
  // 12. 100 at 1% for a month: Ic 0.0833… → 0.08; nothing idle is earned at 0%.
  smallest: {
    inputs: smallest("0", "100.00"),
    expected: expected(
      {
        months: 1,
        suspended: [],
        claims: { suspension: "noneEntered", idle: "noYield", general: "noExcess" },
      },
      ["1.00", "0.08", "0.00", "0.08", "0.92"],
      noRows,
      ["0.08", "0.92"],
    ),
  },
  // 12′. 0.01 idle for a month at 0.01%: positive, though Y shows 0.00.
  smallestIdle: {
    inputs: smallest("0.01", "99.99"),
    expected: expected(
      { months: 1, suspended: [], claims: { suspension: "noneEntered", general: "noExcess" } },
      ["1.00", "0.08", "0.00", "0.08", "0.92"],
      noRows,
      ["0.08", "0.92"],
    ),
  },
  // 12″. The specific borrowing at 0%: no interest of its own.
  specificAtZero: {
    inputs: { ...fa25Inputs, specific: { ...fa25Inputs.specific, rate: "0", idleYield: "0" } },
    expected: expected(
      eightMonths({ idle: "noYield", specificAllocation: "noInterest" }),
      ["0.00", "0.00", "0.00", "0.00", "0.00"],
      sampleGeneral,
      ["48166.67", "291833.33"],
    ),
  },
} as const satisfies Record<string, BorrowingCostsContrast>;
