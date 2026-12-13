// FA-27 (FAMA-54, D1183): the task book's contrasts 2–6 and 10–13 (case 1 is the sample, cases
// 7–9 the field errors beside it), every key by hand and checked by an exact-fraction script
// (D841, rule 34). Each is the counterexample to some claim value: equal (2, 12), no fall (3, 5,
// 12), lower (4, 10), cumulative rounding (5, 12), a fall every year yet higher (6), the widest
// inputs (10, 11) and the widest single-year difference (13).
import {
  fa27Expectation as expected,
  fa27Loss as loss,
  fa27NoLoss as noLoss,
  withFa27,
} from "./fa27-investment-property.ts";
import type { InvestmentPropertyContrast } from "./investment-property-types.ts";

const times = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
/** `count` pairs of `first` then `second`. */
const alternate = <T>(count: number, first: T, second: T): T[] =>
  times(count, [first, second]).flat();
const wide = "999999999.99";
const sampleDepreciation = times(3, "500000.00");

export const fa27Contrasts = {
  // 2. Each year falls by 500,000.00, exactly the depreciation: no difference at all.
  equal: {
    inputs: withFa27({ fairValues: ["9500000.00", "9000000.00", "8500000.00"] }),
    expected: expected(
      {
        depreciation: sampleDepreciation,
        changes: times(3, "-500000.00"),
        differences: times(3, "0.00"),
      },
      { costDepreciation: "1500000.00", fairValueChange: "-1500000.00", difference: "0.00" },
      { costCarrying: "8500000.00", fairValue: "8500000.00" },
      { cumulative: "equal", ...loss(1, 3) },
    ),
  },
  // 3. The fair value stays at cost: the difference is the depreciation.
  flat: {
    inputs: withFa27({ fairValues: times(3, "10000000.00") }),
    expected: expected(
      {
        depreciation: sampleDepreciation,
        changes: times(3, "0.00"),
        differences: times(3, "500000.00"),
      },
      { costDepreciation: "1500000.00", fairValueChange: "0.00", difference: "1500000.00" },
      { costCarrying: "8500000.00", fairValue: "10000000.00" },
      { cumulative: "fvHigher", ...noLoss },
    ),
  },
  // 4. Each year falls by 1,000,000.00, twice the depreciation.
  lower: {
    inputs: withFa27({ fairValues: ["9000000.00", "8000000.00", "7000000.00"] }),
    expected: expected(
      {
        depreciation: sampleDepreciation,
        changes: times(3, "-1000000.00"),
        differences: times(3, "-500000.00"),
      },
      { costDepreciation: "1500000.00", fairValueChange: "-3000000.00", difference: "-1500000.00" },
      { costCarrying: "8500000.00", fairValue: "7000000.00" },
      { cumulative: "fvLower", ...loss(1, 3) },
    ),
  },
  // 5. 100,000,000 cents / 3 = 33,333,333.33…: cumulative rounding gives .33, .34, .33.
  thirds: {
    inputs: withFa27({ cost: "1000000.00", life: "3", fairValues: times(3, "1000000.00") }),
    expected: expected(
      {
        depreciation: ["333333.33", "333333.34", "333333.33"],
        changes: times(3, "0.00"),
        differences: ["333333.33", "333333.34", "333333.33"],
      },
      { costDepreciation: "1000000.00", fairValueChange: "0.00", difference: "1000000.00" },
      { costCarrying: "0.00", fairValue: "1000000.00" },
      { cumulative: "fvHigher", ...noLoss },
    ),
  },
  // 6. (1,000,000 − 100,000) / 2 = 450,000 a year; both years fall, by less than that.
  fallsYetHigher: {
    inputs: withFa27({
      cost: "1000000.00",
      residual: "100000.00",
      life: "2",
      fairValues: ["950000.00", "550000.00"],
    }),
    expected: expected(
      {
        depreciation: times(2, "450000.00"),
        changes: ["-50000.00", "-400000.00"],
        differences: ["400000.00", "50000.00"],
      },
      { costDepreciation: "900000.00", fairValueChange: "-450000.00", difference: "450000.00" },
      { costCarrying: "100000.00", fairValue: "550000.00" },
      { cumulative: "fvHigher", ...loss(1, 2) },
    ),
  },
  // 10. The widest cost over 50 years: 20,000,000.00 a year; the fair value drops to nil at once.
  widest: {
    inputs: withFa27({ cost: wide, life: "50", fairValues: times(10, "0.00") }),
    expected: expected(
      {
        depreciation: times(10, "20000000.00"),
        changes: ["-999999999.99", ...times(9, "0.00")],
        differences: ["-979999999.99", ...times(9, "20000000.00")],
      },
      {
        costDepreciation: "200000000.00",
        fairValueChange: "-999999999.99",
        difference: "-799999999.99",
      },
      { costCarrying: "799999999.99", fairValue: "0.00" },
      { cumulative: "fvLower", ...loss(1, 1) },
    ),
  },
  // 11. As 10, the fair value swinging between nil and the widest amount five times.
  swings: {
    inputs: withFa27({ cost: wide, life: "50", fairValues: alternate(5, "0.00", wide) }),
    expected: expected(
      {
        depreciation: times(10, "20000000.00"),
        changes: alternate(5, "-999999999.99", wide),
        differences: alternate(5, "-979999999.99", "1019999999.99"),
      },
      { costDepreciation: "200000000.00", fairValueChange: "0.00", difference: "200000000.00" },
      { costCarrying: "799999999.99", fairValue: wide },
      { cumulative: "fvHigher", ...loss(1, 5) },
    ),
  },
  // 12. One cent over 50 years rounds to nil in year 1: the only `equal` with no fall.
  tiny: {
    inputs: withFa27({ cost: "0.02", residual: "0.01", life: "50", fairValues: ["0.02"] }),
    expected: expected(
      { depreciation: ["0.00"], changes: ["0.00"], differences: ["0.00"] },
      { costDepreciation: "0.00", fairValueChange: "0.00", difference: "0.00" },
      { costCarrying: "0.02", fairValue: "0.02" },
      { cumulative: "equal", ...noLoss },
    ),
  },
  // 13. 99,999,999,999 cents over 2 years: 500,000,000.00 then 499,999,999.99; year 2's
  // difference 999,999,999.99 + 499,999,999.99 is the widest a single year can be.
  widestYear: {
    inputs: withFa27({ cost: wide, life: "2", fairValues: ["0.00", wide] }),
    expected: expected(
      {
        depreciation: ["500000000.00", "499999999.99"],
        changes: ["-999999999.99", wide],
        differences: ["-499999999.99", "1499999999.98"],
      },
      { costDepreciation: wide, fairValueChange: "0.00", difference: wide },
      { costCarrying: "0.00", fairValue: wide },
      { cumulative: "fvHigher", ...loss(1, 1) },
    ),
  },
} as const satisfies Record<string, InvestmentPropertyContrast>;
