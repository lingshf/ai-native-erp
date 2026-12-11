// FA-22 (FAMA-43, D1129): the task book's contrasts 2–8 (case 1 is the sample) with every key by
// hand (D841), case 9's quoted rows, and case 10's field errors. Each one is the counterexample to
// some sentence of the claim list: a January start has no year 11 (2), nothing capitalised (3), a
// recoverable amount above or equal to the carrying amount is no impairment and no write-up (4, 5),
// a full write-off leaves nothing to amortise (6), a year 1 loss is in year 1's expense (7),
// rounding still adds up to the cost (8) and the upper limits with a 51-row table (9).
import { fa22Expensed, fa22FirstYears, fa22Inputs, year } from "./fa22-intangible-asset.ts";
import type {
  IntangibleAssetContrast,
  IntangibleAssetExpectation,
  IntangibleAssetSampleInputs,
  IntangibleYearExpectation,
} from "./intangible-asset-types.ts";

const test = (testYear: string, recoverable: string) => ({ year: testYear, recoverable });
const twelve = (seq: number, amortisation: string, carryingEnd: string) =>
  year(seq, 12, amortisation, "0.00", carryingEnd);

/** Years 3–11 of the sample amortised without a loss: 120,000 a year, 30,000 in year 11. */
const unimpairedLater: IntangibleYearExpectation[] = [
  twelve(3, "120000.00", "870000.00"),
  twelve(4, "120000.00", "750000.00"),
  twelve(5, "120000.00", "630000.00"),
  twelve(6, "120000.00", "510000.00"),
  twelve(7, "120000.00", "390000.00"),
  twelve(8, "120000.00", "270000.00"),
  twelve(9, "120000.00", "150000.00"),
  twelve(10, "120000.00", "30000.00"),
  year(11, 3, "30000.00", "0.00", "0.00"),
];

/** The sample's figures amortised without a loss and not tested. */
const unimpaired: IntangibleAssetExpectation = {
  status: "ok",
  expensed: fa22Expensed,
  capitalised: "1200000.00",
  lifeYears: 10,
  startMonth: 4,
  years: [...fa22FirstYears, ...unimpairedLater],
  impairment: null,
  firstYearExpense: "590000.00",
};

/** Year 3's test at `recoverable` with the carrying 870,000 and the loss it finds. */
const yearThreeTest = (recoverable: string, loss: string) => ({
  year: 3,
  recoverable,
  carryingBefore: "870000.00",
  loss,
});

const zeroYear = (seq: number, months: number) => year(seq, months, "0.00", "0.00", "0.00");

export const fa22Contrasts: Record<
  | "januaryStart"
  | "nothingCapitalised"
  | "recoverableAbove"
  | "recoverableEqual"
  | "fullWriteOff"
  | "yearOneLoss"
  | "rounding",
  IntangibleAssetContrast
