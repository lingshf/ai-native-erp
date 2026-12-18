// FAMA-72 (D1290) AC 1, 2 and 3: MA-31's hand-calculated sample and contrasts a–f, t1, t2, w1 and
// w2 to the 0.01 in every key and its order (each title names the mistake its case catches), a
// fixed witness for each of the six branches, the widest rows, the strict four-key wire schema
// and the Claim 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import { stockValuationInputSchema } from "@erp/core/application";
import {
  ma31Contrasts as contrasts,
  ma31FieldErrors,
  ma31Inputs,
  ma31RuleBreaks,
  ma31StockValuation as ma31,
  type StockValuationContrast,
  withMa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  claimText,
  everyBranch,
  figuresOf,
  grouped,
} from "../support/stock-valuation.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: V = D1 / (rs − g) = 2.10 / 5% = 42.00",
  zeroGrowth: "a: g = 0 divides D0 itself by rs, not D0 grown",
  negativeZero: "n2′: g = -0 reads as 0, the same as a",
  equalPrice: "b: P = V makes no difference",
  zeroEqual: "c: zero growth priced at its value",
  zeroWorth: "d: zero growth cheaper than its value",
  higherReturn: "e: a higher rs lowers V below P",
  nearReturn: "f: rs just 0.01% above g gives a very large V",
  halfDividend: "t1: V from the exact D1 (150.00), not the rounded 0.02 (200.00)",
  halfValue: "t2: V of exactly half a cent rounds up",
  w1: "w1: V = 15,000 × D0",
  w2: "w2: D near its floor −P",
};
const cases = [["sample", ma31], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, StockValuationContrast][];
const accepts = (input: unknown) => stockValuationInputSchema.safeParse(input).success;

describe("MA-31 stock valuation", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("fixed witnesses cover all six branches", () => {
    const witnesses = [
      contrasts.zeroWorth,
      contrasts.zeroGrowth,
      contrasts.zeroEqual,
      ma31,
      contrasts.higherReturn,
      contrasts.equalPrice,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("D = V − P on the sample", () => {
    const figures = figuresOf(ma31.inputs);
    expect(Number(figures.shareValue) - Number(ma31.inputs.price)).toBe(
      Number(figures.valueLessPrice),
    );
  });

  it("the widest rows: V and D 17 characters grouped (w1), D near its floor 15 (w2)", () => {
    const { w1, w2 } = contrasts;
    expect(grouped(w1.expected.shareValue)).toBe("14,999,999,850.00");
    expect(grouped(w1.expected.valueLessPrice)).toHaveLength(17);
    expect(grouped(w2.expected.valueLessPrice)).toBe("-999,999,999.98");
  });
});

describe("MA-31 wire schema (D1290)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, -0", () => {
    expect(accepts(ma31.inputs)).toBe(true);
    expect(accepts(withMa31({ growthRate: "05", requiredReturn: "10" }))).toBe(true);
    expect(accepts(withMa31({ price: "  00000000000000040.00  " }))).toBe(true);
    expect(accepts(withMa31({ growthRate: "-0" }))).toBe(true);
  });

  it("accepts a broken whole-set rule: it is answered 200 with `invalid`, not 400", () => {
    for (const { inputs } of ma31RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue (n1–n3)", () => {
    const { price: _, ...missing } = ma31Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma31Inputs, result: ma31.expected })).toBe(false);
    expect(accepts({ ...ma31Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma31Inputs, growthRate: 5 })).toBe(false);
    for (const { inputs, issues } of ma31FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = stockValuationInputSchema.safeParse(
      withMa31({ dividend: "", growthRate: "-0.01", price: "40.001" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["dividend required", "growthRate out_of_range", "price invalid"],
    );
  });
});

describe("MA-31 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: StockValuationContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("constant and worth (sample): rates to two places", () => {
    expect(both(ma31.inputs)).toEqual([
      [
        "股利每年按 5.00% 固定增长，按固定增长模型，股票价值 42.00 等于下一年股利除以必要报酬率 10.00% 与增长率之差。",
        "股票价值比市场价格 40.00 高 2.00，按本页口径值得购买。",
      ],
      [
        "Dividends grow at 5.00% a year, so under the constant-growth model the share's value of 42.00 is next year's dividend divided by the required return of 10.00% less the growth rate.",
        "The value is 2.00 above the market price of 40.00, so on this page's basis the share is worth buying.",
      ],
    ]);
  });

  it("zero and notWorth (a): D quoted without its sign", () => {
    expect(both(contrasts.zeroGrowth.inputs)).toEqual([
      [
        "股利不增长，按零增长模型，股票价值 20.00 等于每年股利除以必要报酬率 10.00%。",
        "股票价值比市场价格 40.00 低 20.00，按本页口径不值得购买。",
      ],
      [
        "Dividends do not grow, so under the zero-growth model the share's value of 20.00 is the yearly dividend divided by the required return of 10.00%.",
        "The value is 20.00 below the market price of 40.00, so on this page's basis the share is not worth buying.",
      ],
    ]);
  });

  it("constant and equal (b)", () => {
    expect(both(contrasts.equalPrice.inputs).map(([, decision]) => decision)).toEqual([
      "股票价值等于市场价格 42.00，按本页口径买与不买无差别。",
      "The value equals the market price of 42.00, so on this page's basis buying makes no difference.",
    ]);
  });

  it("f and w1 group the value's digits", () => {
    expect(claimText("zh", contrasts.nearReturn.inputs)[1]).toBe(
      "股票价值比市场价格 40.00 高 21,958.00，按本页口径值得购买。",
    );
    expect(claimText("en", contrasts.w1.inputs)[0]).toContain("value of 14,999,999,850.00");
  });
});
