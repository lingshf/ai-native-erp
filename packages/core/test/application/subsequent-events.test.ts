// FAMA-66 (D1261) AC 1, 3 and 4: FA-34's hand-calculated sample and contrasts a–f, d1–d3 and
// w1–w4 to the 0.01 in every key and its order (each title names the mistake its case catches),
// a fixed witness for each of the four reachable branches, the strict five-key wire schema and the
// Claim 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import { subsequentEventsInputSchema } from "@erp/core/application";
import {
  fa34Contrasts as contrasts,
  fa34SubsequentEvents as fa34,
  fa34Inputs,
  withFa34,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, claimText, everyBranch, figuresOf } from "../support/subsequent-events.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: S above P0 adds loss, taxed and reserved",
  lossDecrease: "a: S below P0 turns every figure negative",
  noChange: "b: S = P0 adjusts nothing",
  nonAdjusting: "c: a condition after the reporting date adjusts nothing",
  halfUp: "d1: T of exactly half a cent rounds up",
  halfDown: "d2: a negative half cent rounds away from zero",
  belowHalf: "d3: under half a cent is dropped",
  untaxed: "e: no tax and no reserve leave the whole loss in retained earnings",
  fullyTaxed: "f: a 100% rate puts the whole loss in tax",
  w1: "w1: D = N = U = M",
  w2: "w2: D = T = −M",
  w3: "w3: R = M",
  w4: "w4: D = N = U = −M",
};
const cases = [["sample", fa34], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, typeof fa34][];
const accepts = (input: unknown) => subsequentEventsInputSchema.safeParse(input).success;

describe("FA-34 adjusting events after the reporting period", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample, a, b and c witness the four reachable branches", () => {
    const witnesses = [fa34, contrasts.lossDecrease, contrasts.noChange, contrasts.nonAdjusting];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("a non-adjusting event ignores P0 and S however far apart", () => {
    const far = withFa34({ conditionExisted: "no", recognisedProvision: "0", settlement: "5" });
    expect(figuresOf(far)).toEqual(contrasts.nonAdjusting.expected);
  });
});

describe("FA-34 wire schema (D1261 ②)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(fa34.inputs)).toBe(true);
    expect(accepts(withFa34({ settlement: "01000000", taxRate: "25" }))).toBe(true);
    expect(accepts(withFa34({ settlement: "  00000001000000.00  " }))).toBe(true);
    expect(accepts(withFa34({ conditionExisted: "no" }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { reserveRate: _, ...missing } = fa34Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa34Inputs, result: fa34.expected })).toBe(false);
    expect(accepts({ ...fa34Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa34Inputs, taxRate: 25 })).toBe(false);
    expect(accepts(withFa34({ recognisedProvision: "" }))).toBe(false);
    expect(accepts(withFa34({ conditionExisted: "maybe" }))).toBe(false);
    expect(accepts(withFa34({ conditionExisted: " yes" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = subsequentEventsInputSchema.safeParse(
      withFa34({ conditionExisted: "", settlement: "-0.01", reserveRate: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["conditionExisted required", "settlement out_of_range", "reserveRate invalid"],
    );
  });
});

describe("FA-34 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: typeof fa34.inputs) => [claimText("zh", input), claimText("en", input)];

  it("adjusting, loss_increase (sample): two sentences, the amount grouped", () => {
    expect(both(fa34.inputs)).toEqual([
      [
        "资产负债表日已存在该状况，属于调整事项，调整报告年度报表。",
        "判决额高于已确认的预计负债，报告年度损失调增 200,000.00。",
      ],
      [
        "The condition existed at the reporting date, so this is an adjusting event and the reporting year's statements are adjusted.",
        "The settlement exceeds the provision, so the reporting year's loss increases by 200,000.00.",
      ],
    ]);
  });

  it("loss_decrease (a): the amount is quoted without its minus sign", () => {
    const [zh, en] = both(contrasts.lossDecrease.inputs);
    expect(zh?.[1]).toBe("判决额低于已确认的预计负债，报告年度损失调减 200,000.00。");
    expect(en?.[1]).toBe(
      "The settlement is below the provision, so the reporting year's loss decreases by 200,000.00.",
    );
  });

  it("none and adjusting (b): the second sentence names no amount", () => {
    const [zh, en] = both(contrasts.noChange.inputs);
    expect(zh?.[1]).toBe("判决额等于已确认的预计负债，报告年度损益不调整。");
    expect(en?.[1]).toBe(
      "The settlement equals the provision, so the reporting year's profit is not adjusted.",
    );
  });

  it("non_adjusting (c): one sentence only, disclosed in the notes", () => {
    expect(both(contrasts.nonAdjusting.inputs)).toEqual([
      ["资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。"],
      [
        "The condition did not exist at the reporting date, so this is a non-adjusting event: the reporting year's statements are not adjusted, only disclosed in the notes.",
      ],
    ]);
  });

  it("w2 quotes M grouped and unsigned", () => {
    expect(claimText("zh", contrasts.w2.inputs)[1]).toContain("调减 999,999,999.99。");
  });
});
