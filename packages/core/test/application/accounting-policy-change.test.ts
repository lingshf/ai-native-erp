// FAMA-69 (D1271) AC 1, 3 and 4: FA-36's hand-calculated sample and contrasts a, b, b2, c–c3,
// e–g, d1–d6 and w1–w4 to the 0.01 in every key and its order (each title names the mistake its
// case catches), a fixed witness for each reachable method × cumulative and method × current
// cell, the ±2M bounds, the strict six-key wire schema and the Claim 渲染清单 row by row in
// Chinese and English, amounts grouped as the page shows them.
import { accountingPolicyChangeInputSchema } from "@erp/core/application";
import {
  fa36Contrasts as contrasts,
  fa36AccountingPolicyChange as fa36,
  fa36Inputs,
  withFa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText, figuresOf, grouped } from "../support/accounting-policy-change.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: retrospective, the earlier years taxed, summed and split by the reserve rate",
  cumulativeDecrease: "a: earlier losses outweigh last year's gain, so C, R and U are negative",
  cumulativeNone: "b: last year cancels the earlier years, so C = 0",
  noDifference: "b2: no difference anywhere gives 0.00 everywhere",
  prospective: "c: impracticable leaves T0–C not computed and R, U at 0, T2 and N2 kept",
  prospectiveDecrease: "c2: prospective with a negative A2 keeps T2 and N2 negative",
  prospectiveNone: "c3: prospective with A2 = 0 affects nothing",
  untaxed: "e: no tax and no reserve put every difference in N and C in U",
  fullyTaxed: "f: a 100% rate puts every difference in tax, so N2 = 0 with A2 ≠ 0",
  currentDecrease: "g: A2 never enters C: this year falls while C rises",
  halfUp: "d1: T0 of exactly half a cent rounds up",
  halfDown: "d2: a negative half cent rounds away from zero",
  belowHalf: "d3: under half a cent is dropped",
  reserveHalfUp: "d4: R of exactly half a cent rounds up",
  reserveHalfDown: "d5: a negative half-cent R rounds away from zero",
  currentHalfUp: "d6: T2 of exactly half a cent rounds up",
  w1: "w1: C = U = 2M",
  w2: "w2: C = R = −2M",
  w3: "w3: T = −M in every period",
  w4: "w4: C = U = −2M",
};
const cases = [["sample", fa36], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, typeof fa36][];
const accepts = (input: unknown) => accountingPolicyChangeInputSchema.safeParse(input).success;
const cellOf = (input: typeof fa36.inputs, claim: "cumulative" | "current") => {
  const { claims } = figuresOf(input);
  return `${claims.method} ${claims[claim]}`;
};

describe("FA-36 accounting policy change", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("each reachable method × cumulative cell has a fixed witness", () => {
    const witnesses = {
      "retrospective_application increase": fa36,
      "retrospective_application decrease": contrasts.cumulativeDecrease,
      "retrospective_application none": contrasts.cumulativeNone,
      "prospective_application not_determined": contrasts.prospective,
    };
    for (const [cell, { inputs }] of Object.entries(witnesses))
      expect(cellOf(inputs, "cumulative")).toBe(cell);
  });

  it("each method × current cell has a fixed witness", () => {
    const witnesses = {
      "retrospective_application increase": fa36,
      "retrospective_application decrease": contrasts.currentDecrease,
      "retrospective_application none": contrasts.noDifference,
      "prospective_application increase": contrasts.prospective,
      "prospective_application decrease": contrasts.prospectiveDecrease,
      "prospective_application none": contrasts.prospectiveNone,
    };
    for (const [cell, { inputs }] of Object.entries(witnesses))
      expect(cellOf(inputs, "current")).toBe(cell);
  });

  it("applied prospectively, T2 and N2 stay; T0–C are not computed and R, U become 0 (c)", () => {
    const retrospective = figuresOf(fa36.inputs);
    const prospective = figuresOf(contrasts.prospective.inputs);
    expect(prospective.currentTaxEffect).toBe(retrospective.currentTaxEffect);
    expect(prospective.currentNetProfitEffect).toBe(retrospective.currentNetProfitEffect);
    expect([
      prospective.earlierTaxEffect,
      prospective.priorOpeningAdjustment,
      prospective.priorTaxEffect,
      prospective.priorNetProfitAdjustment,
      prospective.cumulativeEffect,
    ]).toEqual([null, null, null, null, null]);
    expect([prospective.surplusReserveAdjustment, prospective.retainedEarningsAdjustment]).toEqual([
      "0.00",
      "0.00",
    ]);
  });

  it("w1, w2 and w4 reach the ±2M bounds of C, R and U; −2M grouped is 17 characters", () => {
    const [w1, w2, w4] = [contrasts.w1, contrasts.w2, contrasts.w4].map(({ inputs }) =>
      figuresOf(inputs),
    );
    const reached = [w1.cumulativeEffect, w1.retainedEarningsAdjustment];
    reached.push(w2.cumulativeEffect, w2.surplusReserveAdjustment);
    reached.push(w4.cumulativeEffect, w4.retainedEarningsAdjustment);
    const shown = reached.map((value) => grouped(value ?? "not computed"));
    expect(shown).toEqual([
      ...Array(2).fill("1,999,999,999.98"),
      ...Array(4).fill("-1,999,999,999.98"),
    ]);
    expect(Math.max(...shown.map((text) => text.length))).toBe(17);
  });
});

