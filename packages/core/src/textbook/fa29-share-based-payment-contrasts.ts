// FA-29 (FAMA-58, D1217): the task book's contrasts a–j, w1, w2 and w3 (n1–n4 are the field errors
// in fa29-share-based-payment.ts), every key by hand and checked by an exact-fraction script
// (D841, rule 34). With the sample they witness all six claim combinations: none × full (sample,
// d, e, j, w1), none × partial (c), none × none (b, h), some × full (a, w3), some × partial (f)
// and some × none (g, i, w2).
import {
  type Fa29ExerciseRow,
  type Fa29YearRow,
  fa29Expectation as expect,
  withFa29,
} from "./fa29-share-based-payment.ts";
import type { ShareBasedPaymentContrast } from "./share-based-payment-types.ts";

const sampleYears: readonly Fa29YearRow[] = [
  [125, "100000.00", "100000.00"],
  [128, "204800.00", "104800.00"],
  [126, "302400.00", "97600.00"],
];
/** Case a's leavers: the expected leavers jump in year 2. */
const leaversRise = { left: ["10", "70", "95"], expected: ["25", "90"] } as const;
const leaversRiseYears: readonly Fa29YearRow[] = [
  [125, "100000.00", "100000.00"],
  [60, "96000.00", "-4000.00"],
  [55, "132000.00", "36000.00"],
];
const fullCase = { reversal: "none", exercise: "full" } as const;
const MAX_FV = "99999.99";
const widest = { fairValue: MAX_FV, optionsPerPerson: "100000", grantees: "10000" } as const;
const widestCumulative = (year: number) => `${19_999_998n * BigInt(year)}000000.00`;

const exercise = (...row: Fa29ExerciseRow) => row;

