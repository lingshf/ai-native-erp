// FA-20 (FAMA-38, D1086): the task book's contrasts 1–8c, each the sample with some inputs
// changed. Every expected value is a hand-calculated constant (D841); each method's years add up
// to the depreciable amount D = C − R.
import { fa20With, firstYearEntry, year } from "./fa20-fixed-asset-depreciation.ts";
import type {
  DepreciationByMethodExpectation,
  DepreciationContextExpectation,
  DepreciationContrast,
  DepreciationSampleInputs,
} from "./fixed-asset-depreciation-types.ts";

const repeated = (amount: string, years: number) => Array.from({ length: years }, () => amount);

export const fa20Contrasts: Record<
  "rounding" | "oneYear" | "twoYears" | "capped" | "noResidual" | "cent" | "twoCents" | "fourYears",
  DepreciationContrast
> = {
  // 1. 1,000.00 over 3: straight-line running totals 333.33 / 666.67 / 1,000.00, so its years are
  // not all equal (round(D / 3) × 3 would be 999.99).
  rounding: {
    inputs: fa20With({ cost: "1000.00", residualValue: "0.00", usefulLifeYears: "3" }),
    depreciation: {
      straightLine: ["333.33", "333.34", "333.33"],
      doubleDeclining: ["666.67", "166.67", "166.66"], // years 2–3 share 333.33
      sumOfYears: ["500.00", "333.33", "166.67"],
    },
    switchYear: 2,
    cappedYear: null,
    equalYears: false,
  },
  // 2. One year: year 1 is the switch year; every method charges D = 4,500.00.
  oneYear: {
    inputs: fa20With({ cost: "5000.00", residualValue: "500.00", usefulLifeYears: "1" }),
    depreciation: {
      straightLine: ["4500.00"],
      doubleDeclining: ["4500.00"],
      sumOfYears: ["4500.00"],
    },
    switchYear: 1,
    cappedYear: null,
    equalYears: true,
  },
  // 3. Two years: double declining is straight line; sum of years 2/3 and 1/3 of 9,000.00.
  twoYears: {
    inputs: fa20With({ cost: "10000.00", residualValue: "1000.00", usefulLifeYears: "2" }),
    depreciation: {
      straightLine: repeated("4500.00", 2),
      doubleDeclining: repeated("4500.00", 2),
      sumOfYears: ["6000.00", "3000.00"],
    },
    switchYear: 1,
    cappedYear: null,
    equalYears: true,
  },
  // 4. Residual 30,000.00: year 3's 14,400.00 is cut to 36,000.00 − 30,000.00 = 6,000.00.
  capped: {
    inputs: fa20With({ residualValue: "30000.00" }),
    depreciation: {
      straightLine: repeated("14000.00", 5),
      doubleDeclining: ["40000.00", "24000.00", "6000.00", "0.00", "0.00"],
      sumOfYears: ["23333.33", "18666.67", "14000.00", "9333.33", "4666.67"],
    },
    switchYear: 4,
    cappedYear: 3,
    equalYears: false,
  },
  // 5. No residual over 4: double declining switches in year 3 and shares 2,500.00.
  noResidual: {
    inputs: fa20With({ cost: "10000.00", residualValue: "0.00", usefulLifeYears: "4" }),
    depreciation: {
      straightLine: repeated("2500.00", 4),
      doubleDeclining: ["5000.00", "2500.00", "1250.00", "1250.00"],
      sumOfYears: ["4000.00", "3000.00", "2000.00", "1000.00"],
    },
    switchYear: 3,
    cappedYear: null,
    equalYears: false,
  },
  // 8. One cent over 3, straight line selected: year 1 is 0.00, so there is no entry.
  cent: {
    inputs: { cost: "0.01", residualValue: "0.00", usefulLifeYears: "3", method: "straightLine" },
    depreciation: {
      straightLine: ["0.00", "0.01", "0.00"],
      doubleDeclining: ["0.01", "0.00", "0.00"],
      sumOfYears: ["0.01", "0.00", "0.00"],
    },
    switchYear: null,
    cappedYear: null,
    equalYears: false,
  },
  // 8b. Two cents over 3, sum of years selected.
  twoCents: {
    inputs: { cost: "0.02", residualValue: "0.00", usefulLifeYears: "3", method: "sumOfYears" },
    depreciation: {
      straightLine: ["0.01", "0.00", "0.01"],
      doubleDeclining: ["0.01", "0.01", "0.00"],
      sumOfYears: ["0.01", "0.01", "0.00"],
    },
    switchYear: null,
    cappedYear: null,
    equalYears: false,
  },
  // 8c. One cent over 4: weights 4/3/2/1 fall, but running totals 0.4 / 0.7 / 0.9 / 1.0 cent round
  // to 0 / 1 / 1 / 1, so the shown amounts do not fall every year.
  fourYears: {
    inputs: { cost: "0.01", residualValue: "0.00", usefulLifeYears: "4", method: "sumOfYears" },
    depreciation: {
      straightLine: ["0.00", "0.01", "0.00", "0.00"],
      doubleDeclining: ["0.01", "0.00", "0.00", "0.00"],
      sumOfYears: ["0.00", "0.01", "0.00", "0.00"],
    },
    switchYear: null,
    cappedYear: null,
    equalYears: false,
  },
};

/** 6. Residual equal to the cost: `residualValue` is too large, nothing is calculated. */
export const fa20ResidualAtCost = fa20With({
  cost: "5000.00",
  residualValue: "5000.00",
  usefulLifeYears: "5",
});

const MAX = "999999999.99";
/** 7. Every amount at its widest over 50 years, double declining selected. */
export const fa20Widest: {
  readonly inputs: DepreciationSampleInputs;
  /** The years the task book lists, by method: [year, depreciation]. */
  readonly listedYears: DepreciationByMethodExpectation<readonly (readonly [number, string])[]>;
  readonly expected: DepreciationContextExpectation;
} = {
  inputs: fa20With({ cost: MAX, residualValue: "0.00", usefulLifeYears: "50" }),
  listedYears: {
    // round(D × k / 50): only year 26's running total rounds down a cent; the rest are 20,000,000.00.
    straightLine: [
      [1, "20000000.00"],
      [25, "20000000.00"],
      [26, "19999999.99"],
      [27, "20000000.00"],
      [50, "20000000.00"],
    ],
    // round(opening × 2 / 50) through year 48; years 49 and 50 share 140,935,105.82.
    doubleDeclining: [
      [1, "40000000.00"],
      [48, "5872296.08"],
      [49, "70467552.91"],
      [50, "70467552.91"],
    ],
    // D × 50/1275 and D × 1/1275, rounded.
    sumOfYears: [
      [1, "39215686.27"],
      [50, "784313.73"],
    ],
  },
  expected: {
    status: "ok",
    method: "doubleDeclining",
    depreciableAmount: MAX,
    firstYear: {
      straightLine: "20000000.00",
      doubleDeclining: "40000000.00",
      sumOfYears: "39215686.27",
    },
    scheduleRows: 50,
    scheduleExcerpt: [
      year(1, MAX, "40000000.00", "40000000.00", "959999999.99"),
      year(2, "959999999.99", "38400000.00", "78400000.00", "921599999.99"), // 38,399,999.9996
      year(50, "70467552.91", "70467552.91", MAX, "0.00"),
    ],
    switchYear: 49,
    cappedYear: null,
    equalYears: false,
    entry: firstYearEntry("40000000.00"),
  },
};