> = {
  // 2. Ready in January: ten years of 12 months, 120,000.00 each, no year 11.
  januaryStart: {
    inputs: { ...fa22Inputs, startMonth: "1", impairment: null },
    expected: {
      ...unimpaired,
      startMonth: 1,
      years: [
        twelve(1, "120000.00", "1080000.00"),
        twelve(2, "120000.00", "960000.00"),
        twelve(3, "120000.00", "840000.00"),
        twelve(4, "120000.00", "720000.00"),
        twelve(5, "120000.00", "600000.00"),
        twelve(6, "120000.00", "480000.00"),
        twelve(7, "120000.00", "360000.00"),
        twelve(8, "120000.00", "240000.00"),
        twelve(9, "120000.00", "120000.00"),
        twelve(10, "120000.00", "0.00"),
      ],
      // 300,000 + 200,000 + 120,000
      firstYearExpense: "620000.00",
    },
  },
  // 3. Nothing capitalised: every year 0, only the 500,000.00 expensed.
  nothingCapitalised: {
    inputs: { ...fa22Inputs, developmentCapitalised: "0.00", impairment: null },
    expected: {
      ...unimpaired,
      capitalised: "0.00",
      years: [
        zeroYear(1, 9),
        ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => zeroYear(n, 12)),
        zeroYear(11, 3),
      ],
      firstYearExpense: "500000.00",
    },
  },
  // 4. Recoverable 900,000 above the carrying 870,000: no loss and no write-up.
  recoverableAbove: {
    inputs: { ...fa22Inputs, impairment: test("3", "900000.00") },
    expected: { ...unimpaired, impairment: yearThreeTest("900000.00", "0.00") },
  },
  // 5. Recoverable equal to the carrying amount: no loss.
  recoverableEqual: {
    inputs: { ...fa22Inputs, impairment: test("3", "870000.00") },
    expected: { ...unimpaired, impairment: yearThreeTest("870000.00", "0.00") },
  },
  // 6. Recoverable 0: the whole 870,000 written off, nothing left to amortise.
  fullWriteOff: {
    inputs: { ...fa22Inputs, impairment: test("3", "0.00") },
    expected: {
      ...unimpaired,
      years: [
        ...fa22FirstYears,
        year(3, 12, "120000.00", "870000.00", "0.00"),
        ...[4, 5, 6, 7, 8, 9, 10].map((n) => zeroYear(n, 12)),
        zeroYear(11, 3),
      ],
      impairment: yearThreeTest("0.00", "870000.00"),
    },
  },
  // 7. Year 1's test: 1,110,000 − 1,000,000 = 110,000 lost; 1,000,000 over [12 × 9, 3] = 111
  // months, 108,108.108… a year, the 8 cents left to years 2–9.
  yearOneLoss: {
    inputs: { ...fa22Inputs, impairment: test("1", "1000000.00") },
    expected: {
      ...unimpaired,
      years: [
        year(1, 9, "90000.00", "110000.00", "1000000.00"),
        twelve(2, "108108.11", "891891.89"),
        twelve(3, "108108.11", "783783.78"),
        twelve(4, "108108.11", "675675.67"),
        twelve(5, "108108.11", "567567.56"),
        twelve(6, "108108.11", "459459.45"),
        twelve(7, "108108.11", "351351.34"),
        twelve(8, "108108.11", "243243.23"),
        twelve(9, "108108.11", "135135.12"),
        twelve(10, "108108.10", "27027.02"),
        year(11, 3, "27027.02", "0.00", "0.00"),
      ],
      impairment: {
        year: 1,
        recoverable: "1000000.00",
        carryingBefore: "1110000.00",
        loss: "110000.00",
      },
      // 300,000 + 200,000 + 90,000 + 110,000
      firstYearExpense: "700000.00",
    },
  },
  // 8. 1,000.00 over 36 months from February: 11 / 12 / 12 / 1 months; 305.555…, 333.333…,
  // 333.333…, 27.777…; the 2 cents left to the .555 and .777 remainders.
  rounding: {
    inputs: {
      research: "0.00",
      developmentExpensed: "0.00",
      developmentCapitalised: "1000.00",
      lifeYears: "3",
      startMonth: "2",
      impairment: null,
    },
    expected: {
      status: "ok",
      expensed: { research: "0.00", development: "0.00", total: "0.00" },
      capitalised: "1000.00",
      lifeYears: 3,
      startMonth: 2,
      years: [
        year(1, 11, "305.56", "0.00", "694.44"),
        twelve(2, "333.33", "361.11"),
        twelve(3, "333.33", "27.78"),
        year(4, 1, "27.78", "0.00", "0.00"),
      ],
      impairment: null,
      firstYearExpense: "305.56",
    },
  },
};

const max = "999999999.99";
/** 9. Every amount at its limit, 50 years from December, year 49's test at 0.01: 51 rows. */
export const fa22Largest = {
  inputs: {
    research: max,
    developmentExpensed: max,
    developmentCapitalised: max,
    lifeYears: "50",
    startMonth: "12",
    impairment: test("49", "0.01"),
  } satisfies IntangibleAssetSampleInputs,
  rowCount: 51,
  // 1,999,999,999.98 + 1,666,666.66
  firstYearExpense: "2001666666.64",
  rows: [
    // 999,999,999.99 × 1 / 600 = 1,666,666.666…; the cents left go to the 12-month years' .98.
    year(1, 1, "1666666.66", "0.00", "998333333.33"),
    twelve(2, "20000000.00", "978333333.33"),
    // 999,999,999.99 − 1,666,666.66 − 48 × 20,000,000 = 38,333,333.33; 0.01 recoverable.
    year(49, 12, "20000000.00", "38333333.32", "0.01"),
    twelve(50, "0.01", "0.00"),
    year(51, 11, "0.00", "0.00", "0.00"),
  ],
  loss: "38333333.32",
};

/** 10. Field errors: life 0 and month 13 out of range, year 11 of 10, a test with nothing capitalised. */
export const fa22FieldErrors: Record<
  "lifeZero" | "monthThirteen" | "yearPastLife" | "testWithoutAsset" | "empty" | "tooLarge",
  IntangibleAssetSampleInputs
> = {
  lifeZero: { ...fa22Inputs, lifeYears: "0" },
  monthThirteen: { ...fa22Inputs, startMonth: "13" },
  yearPastLife: { ...fa22Inputs, impairment: test("11", "800000.00") },
  testWithoutAsset: { ...fa22Inputs, developmentCapitalised: "0.00" },
  empty: { ...fa22Inputs, research: "" },
  tooLarge: { ...fa22Inputs, developmentExpensed: "1000000000.00" },
};
