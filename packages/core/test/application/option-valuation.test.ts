// FAMA-78 (D1312) AC 1, 2 and 3: MA-35's hand-calculated sample and contrasts a–f, w1 and w2 in all
// eleven figures, their order and both claims (each title names the mistake its case catches);
// on each, replication and risk neutrality give the same call and put at the exact values with
// 0 < p < 1, and TV = C − IV to the cent; each figure rounded once (the rounded rows need not add
// up), p shown as 0.0000 while above zero, the widest rows, case x's whole-set rule, a fixed
// witness for each of the four claim cells and the two claim boundaries, and the Claim 渲染清单
// row by row in Chinese and English, amounts grouped as the page shows them.
import {
  calculateOptionValuation,
  type OptionValuationInput,
} from "@erp/core/contracts/option-valuation";
import { optionValuationClaims } from "@erp/core/contracts/option-valuation-claims";
import {
  ma35Contrasts as contrasts,
  ma35OptionValuation as ma35,
  ma35RuleBreaks,
  type OptionValuationContrast,
  withMa35,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  claimText,
  codesOf,
  everyCell,
  type Fraction,
  figuresOf,
  grouped,
  principlesOf,
  same,
  units,
} from "../support/option-valuation.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: H = payoff spread ÷ price spread, B discounted, the put by parity",
  inTheMoney: "a: K = 40 is exercised either way, H = 1",
  noTimeValue: "b: K = 40 with r = 0 is worth exactly its intrinsic value",
  worthless: "c: K = 80 is not exercised even on the way up, the call is worth 0",
  atTheMoney: "d: S0 = K is not in the money, yet has time value",
  noInterest: "e: r = 0 lowers p to (0 + d) ÷ (u + d), not the true probability",
  strikeAtUpPrice: "f: K = Su leaves no payoff and H = 0",
  w1: "w1: the widest call value",
  w2: "w2: the widest put value",
};
const cases = [["sample", ma35], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, OptionValuationContrast][];

describe("MA-35 option valuation", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(ma35.inputs))).toEqual([
      "status",
      "upPrice",
      "downPrice",
      "upPayoff",
      "downPayoff",
      "hedgeRatio",
      "borrowing",
      "callValue",
      "upProbability",
      "putValue",
      "intrinsicValue",
      "timeValue",
      "claims",
    ]);
  });

  it.each(cases)("%s: both principles give the same exact call and put, 0 < p < 1", (_, ex) => {
    const { probability, hedgeRatio, borrowing, call, put } = principlesOf(ex.inputs);
    const agree = ([held, ...formulas]: readonly Fraction[]) =>
      formulas.every((formula) => same(held, formula));
    expect([hedgeRatio, borrowing, call, put].map(agree)).toEqual([true, true, true, true]);
    const [numerator, denominator] = probability;
    expect(0n < numerator && numerator < denominator).toBe(true);
  });

  it.each(cases)("%s: TV = C − IV to the cent, never negative", (_, { inputs }) => {
    const { callValue, intrinsicValue, timeValue } = figuresOf(inputs);
    expect(units(timeValue)).toBe(units(callValue) - units(intrinsicValue));
    expect(units(timeValue) >= 0n).toBe(true);
  });

  it("each figure is rounded once: d's rounded H × S0 − B is 7.4460, the call 7.44", () => {
    const { hedgeRatio, borrowing, callValue } = figuresOf(contrasts.atTheMoney.inputs);
    const fromRounded = units(hedgeRatio) * 60n - units(borrowing) * 100n;
    expect([fromRounded, callValue]).toEqual([74_460n, "7.44"]);
  });

  it("a tiny up probability shows as 0.0000, yet is above zero", () => {
    const input = withMa35({ upMove: "1000", downMove: "0.01", riskFreeRate: "0" });
    expect(figuresOf(input).upProbability).toBe("0.0000");
    const [numerator] = principlesOf(input).probability;
    expect(numerator > 0n).toBe(true);
  });

  it("w1 and w2: Su grouped is the widest legal value, 14 characters", () => {
    for (const { inputs } of [contrasts.w1, contrasts.w2]) {
      const figures = figuresOf(inputs);
      const rows = Object.values(figures).filter((value) => typeof value === "string");
      const widest = Math.max(...rows.map((row) => grouped(row).length));
      expect([grouped(figures.upPrice), widest]).toEqual(["109,999,999.89", 14]);
    }
  });
});

