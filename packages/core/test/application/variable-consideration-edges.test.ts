// FAMA-90 (D1340) AC 3: FA-44's edges, each with the task book's figures (rowOf's columns: rows;
// E, M, X; included, out, T; G; claims) and the tables' relations (expectRelations). h: C = X
// does not bind; k: a zero limit keeps it all out; z′: a limit 0.003 below the exact E binds
// though 0.00 shows as out; r: the three shown rows add to 0.02 while E shows 0.01 (the rounding
// footnote); l: a tie on one amount is no tie; o: all zero; x1′: 19.99 + 30 + 50.01 is exactly
// 100%; x2″: the most likely amount 0 is legal; w: the widest figures.
import { describe, expect, it } from "vitest";
import {
  cents,
  expectRelations,
  figuresOf,
  probabilities,
  rowOf,
  withFa44,
} from "../support/variable-consideration-sample.ts";

const SAMPLE_ROWS = ["0.00", "30000.00", "100000.00"];
const SAMPLE_ESTIMATES = ["130000.00", "200000.00", "130000.00"];
const ZEROS = ["0.00", "0.00", "0.00"];
const WIDEST = "999999999.99";

const edges = [
  [
    "h: C = X exactly does not bind",
    { constraintAmount: "130000" },
    [SAMPLE_ROWS, SAMPLE_ESTIMATES, ["130000.00", "0.00", "1130000.00"]],
    ["70000.00", "notBinding/mostLikelyHigher"],
  ],
  [
    "k: a zero limit keeps the whole estimate out",
    { constraintAmount: "0" },
    [SAMPLE_ROWS, SAMPLE_ESTIMATES, ["0.00", "130000.00", "1000000.00"]],
    ["70000.00", "binding/mostLikelyHigher"],
  ],
  [
    "z′: E is 130,000.003; out shows 0.00, yet C < X binds",
    { amount2: "100000.01", constraintAmount: "130000" },
    [SAMPLE_ROWS, SAMPLE_ESTIMATES, ["130000.00", "0.00", "1130000.00"]],
    ["70000.00", "binding/mostLikelyHigher"],
  ],
  [
    "r: two rows of 0.005 each show 0.01, E shows 0.01",
    {
      ...{ amount1: "0.01", amount2: "0.01", amount3: "0" },
      ...probabilities("50", "50", "0"),
      constraintAmount: "1000",
    },
    [
      ["0.01", "0.01", "0.00"],
      ["0.01", "0.01", "0.01"],
      ["0.01", "0.00", "1000000.01"],
    ],
    ["0.00", "notBinding/equal"],
  ],
  [
    "l: a 40% tie on one amount is no tie",
    {
      amount2: "200000",
      ...probabilities("20", "40", "40"),
      method: "mostLikely",
      constraintAmount: "300000",
    },
    [
      ["0.00", "80000.00", "80000.00"],
      ["160000.00", "200000.00", "200000.00"],
      ["200000.00", "0.00", "1200000.00"],
    ],
    ["40000.00", "notBinding/mostLikelyHigher"],
  ],
  [
    "o: every amount zero",
    { fixedConsideration: "0", amount2: "0", amount3: "0", constraintAmount: "0" },
    [ZEROS, ZEROS, ZEROS],
    ["0.00", "notBinding/equal"],
  ],
  [
    "x1′: 19.99% + 30% + 50.01% is exactly 100%",
    probabilities("19.99", "30", "50.01"),
    [
      ["0.00", "30000.00", "100020.00"],
      ["130020.00", "200000.00", "130020.00"],
      ["100000.00", "30020.00", "1100000.00"],
    ],
    ["69980.00", "binding/mostLikelyHigher"],
  ],
  [
    "x2″: all on the zero amount; the most likely amount 0 is legal",
    { ...probabilities("100", "0", "0"), method: "mostLikely" },
    [ZEROS, ZEROS, ["0.00", "0.00", "1000000.00"]],
    ["0.00", "notBinding/equal"],
  ],
  [
    "w: the widest figures",
    {
      fixedConsideration: WIDEST,
      amount1: WIDEST,
      ...probabilities("100", "0", "0"),
      constraintAmount: WIDEST,
    },
    [
      [WIDEST, "0.00", "0.00"],
      [WIDEST, WIDEST, WIDEST],
      [WIDEST, "0.00", "1999999999.98"],
    ],
    ["0.00", "notBinding/equal"],
  ],
] as const;

describe("FA-44 variable consideration: the edges", () => {
  it.each(edges)("%s", (_, change, [rows, estimates, price], [gap, claims]) => {
    expect(rowOf(withFa44(change))).toEqual([rows, estimates, price, gap, claims]);
    expectRelations(withFa44(change));
  });

  it("r: the shown rows add to 0.02, one cent above the shown expected value", () => {
    const [r] = edges.filter(([title]) => title.startsWith("r:"));
    const got = figuresOf(withFa44(r?.[1] ?? {}));
    const rows = Object.values(got.weighted).reduce((sum, row) => sum + cents(row), 0n);
    expect(rows - cents(got.expectedValue)).toBe(1n);
  });

  it("w: T grouped is 16 characters, the widest figure", () => {
    const { transactionPrice } = figuresOf(withFa44(edges[8][1]));
    const grouped = transactionPrice.replace(/\B(?=(\d{3})+\.)/gu, ",");
    expect(grouped).toBe("1,999,999,999.98");
    expect(grouped).toHaveLength(16);
  });

  it("the same amount at the top two probabilities under the expected value method", () => {
    const tied = withFa44({ amount3: "100000", ...probabilities("20", "40", "40") });
    expect(rowOf(tied).slice(1, 2)).toEqual([["80000.00", "100000.00", "80000.00"]]);
  });
});
