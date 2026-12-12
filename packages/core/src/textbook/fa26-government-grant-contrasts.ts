// FA-26 (FAMA-52, D1173): the task book's contrasts 2–6 and 10–12 (case 1 is the sample, cases
// 7–9 the field errors beside it), every key by hand and checked by an exact-fraction script
// (D841, rule 34). Each is the counterexample to some claim value: the coverage (3), rounding
// differences (5, 6, 10, 12), a negative gross-method net (10, 12), one year (4), the widest
// input (10) and a grant of one cent (11).
import { fa26Columns as columns, fa26GovernmentGrant, withFa26 } from "./fa26-government-grant.ts";
import type {
  GovernmentGrantContrast,
  GovernmentGrantExpectation,
  GovernmentGrantSampleClaims,
} from "./government-grant-types.ts";

const sample = fa26GovernmentGrant.expected;

/** A result whose claims default to the sample's. */
function expected(
  figures: Omit<GovernmentGrantExpectation, "claims">,
  claims: Partial<GovernmentGrantSampleClaims> = {},
): GovernmentGrantExpectation {
  return { ...figures, claims: { ...sample.claims, ...claims } };
}

/** Rounding makes the methods differ in `years` years from year `first`. */
const roundingOnly = (first: number, years: number) => ({
  effect: "roundingOnly" as const,
  firstDifferentYear: first,
  differentYears: years,
});
/** Rounding makes the gross-method net −0.01 in `years` years from year `first`. */
const negative = (first: number, years: number) => ({
  grossNegative: "rounding" as const,
  firstNegativeYear: first,
  negativeYears: years,
});

export const fa26Contrasts = {
  // 2. R = 200,000: (1,200,000 − 200,000) / 10 = 100,000; net (1,000,000 − 600,000) / 10 = 40,000.
  residual: {
    inputs: withFa26({ residual: "200000.00" }),
    expected: expected({
      firstYear: columns("100000.00", "60000.00", "40000.00", "40000.00"),
      totals: columns("1000000.00", "600000.00", "400000.00", "400000.00"),
      years: 10,
      differences: [],
    }),
  },
  // 3. G = C − R = 1,000,000: the grant covers everything; the net method depreciates nothing.
  full: {
    inputs: withFa26({ residual: "200000.00", grant: "1000000.00" }),
    expected: expected(
      {
        firstYear: columns("100000.00", "100000.00", "0.00", "0.00"),
        totals: columns("1000000.00", "1000000.00", "0.00", "0.00"),
        years: 10,
        differences: [],
      },
      { coverage: "full" },
    ),
  },
  // 4. One year: 500,000 − 200,000 = 300,000 either way.
  oneYear: {
    inputs: withFa26({ cost: "500000.00", grant: "200000.00", life: "1" }),
    expected: expected({
      firstYear: columns("500000.00", "200000.00", "300000.00", "300000.00"),
      totals: columns("500000.00", "200000.00", "300000.00", "300000.00"),
      years: 1,
      differences: [],
    }),
  },
  // 5. 250,000 / 7 = 35,714.2857…, 100,000 / 7 = 14,285.7142…, 150,000 / 7 = 21,428.5714….
  sevenYears: {
    inputs: withFa26({ cost: "250000.00", grant: "100000.00", life: "7" }),
    expected: expected(
      {
        firstYear: columns("35714.29", "14285.71", "21428.58", "21428.57"),
        totals: columns("250000.00", "100000.00", "150000.00", "150000.00"),
        years: 7,
        differences: [
          [1, "0.01"],
          [2, "-0.01"],
          [3, "0.01"],
          [4, "-0.02"],
          [5, "0.01"],
          [6, "-0.01"],
          [7, "0.01"],
        ],
      },
      roundingOnly(1, 7),
    ),
  },
  // 6. 1,000,000 / 3 = 333,333.33…, 20,000 / 3 = 6,666.66…, 980,000 / 3 = 326,666.66….
  threeYears: {
    inputs: withFa26({ cost: "1000000.00", grant: "20000.00", life: "3" }),
    expected: expected(
      {
        firstYear: columns("333333.33", "6666.67", "326666.66", "326666.67"),
        totals: columns("1000000.00", "20000.00", "980000.00", "980000.00"),
        years: 3,
        differences: [
          [1, "-0.01"],
          [2, "0.02"],
          [3, "-0.01"],
        ],
      },
      roundingOnly(1, 3),
    ),
  },
  // 10. The widest: 99,999,999,999 and 99,999,999,998 cents over 50 years. Year 26 releases
  // 2,000,000,000 cents against 1,999,999,999 of depreciation: a gross net of −0.01.
  widest: {
    inputs: withFa26({ cost: "999999999.99", grant: "999999999.98", life: "50" }),
    expected: expected(
      {
        firstYear: columns("20000000.00", "20000000.00", "0.00", "0.00"),
        totals: columns("999999999.99", "999999999.98", "0.01", "0.01"),
        years: 50,
        differences: [
          [13, "0.01"],
          [25, "-0.01"],
          [26, "-0.01"],
          [38, "0.01"],
        ],
      },
      { ...roundingOnly(13, 4), ...negative(26, 1) },
    ),
  },
  // 11. A grant of one cent is spread too: 0.00, 0.01, 0.00, the same as the net method's change.
  oneCent: {
    inputs: withFa26({ cost: "999999999.99", grant: "0.01", life: "3" }),
    expected: expected({
      firstYear: columns("333333333.33", "0.00", "333333333.33", "333333333.33"),
      totals: columns("999999999.99", "0.01", "999999999.98", "999999999.98"),
      years: 3,
      differences: [],
    }),
  },
  // 12. Two cents over three years: depreciation 0.01, 0.00, 0.01 against releases 0.00, 0.01,
  // 0.00, so year 2's gross net is −0.01.
  tiny: {
    inputs: withFa26({ cost: "0.02", grant: "0.01", life: "3" }),
    expected: expected(
      {
        firstYear: columns("0.01", "0.00", "0.01", "0.00"),
        totals: columns("0.02", "0.01", "0.01", "0.01"),
        years: 3,
        differences: [
          [1, "0.01"],
          [2, "-0.02"],
          [3, "0.01"],
        ],
      },
      { ...roundingOnly(1, 3), ...negative(2, 1) },
    ),
  },
} as const satisfies Record<string, GovernmentGrantContrast>;
