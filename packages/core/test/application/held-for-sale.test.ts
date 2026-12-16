// FAMA-64 (D1256) AC 1, 3, 4, 5 and 7: FA-33's hand-calculated sample and contrasts a–g, r=, r+,
// z0, rb=, k, n3′ and w1–w3 to the 0.01 in every key and its order (each title names the mistake
// its case catches), the whole-set rules rb, rc0, rc1 and rall in order, a fixed witness for each
// of the seven reachable branches, the strict seven-key wire schema and the Claim 渲染清单 row by
// row in Chinese and English, amounts grouped as the page shows them.
import { calculateHeldForSale, heldForSaleInputSchema } from "@erp/core/application";
import {
  fa33Contrasts as contrasts,
  fa33HeldForSale as fa33,
  fa33Inputs,
  fa33RuleBreaks,
  withFa33,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  claimText,
  everyBranch,
  figuresOf,
  ruleCodesOf,
} from "../support/held-for-sale.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  capped: "a: the reversal stops at L0 and the rest is unrecognised",
  impairment: "b: a lower net amount writes down further",
  unchanged: "c: D1 of exactly 0 adjusts nothing",
  laterImpairment: "d: no write-down at classification, one at the reporting date",
  cappedWithoutImpairment: "e: with no L0 nothing is reversed",
  neither: "f: neither date adjusts",
  equalAtClassification: "g: NRV0 = BV is no write-down",
  fullReversal: "r=: the net back at BV reverses L0 in full, U is 0",
  justCapped: "r+: one cent more is capped",
  zeroBookValue: "z0: a fully depreciated asset has BV 0",
  bookValueAtZero: "rb=: AD + I0 = C is allowed",
  zeroClosingNet: "k: CS1 = FV1 is allowed, NRV1 is 0",
  twentyCharacters: "n3′: 20 characters calculate the sample",
  widestReversal: "w1: L0 = R = M",
  widestImpairment: "w2: L1 = M",
  widestUnrecognised: "w3: U = M",
};
const cases = [["sample", fa33], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof fa33][];
const [rb, rc0, rc1, rall] = fa33RuleBreaks;
const accepts = (input: unknown) => heldForSaleInputSchema.safeParse(input).success;

