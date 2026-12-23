// FAMA-90 (D1340) AC 3 and S63 rules 23, 27 and 31: FA-44's two claims under both methods, each
// cell with its witness (the sample and a–l, x2″ from the task book; the three cells the task book
// leaves unwitnessed for the most likely amount — binding/equal and both expectedHigher — on
// constructed inputs); the claim gate exact at its boundaries; the whole-set rules x1, x2, x2′ and
// x1+x2 with their order, the same-amount tie that does not break them; and the claim sentences
// word for word as -claim-text.ts and the task book's 渲染清单 give them.
import {
  calculateVariableConsideration as calculate,
  variableConsiderationClaimFiguresOf,
  variableConsiderationClaimText,
  variableConsiderationClaimValues,
  variableConsiderationMethodName,
} from "@erp/core/application";
import { variableConsiderationClaims } from "@erp/core/contracts/variable-consideration-claims";
import { describe, expect, it } from "vitest";
import {
  codesOf,
  combinationOf,
  fa44Sample,
  probabilities,
  withFa44,
} from "../support/variable-consideration-sample.ts";

const REVERSED = probabilities("50", "30", "20");
const ALL_ON_THIRD = probabilities("0", "0", "100");
/** 0 at 30%, 50,000 at 40%, 200,000 at 30%: E 80,000 above the most likely 50,000. */
const LOW_MOST_LIKELY = { ...probabilities("30", "40", "30"), amount2: "50000" };
const ML = { method: "mostLikely" } as const;

const matrix = [
  ["expectedValue", "binding/mostLikelyHigher", "the sample", {}],
  ["expectedValue", "notBinding/mostLikelyHigher", "a", { constraintAmount: "150000" }],
  ["expectedValue", "binding/expectedHigher", "e", { ...REVERSED, constraintAmount: "50000" }],
  ["expectedValue", "notBinding/expectedHigher", "d", REVERSED],
  ["expectedValue", "binding/equal", "f", ALL_ON_THIRD],
  ["expectedValue", "notBinding/equal", "g", { ...ALL_ON_THIRD, constraintAmount: "200000" }],
  ["mostLikely", "binding/mostLikelyHigher", "c", ML],
  ["mostLikely", "notBinding/mostLikelyHigher", "b", { ...ML, constraintAmount: "300000" }],
  [
    "mostLikely",
    "binding/expectedHigher",
    "constructed",
    { ...ML, ...LOW_MOST_LIKELY, constraintAmount: "10000" },
  ],
  ["mostLikely", "notBinding/expectedHigher", "constructed", { ...ML, ...LOW_MOST_LIKELY }],
  ["mostLikely", "binding/equal", "constructed", { ...ML, ...ALL_ON_THIRD }],
  ["mostLikely", "notBinding/equal", "x2″", { ...ML, ...probabilities("100", "0", "0") }],
] as const;

describe("FA-44 claims: both methods × the six combinations", () => {
  it("the matrix holds every method and every combination once", () => {
    const combinations = variableConsiderationClaimValues.constraint.flatMap((constraint) =>
      variableConsiderationClaimValues.methodGap.map((gap) => `${constraint}/${gap}`),
    );
    for (const method of ["expectedValue", "mostLikely"])
      expect(matrix.filter(([m]) => m === method).map(([, c]) => c)).toEqual(
        expect.arrayContaining(combinations),
      );
    expect(matrix).toHaveLength(12);
  });

  it.each(matrix)("%s %s (%s)", (method, combination, _, change) => {
    const input = withFa44(change);
    expect(input.method).toBe(method);
    expect(combinationOf(input)).toBe(combination);
  });
});

describe("FA-44 claims: the gate is exact (ten-thousandths of a cent)", () => {
  const X = 130_000_00_0000n;
  const exact = (constraintAmount: bigint, expectedValue = X, mostLikely = X) =>
    variableConsiderationClaims({ expectedValue, mostLikely, estimate: X, constraintAmount });
  it.each([
    ["C one unit below X binds", exact(X - 1n).constraint, "binding"],
    ["C = X does not bind (h)", exact(X).constraint, "notBinding"],
    ["C above X does not bind", exact(X + 1n).constraint, "notBinding"],
    ["E one unit above M", exact(X, X + 1n, X).methodGap, "expectedHigher"],
    ["M one unit above E", exact(X, X, X + 1n).methodGap, "mostLikelyHigher"],
    ["E = M", exact(X).methodGap, "equal"],
  ])("%s", (_, got, want) => expect(got).toBe(want));
});

