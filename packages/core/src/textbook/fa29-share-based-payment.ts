// FA-29 (FAMA-58, D1217): equity-settled share options with a service condition (CAS 11). 甲公司
// grants 150 managers 200 options each, vesting after 3 years of service, at a grant-date fair
// value of 12.00. Year 1: 10 left, 25 expected in all, so 125 expected to vest and a cumulative
// cost of 12 × 200 × 125 × 1/3 = 100,000.00. Year 2: 18 left, 22 expected, 128 and 204,800.00.
// Year 3: 24 left, 126 vest, 302,400.00 in all; the expenses are 100,000.00, 104,800.00 and
// 97,600.00. All 126 exercise at 4.00 with par 1.00: 25,200 shares, cash 100,800.00, the whole
// 302,400.00 of capital reserve (other) transferred and a share premium of 378,000.00. Own data
// in the style of textbook examples (CPA 会计's share-based payment chapter); every expected value
// is a hand-calculated constant checked by an exact-fraction script, never computed by the
// system under test (D841).
import type {
  ShareBasedPaymentExpectation,
  ShareBasedPaymentFieldErrorCase,
  ShareBasedPaymentSampleClaims,
  ShareBasedPaymentSampleExercise,
  ShareBasedPaymentSampleInputs,
  ShareBasedPaymentScenario,
} from "./share-based-payment-types.ts";

export const fa29Inputs = {
  fairValue: "12.00",
  optionsPerPerson: "200",
  grantees: "150",
  vestingYears: "3",
  left: ["10", "18", "24"],
  expected: ["25", "22"],
  exercisePrice: "4.00",
  parValue: "1.00",
  exercisedPersons: "126",
} as const satisfies ShareBasedPaymentSampleInputs;

/** The sample with some fields changed; the contrasts and the tests change only what they say. */
export const withFa29 = (
  change: Partial<ShareBasedPaymentSampleInputs>,
): ShareBasedPaymentSampleInputs => ({ ...fa29Inputs, ...change });

/** One year as [vesting, cumulative, expense]. */
export type Fa29YearRow = readonly [number, string, string];
/** The exercise as [shares, cash, transfer, share capital, premium, remaining]. */
export type Fa29ExerciseRow = readonly [string, string, string, string, string, string];

const exerciseOf = (row: Fa29ExerciseRow | null): ShareBasedPaymentSampleExercise | null => {
  if (!row) return null;
  const [shares, cash, transfer, shareCapital, premium, remaining] = row;
  return { shares, cash, transfer, shareCapital, premium, remaining };
};

/** A result from its year rows, the exercise row and the claims; V_n is the last year's count. */
export function fa29Expectation(
  rows: readonly Fa29YearRow[],
  exercise: Fa29ExerciseRow | null,
  claims: ShareBasedPaymentSampleClaims,
): ShareBasedPaymentExpectation {
  const years = rows.map(([vesting, cumulative, expense], at) => ({
    year: at + 1,
    vesting,
    cumulative,
    expense,
  }));
  const last = years.at(-1);
  return {
    status: "calculated",
    years,
    vested: last?.vesting ?? 0,
    totalExpense: last?.cumulative ?? "0.00",
    exercise: exerciseOf(exercise),
    claims,
  };
}

export const fa29ShareBasedPayment: ShareBasedPaymentScenario = {
  id: "FA-29",
  title: "股份支付 / Share-based payment",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["股份支付"] }],
  inputs: fa29Inputs,
  expected: fa29Expectation(
    [
      [125, "100000.00", "100000.00"],
      [128, "204800.00", "104800.00"],
      [126, "302400.00", "97600.00"],
    ],
    ["25200", "100800.00", "302400.00", "25200.00", "378000.00", "0.00"],
    { reversal: "none", exercise: "full" },
  ),
};

/** Cases n1–n4: each change and every issue it raises, in Tab order. */
export const fa29FieldErrors: readonly ShareBasedPaymentFieldErrorCase[] = [
  {
    change: {
      fairValue: "",
      optionsPerPerson: "1.5",
      grantees: "10001",
      vestingYears: "6",
      exercisePrice: "4.001",
      parValue: "0",
    },
    issues: [
      "fairValue required",
      "optionsPerPerson invalid",
      "grantees out_of_range",
      "vestingYears out_of_range",
      "exercisePrice invalid",
      "parValue out_of_range",
    ],
  },
  {
    change: { left: ["10", "8", "24"], expected: ["5", "22"], exercisedPersons: "127" },
    issues: [
      "expected.0 expected_below_left",
      "left.1 left_decreasing",
      "exercisedPersons exercised_over_vested",
    ],
  },
  { change: { parValue: "20.00" }, issues: ["parValue premium_negative"] },
  {
    change: { grantees: "9" },
    issues: [
      "left.0 above_grantees",
      "expected.0 above_grantees",
      "left.1 above_grantees",
      "expected.1 above_grantees",
      "left.2 above_grantees",
      "exercisedPersons exercised_over_vested",
    ],
  },
];