export const fa29Contrasts = {
  // a. Expected leavers rise: year 2's expense is −4,000.00, the core teaching point.
  leaversRise: {
    inputs: withFa29({ ...leaversRise, exercisedPersons: "55" }),
    expected: expect(
      leaversRiseYears,
      exercise("11000", "44000.00", "132000.00", "11000.00", "165000.00", "0.00"),
      { reversal: "some", exercise: "full" },
    ),
  },
  // b. 12.35 × 100 × 7 ÷ 3: rounding on the cumulative cost makes year 2 2,881.66.
  roundedOnCumulative: {
    inputs: withFa29({
      fairValue: "12.35",
      optionsPerPerson: "100",
      grantees: "7",
      left: ["0", "0", "0"],
      expected: ["0", "0"],
      exercisedPersons: "0",
    }),
    expected: expect(
      [
        [7, "2881.67", "2881.67"],
        [7, "5763.33", "2881.66"],
        [7, "8645.00", "2881.67"],
      ],
      null,
      { reversal: "none", exercise: "none" },
    ),
  },
  // c. 100 of 126 exercise: 62,400.00 stays and is not reversed.
  partialExercise: {
    inputs: withFa29({ exercisedPersons: "100" }),
    expected: expect(
      sampleYears,
      exercise("20000", "80000.00", "240000.00", "20000.00", "300000.00", "62400.00"),
      { reversal: "none", exercise: "partial" },
    ),
  },
  // d. A one-year vesting period has no expected-leavers row.
  oneYear: {
    inputs: withFa29({ vestingYears: "1", left: ["6"], expected: [], exercisedPersons: "144" }),
    expected: expect(
      [[144, "345600.00", "345600.00"]],
      exercise("28800", "115200.00", "345600.00", "28800.00", "432000.00", "0.00"),
      fullCase,
    ),
  },
  // e. 0.025 rounds away from zero to 0.03.
  halfCentAway: {
    inputs: withFa29({
      fairValue: "0.05",
      optionsPerPerson: "1",
      grantees: "1",
      vestingYears: "2",
      left: ["0", "0"],
      expected: ["0"],
      exercisePrice: "0.00",
      parValue: "0.01",
      exercisedPersons: "1",
    }),
    expected: expect(
      [
        [1, "0.03", "0.03"],
        [1, "0.05", "0.02"],
      ],
      exercise("1", "0.00", "0.05", "0.01", "0.04", "0.00"),
      fullCase,
    ),
  },
  // f. Case a with 30 exercising: a reversal and a partial exercise.
  reversalPartialExercise: {
    inputs: withFa29({ ...leaversRise, exercisedPersons: "30" }),
    expected: expect(
      leaversRiseYears,
      exercise("6000", "24000.00", "72000.00", "6000.00", "90000.00", "60000.00"),
      { reversal: "some", exercise: "partial" },
    ),
  },
  // g. Case a without an exercise.
  reversalNoExercise: {
    inputs: withFa29({ ...leaversRise, exercisedPersons: "0" }),
    expected: expect(leaversRiseYears, null, { reversal: "some", exercise: "none" }),
  },
  // h. The sample without an exercise.
  noExercise: {
    inputs: withFa29({ exercisedPersons: "0" }),
    expected: expect(sampleYears, null, { reversal: "none", exercise: "none" }),
  },
  // i. Everyone leaves: every expense recognised is reversed, in years 2 and 3.
  allLeft: {
    inputs: withFa29({ left: ["10", "60", "150"], expected: ["25", "90"], exercisedPersons: "0" }),
    expected: expect(
      [
        [125, "100000.00", "100000.00"],
        [60, "96000.00", "-4000.00"],
        [0, "0.00", "-96000.00"],
      ],
      null,
      { reversal: "some", exercise: "none" },
    ),
  },
  // j. A zero exercise price: no cash line.
  zeroExercisePrice: {
    inputs: withFa29({ exercisePrice: "0.00" }),
    expected: expect(
      sampleYears,
      exercise("25200", "0.00", "302400.00", "25200.00", "277200.00", "0.00"),
      fullCase,
    ),
  },
  // w1. The widest positive amount, the premium, and the widest share count; BigInt.
  widestPositive: {
    inputs: withFa29({
      ...widest,
      vestingYears: "1",
      left: ["0"],
      expected: [],
      exercisePrice: MAX_FV,
      parValue: "0.01",
      exercisedPersons: "10000",
    }),
    expected: expect(
      [[10000, "99999990000000.00", "99999990000000.00"]],
      exercise(
        "1000000000",
        "99999990000000.00",
        "99999990000000.00",
        "10000000.00",
        "199999970000000.00",
        "0.00",
      ),
      fullCase,
    ),
  },
  // w2. The widest negative amount: everyone leaves in year 5 of 5.
  widestNegative: {
    inputs: withFa29({
      ...widest,
      vestingYears: "5",
      left: ["0", "0", "0", "0", "10000"],
      expected: ["0", "0", "0", "0"],
      exercisePrice: "0.00",
      parValue: "0.01",
      exercisedPersons: "0",
    }),
    expected: expect(
      [
        [10000, widestCumulative(1), "19999998000000.00"],
        [10000, widestCumulative(2), "19999998000000.00"],
        [10000, widestCumulative(3), "19999998000000.00"],
        [10000, widestCumulative(4), "19999998000000.00"],
        [0, "0.00", "-79999992000000.00"],
      ],
      null,
      { reversal: "some", exercise: "none" },
    ),
  },
  // w3. Four reversal years and a full exercise: the longest answer's shape (D990).
  fourReversals: {
    inputs: withFa29({
      grantees: "60",
      vestingYears: "5",
      left: ["0", "0", "0", "0", "49"],
      expected: ["0", "31", "41", "46"],
      exercisedPersons: "11",
    }),
    expected: expect(
      [
        [60, "28800.00", "28800.00"],
        [29, "27840.00", "-960.00"],
        [19, "27360.00", "-480.00"],
        [14, "26880.00", "-480.00"],
        [11, "26400.00", "-480.00"],
      ],
      exercise("2200", "8800.00", "26400.00", "2200.00", "33000.00", "0.00"),
      { reversal: "some", exercise: "full" },
    ),
  },
} as const satisfies Record<string, ShareBasedPaymentContrast>;
