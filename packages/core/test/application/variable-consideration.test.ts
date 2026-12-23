// FAMA-90 (D1340) AC 1 and 3: FA-44's sample in every key and its order, both tables' twelve
// values; the witnesses a–g with the task book's figures (each title names what its case
// catches); and the tables' relations on every case (expectRelations). The edges h, k, z′, r, l,
// o, x1′, x2″ and w are in variable-consideration-edges.test.ts, the whole-set rules and claims in
// -claims.test.ts.
import { calculateVariableConsideration as calculate } from "@erp/core/contracts/variable-consideration";
import { describe, expect, it } from "vitest";
import {
  expectRelations,
  fa44Sample,
  figuresOf,
  probabilities,
  rowOf,
  withFa44,
} from "../support/variable-consideration-sample.ts";

const SAMPLE_ROWS = ["0.00", "30000.00", "100000.00"];
const REVERSED = probabilities("50", "30", "20");
const REVERSED_ROWS = ["0.00", "30000.00", "40000.00"];
const ALL_ON_THIRD = probabilities("0", "0", "100");
const THIRD_ROWS = ["0.00", "0.00", "200000.00"];
const THIRD_ESTIMATES = ["200000.00", "200000.00", "200000.00"];

/** 对照用例 a–g: the change, then the table's columns (rows; E, M, X; included, out, T; G; claims). */
const witnesses = [
  [
    "a: a limit above the estimate lets it all in",
    { constraintAmount: "150000" },
    [SAMPLE_ROWS, ["130000.00", "200000.00", "130000.00"], ["130000.00", "0.00", "1130000.00"]],
    ["70000.00", "notBinding/mostLikelyHigher"],
  ],
  [
    "b: the most likely amount within a higher limit",
    { method: "mostLikely", constraintAmount: "300000" },
    [SAMPLE_ROWS, ["130000.00", "200000.00", "200000.00"], ["200000.00", "0.00", "1200000.00"]],
    ["70000.00", "notBinding/mostLikelyHigher"],
  ],
  [
    "c: the most likely amount, half of it constrained",
    { method: "mostLikely" },
    [
      SAMPLE_ROWS,
      ["130000.00", "200000.00", "200000.00"],
      ["100000.00", "100000.00", "1100000.00"],
    ],
    ["70000.00", "binding/mostLikelyHigher"],
  ],
  [
    "d: reversed probabilities, the expected value above the most likely 0",
    REVERSED,
    [REVERSED_ROWS, ["70000.00", "0.00", "70000.00"], ["70000.00", "0.00", "1070000.00"]],
    ["70000.00", "notBinding/expectedHigher"],
  ],
  [
    "e: reversed probabilities under a limit of 50,000",
    { ...REVERSED, constraintAmount: "50000" },
    [REVERSED_ROWS, ["70000.00", "0.00", "70000.00"], ["50000.00", "20000.00", "1050000.00"]],
    ["70000.00", "binding/expectedHigher"],
  ],
  [
    "f: one certain outcome, the two estimates equal, the limit binds",
    ALL_ON_THIRD,
    [THIRD_ROWS, THIRD_ESTIMATES, ["100000.00", "100000.00", "1100000.00"]],
    ["0.00", "binding/equal"],
  ],
  [
    "g: one certain outcome within its limit",
    { ...ALL_ON_THIRD, constraintAmount: "200000" },
    [THIRD_ROWS, THIRD_ESTIMATES, ["200000.00", "0.00", "1200000.00"]],
    ["0.00", "notBinding/equal"],
  ],
] as const;

describe("FA-44 variable consideration: the sample", () => {
  it("every figure, keys in order", () => {
    expect(JSON.stringify(calculate(fa44Sample))).toBe(
      JSON.stringify({
        status: "calculated",
        method: "expectedValue",
        weighted: { outcome1: "0.00", outcome2: "30000.00", outcome3: "100000.00" },
        expectedValue: "130000.00",
        mostLikely: "200000.00",
        estimate: "130000.00",
        included: "100000.00",
        constrained: "30000.00",
        transactionPrice: "1100000.00",
        gap: "70000.00",
        claims: { constraint: "binding", methodGap: "mostLikelyHigher" },
      }),
    );
  });

  it("both tables' twelve values: the results table's four, the summary's eight", () => {
    const got = figuresOf(fa44Sample);
    const results = [...Object.values(got.weighted), got.expectedValue];
    const summary = [
      got.expectedValue,
      got.mostLikely,
      got.estimate,
      fa44Sample.constraintAmount,
      got.constrained,
      got.included,
      fa44Sample.fixedConsideration,
      got.transactionPrice,
    ];
    expect([...results, ...summary]).toEqual([
      ...["0.00", "30000.00", "100000.00", "130000.00"],
      ...["130000.00", "200000.00", "130000.00", "100000.00", "30000.00", "100000.00"],
      ...["1000000.00", "1100000.00"],
    ]);
  });

  it("every shown value is exact: the three rows add up to the shown expected value", () => {
    expectRelations(fa44Sample);
    const { weighted } = figuresOf(fa44Sample);
    expect(Object.values(weighted)).toEqual(SAMPLE_ROWS);
  });
});

describe("FA-44 variable consideration: the six claim witnesses a–g", () => {
  it.each(witnesses)("%s", (_, change, [rows, estimates, price], [gap, claims]) => {
    expect(rowOf(withFa44(change))).toEqual([rows, estimates, price, gap, claims]);
    expectRelations(withFa44(change));
  });
});