describe("FA-33 assets held for sale", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it.each([
    ["rb", rb],
    ["rc0", rc0],
    ["rc1", rc1],
    ["rall", rall],
  ] as const)("%s: the whole-set rules broken, in order, without a field", (_, rule) => {
    if (!rule) throw new Error("rule case missing");
    expect(ruleCodesOf(rule.inputs)).toEqual(rule.issues);
    expect(calculateHeldForSale(rule.inputs)).toEqual({
      status: "invalid",
      issues: rule.issues.map((code) => ({ path: [], code })),
    });
  });

  it("rall's three codes come as book value, classification net, closing net", () => {
    expect(rall?.issues).toEqual([
      "book_value_negative",
      "classification_net_negative",
      "closing_net_negative",
    ]);
  });

  it("I0 is never reversed: a larger earlier impairment lowers BV, not the reversal's cap", () => {
    const more = figuresOf(
      withFa33({ priorImpairment: "100000.00", closingFairValue: "600000.00" }),
    );
    expect([more.bookValue, more.classificationImpairment, more.reversal]).toEqual([
      "500000.00",
      "0.00",
      "0.00",
    ]);
    expect([more.unrecognisedIncrease, more.closingCarryingAmount]).toEqual([
      "85000.00",
      "500000.00",
    ]);
  });

  it("b, the sample, a, c, d, e and f witness the seven reachable branches", () => {
    const witnesses = [
      contrasts.impairment,
      fa33,
      contrasts.capped,
      contrasts.unchanged,
      contrasts.laterImpairment,
      contrasts.cappedWithoutImpairment,
      contrasts.neither,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("r= and r+ pin the reversal / capped edge", () => {
    expect([contrasts.fullReversal, contrasts.justCapped].map((c) => branchOf(c.inputs))).toEqual([
      "impaired reversal",
      "impaired capped",
    ]);
  });
});

describe("FA-33 wire schema (D1256)", () => {
  it("accepts every input the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(fa33.inputs)).toBe(true);
    expect(accepts(withFa33({ cost: "1000000", closingFairValue: "0540000.0" }))).toBe(true);
    expect(accepts(contrasts.twentyCharacters.inputs)).toBe(true);
    expect(accepts(withFa33({ cost: "  00000000001000000.00  " }))).toBe(true);
  });

  it("accepts a broken whole-set rule: that is answered 200 with invalid, not 400", () => {
    expect(accepts(rall?.inputs)).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number, a field issue and 21 characters", () => {
    const { closingCostsToSell: _, ...missing } = fa33Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa33Inputs, result: fa33.expected })).toBe(false);
    expect(accepts({ ...fa33Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa33Inputs, cost: 1000000 })).toBe(false);
    expect(accepts(withFa33({ cost: "" }))).toBe(false);
    expect(accepts(withFa33({ cost: "000000000001000000.00" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = heldForSaleInputSchema.safeParse(
      withFa33({ cost: "-0", closingFairValue: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["cost out_of_range", "closingFairValue invalid"],
    );
  });
});

describe("FA-33 Claim 渲染清单 (D1253 ②)", () => {
  const zh = (input: typeof fa33.inputs) => claimText("zh", input);
  const en = (input: typeof fa33.inputs) => claimText("en", input);

  it("impaired (sample): the first sentence writes down 50,000.00", () => {
    expect(zh(fa33.inputs).classification).toContain("减记 50,000.00");
    expect(en(fa33.inputs).classification).toContain("written down by 50,000.00");
  });

  it("none (d): the first sentence says no write-down and names no amount", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.laterImpairment.inputs));
    expect(cn?.classification).toContain("不减记");
    expect(english?.classification).toContain("no write-down");
    for (const text of [cn?.classification, english?.classification])
      expect(text).not.toMatch(/\d/u);
  });

  it("impairment (b): the second sentence writes down a further 35,000.00, no reversal", () => {
    expect(zh(contrasts.impairment.inputs).remeasurement).toContain("继续减记 35,000.00");
    expect(zh(contrasts.impairment.inputs).remeasurement).not.toContain("转回");
    expect(en(contrasts.impairment.inputs).remeasurement).toContain("a further 35,000.00");
    expect(en(contrasts.impairment.inputs).remeasurement).not.toContain("reversed");
  });

  it("reversal (sample): the second sentence reverses 25,000.00, nothing unrecognised", () => {
    expect(zh(fa33.inputs).remeasurement).toContain("转回 25,000.00");
    expect(zh(fa33.inputs).remeasurement).not.toContain("不确认");
    expect(en(fa33.inputs).remeasurement).toContain("25,000.00 is reversed");
    expect(en(fa33.inputs).remeasurement).not.toContain("not recognised");
  });

  it("capped (a): reverses 50,000.00 and leaves 35,000.00 unrecognised", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.capped.inputs).remeasurement);
    expect(cn).toContain("转回 50,000.00");
    expect(cn).toContain("35,000.00 不确认");
    expect(english).toContain("50,000.00 is reversed");
    expect(english).toContain("35,000.00 of the increase is not recognised");
  });

  it("capped (e): only 35,000.00 unrecognised, nothing reversed", () => {
    const [cn, english] = [zh, en].map(
      (say) => say(contrasts.cappedWithoutImpairment.inputs).remeasurement,
    );
    expect(cn).toContain("35,000.00 不确认");
    expect(cn).not.toMatch(/转回 \d/u);
    expect(english).toContain("35,000.00 of the increase is not recognised");
    expect(english).not.toMatch(/\d is reversed/u);
  });

  it("none (c): the second sentence says no adjustment and names no amount", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.unchanged.inputs).remeasurement);
    expect(cn).toContain("不调整");
    expect(english).toContain("no adjustment");
    for (const text of [cn, english]) expect(text).not.toMatch(/\d/u);
  });

  it("the sample's two sentences in full", () => {
    expect(zh(fa33.inputs)).toEqual({
      classification: "划分为持有待售时减记 50,000.00，确认资产减值损失。",
      remeasurement: "在划分后确认的减值内转回 25,000.00，计入当期损益。",
    });
  });
});
