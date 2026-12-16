// FAMA-67 (D1263) AC 1, 3 and 4: FA-35's hand-calculated sample and contrasts a–f, d1–d3 and
// w1–w4 to the 0.01 in every key and its order (each title names the mistake its case catches),
// a fixed witness for each of the six branches, the strict five-key wire schema and the
// Claim 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import { errorCorrectionInputSchema } from "@erp/core/application";
import {
  fa35Contrasts as contrasts,
  fa35ErrorCorrection as fa35,
  fa35Inputs,
  withFa35,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, claimText, everyBranch, figuresOf } from "../support/error-correction.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: C above B restates the overstated prior profit, taxed and reserved",
  profitUnderstated: "a: B above C turns every figure negative",
  noDifference: "b: B = C corrects nothing",
  immaterial: "c: an immaterial error keeps D, T and N but leaves R and U at 0",
  immaterialUnderstated: "c2: an immaterial understatement keeps the negative D, T and N",
  immaterialNoDifference: "c3: an immaterial error with B = C corrects nothing",
  halfUp: "d1: T of exactly half a cent rounds up",
  halfDown: "d2: a negative half cent rounds away from zero",
  belowHalf: "d3: under half a cent is dropped",
  untaxed: "e: no tax and no reserve leave the whole expense in undistributed profit",
  fullyTaxed: "f: a 100% rate puts the whole expense in tax",
  w1: "w1: D = N = U = M",
  w2: "w2: D = T = −M",
  w3: "w3: R = M",
  w4: "w4: D = N = U = −M",
};
const cases = [["sample", fa35], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, typeof fa35][];
const accepts = (input: unknown) => errorCorrectionInputSchema.safeParse(input).success;

describe("FA-35 prior-period error correction", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample, a, b, c, c2 and c3 witness the six branches", () => {
    const witnesses = [
      fa35,
      contrasts.profitUnderstated,
      contrasts.noDifference,
      contrasts.immaterial,
      contrasts.immaterialUnderstated,
      contrasts.immaterialNoDifference,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("an immaterial error keeps D, T and N; only R and U become 0 (task book c)", () => {
    const [restated, current] = [fa35.expected, contrasts.immaterial.expected];
    expect(current.expenseAdjustment).toBe(restated.expenseAdjustment);
    expect(current.taxExpenseReduction).toBe(restated.taxExpenseReduction);
    expect(current.netProfitReduction).toBe(restated.netProfitReduction);
    expect([current.surplusReserveReduction, current.retainedEarningsReduction]).toEqual([
      "0.00",
      "0.00",
    ]);
  });
});

describe("FA-35 wire schema (D1263)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(fa35.inputs)).toBe(true);
    expect(accepts(withFa35({ correctExpense: "0500000", taxRate: "25" }))).toBe(true);
    expect(accepts(withFa35({ correctExpense: "  000000000500000.00  " }))).toBe(true);
    expect(accepts(withFa35({ material: "no" }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { reserveRate: _, ...missing } = fa35Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa35Inputs, result: fa35.expected })).toBe(false);
    expect(accepts({ ...fa35Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa35Inputs, taxRate: 25 })).toBe(false);
    expect(accepts(withFa35({ recordedExpense: "" }))).toBe(false);
    expect(accepts(withFa35({ material: "maybe" }))).toBe(false);
    expect(accepts(withFa35({ material: " yes" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = errorCorrectionInputSchema.safeParse(
      withFa35({ material: "", correctExpense: "-0.01", reserveRate: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["material required", "correctExpense out_of_range", "reserveRate invalid"],
    );
  });
});

const restated = {
  zh: "该前期差错重要，采用追溯重述法：通过以前年度损益调整，调整年初留存收益和比较报表的相关数字。",
  en: "The prior-period error is material, so it is restated retrospectively: through the prior-year profit and loss adjustment, opening retained earnings and the comparative figures are restated.",
};
const current = {
  zh: "该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。",
  en: "The prior-period error is immaterial, so it is not restated retrospectively: it is corrected in current-period profit or loss, and opening retained earnings are not adjusted.",
};
const noAmount = {
  zh: "原已确认的费用等于应确认的费用，没有需要更正的金额。",
  en: "The recorded expense equals the correct expense, so there is no amount to correct.",
};

describe("FA-35 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: typeof fa35.inputs) => [claimText("zh", input), claimText("en", input)];

  it("retrospective_restatement, profit_overstated (sample): the amount grouped", () => {
    expect(both(fa35.inputs)).toEqual([
      [restated.zh, "应确认的费用比原已确认的多 500,000.00，前期利润多计 500,000.00（税前）。"],
      [
        restated.en,
        "The correct expense exceeds the recorded expense by 500,000.00, so the prior period's profit before tax was overstated by 500,000.00.",
      ],
    ]);
  });

  it("profit_understated (a): the amount is quoted without its minus sign", () => {
    const [zh, en] = both(contrasts.profitUnderstated.inputs);
    expect(zh?.[1]).toBe(
      "原已确认的费用比应确认的多 300,000.00，前期利润少计 300,000.00（税前）。",
    );
    expect(en?.[1]).toBe(
      "The recorded expense exceeds the correct expense by 300,000.00, so the prior period's profit before tax was understated by 300,000.00.",
    );
  });

  it("none (b and c3): the same sentence under either method, no amount", () => {
    expect(both(contrasts.noDifference.inputs)).toEqual([
      [restated.zh, noAmount.zh],
      [restated.en, noAmount.en],
    ]);
    expect(both(contrasts.immaterialNoDifference.inputs)).toEqual([
      [current.zh, noAmount.zh],
      [current.en, noAmount.en],
    ]);
  });

  it("current_period (c, c2): the method sentence, then the effect", () => {
    expect(claimText("zh", contrasts.immaterial.inputs)).toEqual([
      current.zh,
      "应确认的费用比原已确认的多 500,000.00，前期利润多计 500,000.00（税前）。",
    ]);
    expect(claimText("en", contrasts.immaterialUnderstated.inputs)[0]).toBe(current.en);
  });

  it("w2 quotes M grouped and unsigned", () => {
    expect(claimText("zh", contrasts.w2.inputs)[1]).toContain("少计 999,999,999.99（税前）。");
  });
});