describe("FA-36 wire schema (D1271)", () => {
  it("accepts what the page accepts: zeros, signs, blanks, 20 characters, either choice", () => {
    expect(accepts(fa36.inputs)).toBe(true);
    expect(accepts(withFa36({ earlierDifference: "-0700000", taxRate: "25" }))).toBe(true);
    expect(accepts(withFa36({ priorDifference: "  000000000500000.00  " }))).toBe(true);
    expect(accepts(withFa36({ practicable: "no" }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { reserveRate: _, ...missing } = fa36Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa36Inputs, result: fa36.expected })).toBe(false);
    expect(accepts({ ...fa36Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa36Inputs, taxRate: 25 })).toBe(false);
    expect(accepts(withFa36({ earlierDifference: "" }))).toBe(false);
    expect(accepts(withFa36({ practicable: "maybe" }))).toBe(false);
    expect(accepts(withFa36({ practicable: " yes" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = accountingPolicyChangeInputSchema.safeParse(
      withFa36({ practicable: "", earlierDifference: "-1000000000", reserveRate: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["practicable required", "earlierDifference out_of_range", "reserveRate invalid"],
    );
  });
});

const method = {
  retrospective: [
    "累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。",
    "The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted.",
  ],
  prospective: [
    "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。",
    "The cumulative effect is impracticable, so the change is applied prospectively: no cumulative effect is computed and opening retained earnings are not adjusted.",
  ],
};
const currentIncrease = [
  "本年税前利润增加 200,000.00，所得税费用增加 50,000.00，净利润增加 150,000.00。",
  "This year profit before tax rises by 200,000.00, tax expense by 50,000.00 and net profit by 150,000.00.",
];
const notCarried = ["以前各年的差异不追溯。", "Earlier years' differences are not carried back."];
const unaffected = ["本年净利润不受影响。", "This year's net profit is unaffected."];
const noCumulative = [
  "累积影响数为 0.00，年初留存收益不调整。",
  "The cumulative effect is 0.00; opening retained earnings are not adjusted.",
];

describe("FA-36 Claim 渲染清单 (D1253 ②)", () => {
  /** The sentences in Chinese, then in English. */
  const both = (input: typeof fa36.inputs) => [claimText("zh", input), claimText("en", input)];
  /** One sentence of each language: the method (0), the cumulative effect (1) or this year (2). */
  const row = (input: typeof fa36.inputs, at: number) => both(input).map((text) => text[at]);

  it("retrospective, increase, increase (sample): every amount grouped", () => {
    expect(both(fa36Inputs)).toEqual([
      [
        method.retrospective[0],
        "累积影响数（税后）为 900,000.00，本年年初留存收益调增，其中盈余公积 90,000.00、未分配利润 810,000.00。",
        currentIncrease[0],
      ],
      [
        method.retrospective[1],
        "The cumulative effect after tax is 900,000.00, raising opening retained earnings: surplus reserve 90,000.00, undistributed profit 810,000.00.",
        currentIncrease[1],
      ],
    ]);
  });

  it("cumulative decrease (a): C, R and U are quoted without their minus signs", () => {
    expect(row(contrasts.cumulativeDecrease.inputs, 1)).toEqual([
      "累积影响数（税后）为减少 600,000.00，本年年初留存收益调减，其中盈余公积 60,000.00、未分配利润 540,000.00。",
      "The cumulative effect after tax is a reduction of 600,000.00, lowering opening retained earnings: surplus reserve 60,000.00, undistributed profit 540,000.00.",
    ]);
  });

  it("cumulative none (b) and current none (f): no amount", () => {
    expect(row(contrasts.cumulativeNone.inputs, 1)).toEqual(noCumulative);
    expect(row(contrasts.fullyTaxed.inputs, 1)).toEqual(noCumulative);
    expect(row(contrasts.fullyTaxed.inputs, 2)).toEqual(unaffected);
  });

  it("prospective (c, c3): the method, not carried back, then this year's effect", () => {
    expect(both(contrasts.prospective.inputs)).toEqual([
      [method.prospective[0], notCarried[0], currentIncrease[0]],
      [method.prospective[1], notCarried[1], currentIncrease[1]],
    ]);
    expect(row(contrasts.prospectiveNone.inputs, 2)).toEqual(unaffected);
  });

  it("current decrease (c2): A2, T2 and N2 are quoted without their minus signs", () => {
    expect(row(contrasts.prospectiveDecrease.inputs, 2)).toEqual([
      "本年税前利润减少 200,000.00，所得税费用减少 50,000.00，净利润减少 150,000.00。",
      "This year profit before tax falls by 200,000.00, tax expense by 50,000.00 and net profit by 150,000.00.",
    ]);
  });

  it("an untaxed increase (e) still says the tax expense rises by 0.00", () => {
    expect(row(contrasts.untaxed.inputs, 2)[0]).toBe(
      "本年税前利润增加 200,000.00，所得税费用增加 0.00，净利润增加 200,000.00。",
    );
  });

  it("w2 quotes −2M and −M grouped and unsigned", () => {
    const [, cumulative, current] = claimText("zh", contrasts.w2.inputs);
    expect(cumulative).toBe(
      "累积影响数（税后）为减少 1,999,999,999.98，本年年初留存收益调减，其中盈余公积 1,999,999,999.98、未分配利润 0.00。",
    );
    expect(current).toBe(
      "本年税前利润减少 999,999,999.99，所得税费用减少 0.00，净利润减少 999,999,999.99。",
    );
  });
});
