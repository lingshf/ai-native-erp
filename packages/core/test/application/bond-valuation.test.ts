// FAMA-71 (D1285) AC 1, 2 and 3: MA-30's hand-calculated sample and contrasts a–h, t1–t3, w1, w2
// and p1 to the 0.01 in every key and its order (each title names the mistake its case catches),
// a fixed witness for each of the nine branches, the widest rows, the strict five-key wire schema
// and the Claim 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import { bondValuationInputSchema } from "@erp/core/application";
import {
  type BondValuationContrast,
  ma30BondValuation as ma30,
  ma30Contrasts as contrasts,
  ma30FieldErrors,
  ma30Inputs,
  withMa30,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, claimText, everyBranch, figuresOf, grouped } from "../support/bond-valuation.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: V from exact discounting (924.18), not the table factors (924.16)",
  par: "a: equal rates give V = M exactly, not M ± 0.01 from rounding PVI and PVM apart",
  premium: "b: a premium bond dearer than its value is not worth buying",
  equalPrice: "c: P = V makes no difference",
  noDiscount: "d: r = 0 adds the cash flows at face",
  zeroCoupon: "e: c = 0 leaves only the principal",
  oneYear: "f: n = 1 discounts once",
  thirtyYears: "g: n = 30 discounts thirty times",
  parEqual: "h: par and priced at face",
  halfCoupon: "t1: I of exactly half a cent rounds up",
  roundedPar: "t2: c > r yet par once V is rounded",
  roundedPrincipal: "t3: PVM rounds to 0.00 and PVI takes the difference",
  w1: "w1: V = 31 × M",
  w2: "w2: D at its floor −P",
  abovePar: "p1: a price above face value is legal",
  premiumEqual: "premium × equal: the fixed witness",
  parNotWorth: "par × notWorth: the fixed witness",
};
const cases = [["sample", ma30], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, BondValuationContrast][];
const accepts = (input: unknown) => bondValuationInputSchema.safeParse(input).success;

describe("MA-30 bond valuation", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("fixed witnesses cover all nine branches", () => {
    const witnesses = [
      contrasts.noDiscount,
      contrasts.premium,
      contrasts.premiumEqual,
      contrasts.par,
      contrasts.parNotWorth,
      contrasts.parEqual,
      ma30,
      contrasts.zeroCoupon,
      contrasts.equalPrice,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("t2 is par although the coupon rate is above the discount rate", () => {
    expect(branchOf(contrasts.roundedPar.inputs)).toBe("par equal");
  });

  it("PVI = V − PVM and D = V − P on the sample", () => {
    const figures = figuresOf(ma30.inputs);
    expect(Number(figures.interestPresentValue) + Number(figures.principalPresentValue)).toBe(
      Number(figures.bondValue),
    );
    expect(figures.valueLessPrice).toBe("4.18");
  });

  it("the widest rows: V, PVI and D 17 characters grouped (w1), D's floor 15 (w2)", () => {
    const { w1, w2 } = contrasts;
    expect(grouped(w1.expected.bondValue)).toBe("30,999,999,999.69");
    expect(grouped(w1.expected.interestPresentValue)).toHaveLength(17);
    expect(grouped(w1.expected.valueLessPrice)).toHaveLength(17);
    expect(grouped(w2.expected.valueLessPrice)).toBe("-999,999,999.99");
  });
});

describe("MA-30 wire schema (D1285)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, -0", () => {
    expect(accepts(ma30.inputs)).toBe(true);
    expect(accepts(withMa30({ years: "05", couponRate: "8" }))).toBe(true);
    expect(accepts(withMa30({ faceValue: "  00000000000001000.00  " }))).toBe(true);
    expect(accepts(withMa30({ discountRate: "-0" }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue (n1–n3′)", () => {
    const { price: _, ...missing } = ma30Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma30Inputs, result: ma30.expected })).toBe(false);
    expect(accepts({ ...ma30Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma30Inputs, years: 5 })).toBe(false);
    for (const { inputs, issues } of ma30FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = bondValuationInputSchema.safeParse(
      withMa30({ faceValue: "", discountRate: "-0.01", years: "5.5" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["faceValue required", "discountRate out_of_range", "years invalid"],
    );
  });
});

describe("MA-30 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: BondValuationContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("discount and worth (sample): amounts grouped, D unsigned", () => {
    expect(both(ma30.inputs)).toEqual([
      [
        "债券价值 924.18 低于面值 1,000.00，按折价估值。",
        "债券价值比市场价格 920.00 高 4.18，按本页口径值得购买。",
      ],
      [
        "The bond's value of 924.18 is below its face value of 1,000.00, so it is valued at a discount.",
        "The value is 4.18 above the market price of 920.00, so on this page's basis the bond is worth buying.",
      ],
    ]);
  });

  it("premium and notWorth (b): D quoted without its sign", () => {
    expect(both(contrasts.premium.inputs)).toEqual([
      [
        "债券价值 1,084.25 高于面值 1,000.00，按溢价估值。",
        "债券价值比市场价格 1,100.00 低 15.75，按本页口径不值得购买。",
      ],
      [
        "The bond's value of 1,084.25 is above its face value of 1,000.00, so it is valued at a premium.",
        "The value is 15.75 below the market price of 1,100.00, so on this page's basis the bond is not worth buying.",
      ],
    ]);
  });

  it("par and equal (h)", () => {
    expect(both(contrasts.parEqual.inputs)).toEqual([
      [
        "债券价值 1,000.00 等于面值 1,000.00，按平价估值。",
        "债券价值等于市场价格 1,000.00，按本页口径买与不买无差别。",
      ],
      [
        "The bond's value of 1,000.00 equals its face value of 1,000.00, so it is valued at par.",
        "The value equals the market price of 1,000.00, so on this page's basis buying makes no difference.",
      ],
    ]);
  });

  it("w2 quotes D's floor unsigned", () => {
    expect(claimText("zh", contrasts.w2.inputs)[1]).toBe(
      "债券价值比市场价格 999,999,999.99 低 999,999,999.99，按本页口径不值得购买。",
    );
  });
});