describe("FA-44 whole-set rules", () => {
  it.each([
    ["x1: probabilities summing to 99.99%", { probability3: "49.99" }, ["probability_sum"]],
    [
      "x2: a 40% tie between different amounts, most likely method",
      { ...ML, ...probabilities("20", "40", "40") },
      ["most_likely_tie"],
    ],
    [
      "x2′: the same tie breaks the rule under the expected value method too",
      probabilities("20", "40", "40"),
      ["most_likely_tie"],
    ],
    [
      "x1+x2: 110% and a tie, only probability_sum (rules in order)",
      probabilities("30", "40", "40"),
      ["probability_sum"],
    ],
  ])("%s", (_, change, codes) => {
    expect(calculate(withFa44(change))).toEqual({
      status: "invalid",
      issues: codes.map((code) => ({ path: [], code })),
    });
  });

  it("l: a 40% tie on one shared amount is no tie; its most likely amount is unique", () => {
    const l = withFa44({ ...ML, amount2: "200000", ...probabilities("20", "40", "40") });
    expect(codesOf(l)).toEqual([]);
    expect(combinationOf({ ...l, constraintAmount: "300000" })).toBe("notBinding/mostLikelyHigher");
  });

  it("x1′: 19.99% + 30% + 50.01% sums to exactly 100% and calculates", () => {
    expect(codesOf(withFa44(probabilities("19.99", "30", "50.01")))).toEqual([]);
  });

  it("a field issue hides the whole-set rules", () => {
    expect(codesOf(withFa44({ probability3: "49.99", amount1: "" }))).toEqual(["amount1 required"]);
  });
});

describe("FA-44 claim sentences", () => {
  it("the sample in Chinese, grouped as the page and demo answer show it", () => {
    const figures = variableConsiderationClaimFiguresOf(fa44Sample, (v) =>
      v.replace(/\B(?=(\d{3})+\.)/gu, ","),
    );
    expect(variableConsiderationClaimText("zh", calculateClaims(), figures)).toEqual([
      "估计额 130,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，30,000.00 暂不计入，交易价格为 1,100,000.00。",
      "最可能发生金额高于期望值，两种方法的估计相差 70,000.00。",
    ]);
  });

  it("every value in English, unformatted", () => {
    const figures = variableConsiderationClaimFiguresOf(fa44Sample);
    const say = (constraint: "binding" | "notBinding", methodGap: string) =>
      variableConsiderationClaimText("en", { constraint, methodGap } as never, figures);
    expect(say("binding", "expectedHigher")).toEqual([
      "The estimate 130000.00 exceeds the constraint limit 100000.00: only 100000.00 enters the transaction price, 30000.00 stays out, and the price is 1100000.00.",
      "The expected value exceeds the most likely amount by 70000.00.",
    ]);
    expect(say("notBinding", "mostLikelyHigher")).toEqual([
      "The estimate 130000.00 is within the constraint limit 100000.00: all of it enters the transaction price, which is 1100000.00.",
      "The most likely amount exceeds the expected value by 70000.00.",
    ]);
    expect(say("notBinding", "equal")[1]).toBe(
      "The expected value equals the most likely amount, so both methods give the same estimate.",
    );
  });

  it("every value in Chinese, and the method names", () => {
    const figures = variableConsiderationClaimFiguresOf(fa44Sample);
    const say = (constraint: "binding" | "notBinding", methodGap: string) =>
      variableConsiderationClaimText("zh", { constraint, methodGap } as never, figures);
    expect(say("notBinding", "expectedHigher")).toEqual([
      "估计额 130000.00 不高于限制上限 100000.00：全部计入交易价格，交易价格为 1100000.00。",
      "期望值高于最可能发生金额，两种方法的估计相差 70000.00。",
    ]);
    expect(say("binding", "equal")[1]).toBe("期望值与最可能发生金额相等，两种方法的估计相同。");
    expect(
      (["zh", "en"] as const).flatMap((language) =>
        (["expectedValue", "mostLikely"] as const).map((method) =>
          variableConsiderationMethodName(language, method),
        ),
      ),
    ).toEqual(["期望值法", "最可能发生金额法", "expected value", "most likely amount"]);
  });

  it("the quoted limit is the typed one to two places, G comes from the input", () => {
    const figures = variableConsiderationClaimFiguresOf(
      withFa44({ constraintAmount: " 0100000.5" }),
    );
    expect(figures.constraintAmount).toBe("100000.50");
    expect(figures.gap).toBe("70000.00");
  });
});

function calculateClaims() {
  const result = calculate(fa44Sample);
  if (result.status !== "calculated") throw new Error("the sample calculates");
  return result.claims;
}
