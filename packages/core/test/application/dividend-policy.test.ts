// FAMA-68 (D1265) AC 1, 3 and 4: MA-28's hand-calculated sample and contrasts a–h, d1–d3 and
// w1–w4 to the 0.01 in every key and its order (each title names the mistake its case catches),
// a fixed witness for each of the five reachable branches, the strict four-key wire schema and
// the Claim 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import { dividendPolicyInputSchema } from "@erp/core/application";
import {
  ma28Contrasts as contrasts,
  ma28DividendPolicy as ma28,
  ma28Inputs,
  withMa28,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, claimText, everyBranch, figuresOf } from "../support/dividend-policy.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: net income above the equity need pays the rest; 40% pays less",
  shortfall: "a: NI below E pays 0, not a negative dividend, and raises the gap",
  exact: "b: NI = E retains everything and raises nothing",
  noPayout: "c: p = 0 pays no fixed dividend and retains NI",
  fullPayout: "d: p = 100 pays all of NI",
  noEquity: "e: e = 0 needs no equity, so the residual policy pays all of NI",
  allEquity: "f: e = 100 needs all of I as equity",
  samePaid: "g: p = 46 pays exactly the residual dividend",
  neitherPays: "h: a shortfall and p = 0: neither policy pays",
  halfPayout: "d1: Dp of exactly half a cent rounds up",
  halfNeed: "d2: E of exactly half a cent rounds up",
  belowHalf: "d3: under half a cent is dropped from E and Dp",
  w1: "w1: Dr = Rp = Δ = M",
  w2: "w2: E = Rr = Dp = M, Δ = −M",
  w3: "w3: Xr = M",
  w4: "w4: Dr = Dp = M",
};
const cases = [["sample", ma28], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, typeof ma28][];
const accepts = (input: unknown) => dividendPolicyInputSchema.safeParse(input).success;

describe("MA-28 dividend policy", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample, d, g, a and h witness the five reachable branches", () => {
    const witnesses = [
      ma28,
      contrasts.fullPayout,
      contrasts.samePaid,
      contrasts.shortfall,
      contrasts.neitherPays,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("a shortfall pays 0 and raises the gap; NI = E raises nothing (task book a, b)", () => {
    const [short, exact] = [contrasts.shortfall.expected, contrasts.exact.expected];
    expect([short.residualDividend, short.externalEquity]).toEqual(["0.00", "80000.00"]);
    expect([exact.residualDividend, exact.externalEquity]).toEqual(["0.00", "0.00"]);
  });
});

describe("MA-28 wire schema (D1265)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(ma28.inputs)).toBe(true);
    expect(accepts(withMa28({ netIncome: "02000000", payoutRatio: "40" }))).toBe(true);
    expect(accepts(withMa28({ investmentRequirement: "  000000001800000.00  " }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { payoutRatio: _, ...missing } = ma28Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma28Inputs, result: ma28.expected })).toBe(false);
    expect(accepts({ ...ma28Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma28Inputs, netIncome: 2000000 })).toBe(false);
    expect(accepts(withMa28({ netIncome: "" }))).toBe(false);
    expect(accepts(withMa28({ targetEquityRatio: "100.01" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = dividendPolicyInputSchema.safeParse(
      withMa28({ netIncome: "", targetEquityRatio: "-0.01", payoutRatio: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["netIncome required", "targetEquityRatio out_of_range", "payoutRatio invalid"],
    );
  });
});

const fixed = (p: string, dp: string) => ({
  zh: `按固定股利支付率政策，股利为净利润的 ${p}，即 ${dp}；`,
  en: `Under the fixed payout policy the dividend is ${p} of net income, or ${dp}; `,
});

describe("MA-28 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: typeof ma28.inputs) => [claimText("zh", input), claimText("en", input)];

  it("pays and residual_higher (sample): amounts grouped, p as a percentage", () => {
    const f = fixed("40.00%", "800,000.00");
    expect(both(ma28.inputs)).toEqual([
      [
        "本年净利润高于投资所需权益资金 1,080,000.00，按剩余股利政策先满足投资需要，剩余的 920,000.00 作为股利发放。",
        `${f.zh}剩余股利政策的股利多 120,000.00。`,
      ],
      [
        "Net income exceeds the equity the investment needs (1,080,000.00), so the residual policy funds the investment first and pays the remaining 920,000.00 as dividends.",
        `${f.en}the residual policy pays 120,000.00 more.`,
      ],
    ]);
  });

  it("none with new equity and fixed_higher (a): −Δ is quoted unsigned", () => {
    const f = fixed("40.00%", "400,000.00");
    expect(both(contrasts.shortfall.inputs)).toEqual([
      [
        "本年净利润低于投资所需权益资金 1,080,000.00，按剩余股利政策不发放股利，还需外部权益筹资 80,000.00。",
        `${f.zh}固定股利支付率政策的股利多 400,000.00。`,
      ],
      [
        "Net income is below the equity the investment needs (1,080,000.00), so the residual policy pays no dividend and 80,000.00 of new equity must be raised.",
        `${f.en}the fixed payout policy pays 400,000.00 more.`,
      ],
    ]);
  });

  it("none without new equity (b): the exact sentence", () => {
    expect(both(contrasts.exact.inputs).map((text) => text[0])).toEqual([
      "本年净利润恰好等于投资所需权益资金 1,080,000.00，按剩余股利政策不发放股利，也无需外部权益筹资。",
      "Net income exactly equals the equity the investment needs (1,080,000.00), so the residual policy pays no dividend and no new equity is needed.",
    ]);
  });

  it("equal (g, h): both policies pay the same, p shown with two places", () => {
    const f = fixed("0.00%", "0.00");
    expect(both(contrasts.neitherPays.inputs).map((text) => text[1])).toEqual([
      `${f.zh}两种政策的股利相同。`,
      `${f.en}both policies pay the same dividend.`,
    ]);
    expect(claimText("zh", contrasts.samePaid.inputs)[1]).toBe(
      `${fixed("46.00%", "920,000.00").zh}两种政策的股利相同。`,
    );
  });

  it("w2 quotes M grouped and −Δ unsigned", () => {
    expect(claimText("zh", contrasts.w2.inputs)[1]).toContain("股利多 999,999,999.99。");
  });
});