describe("MA-35 whole-set rule (case x)", () => {
  it.each(ma35RuleBreaks.map((example) => [example.inputs.riskFreeRate, example] as const))(
    "r = %s with u = 25: rate_not_below_up_move, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateOptionValuation(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "rate_not_below_up_move" }],
      });
    },
  );

  it("r one hundredth below u is legal; r = u at the top of both ranges is not", () => {
    expect(codesOf(withMa35({ riskFreeRate: "24.99" }))).toEqual([]);
    expect(codesOf(withMa35({ upMove: "100", riskFreeRate: "100" }))).toEqual([
      "rate_not_below_up_move",
    ]);
    expect(codesOf(withMa35({ upMove: "100.01", riskFreeRate: "100" }))).toEqual([]);
  });
});

describe("MA-35 claims (D1312 ⑤)", () => {
  it("fixed witnesses cover all four claim cells: a, b, the sample and c", () => {
    const witnesses = [contrasts.inTheMoney, contrasts.noTimeValue, ma35, contrasts.worthless];
    expect(witnesses.map(({ inputs }) => cellOf(inputs))).toEqual(everyCell);
  });

  it("the boundaries: S0 = K (d) is notInTheMoney, TV = 0 (b) is noTimeValue", () => {
    const tie = { stockPrice: 6_000n, strikePrice: 6_000n, timeValue: 0n };
    expect(optionValuationClaims(tie)).toEqual({
      moneyness: "notInTheMoney",
      timeValue: "noTimeValue",
    });
    expect(optionValuationClaims({ ...tie, stockPrice: 6_001n, timeValue: 1n })).toEqual({
      moneyness: "inTheMoney",
      timeValue: "hasTimeValue",
    });
    expect(cellOf(contrasts.atTheMoney.inputs)).toBe("notInTheMoney hasTimeValue");
    expect(cellOf(contrasts.noTimeValue.inputs)).toBe("inTheMoney noTimeValue");
  });

  it("f: K = Su gives Cu = 0 and H = 0, so the call is worth nothing", () => {
    const f = figuresOf(contrasts.strikeAtUpPrice.inputs);
    expect([f.upPrice, f.upPayoff, f.hedgeRatio, f.callValue]).toEqual([
      "75.00",
      "0.00",
      "0.0000",
      "0.00",
    ]);
  });
});

describe("MA-35 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: OptionValuationInput) => [claimText("zh", input), claimText("en", input)];

  it("notInTheMoney and hasTimeValue (sample), then the detail sentence", () => {
    expect(both(ma35.inputs)).toEqual([
      [
        "现价 60.00 不高于执行价格 62.00，看涨期权不处于实值，内在价值 0.00。",
        "看涨期权价值 6.45 高于内在价值，时间价值 6.45。",
        "上行股价 75.00、下行股价 48.00，到期价值 13.00 / 0.00；套期保值比率 0.4815，借款 22.44；风险中性上行概率 0.5111；看跌期权价值 6.65。",
      ],
      [
        "The stock price 60.00 is not above the strike 62.00, so the call is not in the money; intrinsic value is 0.00.",
        "The call is worth 6.45, above its intrinsic value; time value is 6.45.",
        "Up price 75.00, down price 48.00; call payoffs 13.00 / 0.00; hedge ratio 0.4815, borrowing 22.44; risk-neutral up probability 0.5111; put value 6.65.",
      ],
    ]);
  });

  it("inTheMoney and noTimeValue (b)", () => {
    expect(
      both(contrasts.noTimeValue.inputs).map(([moneyness, time]) => [moneyness, time]),
    ).toEqual([
      [
        "现价 60.00 高于执行价格 40.00，看涨期权处于实值，内在价值 20.00。",
        "看涨期权价值 20.00 不高于内在价值，没有时间价值。",
      ],
      [
        "The stock price 60.00 is above the strike 40.00, so the call is in the money with intrinsic value 20.00.",
        "The call is worth 20.00, no more than its intrinsic value, so it has no time value.",
      ],
    ]);
  });

  it("w2 groups every amount and quotes S0 and K to two places", () => {
    expect(claimText("zh", contrasts.w2.inputs)).toEqual([
      "现价 9,999,999.99 不高于执行价格 9,999,999.99，看涨期权不处于实值，内在价值 0.00。",
      "看涨期权价值 9,090,537.15 高于内在价值，时间价值 9,090,537.15。",
      "上行股价 109,999,999.89、下行股价 1,000.00，到期价值 99,999,999.90 / 0.00；套期保值比率 0.9091，借款 454.57；风险中性上行概率 0.1818；看跌期权价值 4,090,787.17。",
    ]);
    expect(claimText("en", withMa35({ strikePrice: "40" }))[0]).toBe(
      "The stock price 60.00 is above the strike 40.00, so the call is in the money with intrinsic value 20.00.",
    );
  });
});
