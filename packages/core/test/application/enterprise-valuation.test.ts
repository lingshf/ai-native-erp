// FAMA-73 (D1299) AC 1, 2 and 3: MA-32's hand-calculated sample and contrasts a–e, n2′, t1, t2 and
// w1–w3 to the 0.01 in every key and its order (each title names the mistake its case catches),
// the table's identities, a fixed witness for each of the four claim cells and the two claim
// boundaries, the widest rows, the strict six-key wire schema and the Claim 渲染清单 row by row in
// Chinese and English, amounts grouped and signed as the page shows them.
import {
  enterpriseValuationFieldText,
  enterpriseValuationInputSchema,
} from "@erp/core/application";
import { enterpriseValuationClaims } from "@erp/core/contracts/enterprise-valuation-claims";
import {
  ma32Contrasts as contrasts,
  type EnterpriseValuationContrast,
  ma32EnterpriseValuation as ma32,
  ma32FieldErrors,
  ma32Inputs,
  ma32RuleBreaks,
  withMa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  claimText,
  everyCell,
  figuresOf,
  grouped,
} from "../support/enterprise-valuation.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: E = PVF + PVTV = 1,725.01 + 12,622.09, Q = E − 3,000",
  highWacc: "a: w = 30, g = 0 — the forecast years dominate, equity below zero",
  heavyDebt: "b: net debt above E gives a negative Q",
  netAssets: "c: negative net debt adds to E",
  zeroEquity: "d: ND = E gives Q = 0.00",
  negativeYear: "e: a negative first year is discounted with its sign",
  negativeZero: "n2′: g = -0 reads as 0",
  exactTerminal: "t1: PVTV from the exact TV (1.43), not the rounded 1.91 (1.44)",
  halfCentUp: "t2: PV1 of exactly half a cent rounds up",
  halfCentDown: "t2: PV1 of exactly minus half a cent rounds away from zero",
  w1: "w1: the widest positive equity",
  w2: "w2: the lowest equity, PVF negative",
  w3: "w3: w only 0.01% above g, the widest TV",
};
const cases = [["sample", ma32], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, EnterpriseValuationContrast][];
const accepts = (input: unknown) => enterpriseValuationInputSchema.safeParse(input).success;
const cents = (text: string) => BigInt(text.replace(".", ""));

describe("MA-32 enterprise valuation", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it.each(cases)("%s: PVF = PV1 + PV2 + PV3, E = PVF + PVTV, Q = E − ND", (_, example) => {
    const figures = figuresOf(example.inputs);
    const [pv1, pv2, pv3, pvf, pvtv, entity, equity] = [
      figures.presentValue1,
      figures.presentValue2,
      figures.presentValue3,
      figures.forecastPresentValue,
      figures.terminalPresentValue,
      figures.entityValue,
      figures.equityValue,
    ].map(cents);
    const netDebt = cents(enterpriseValuationFieldText(example.inputs.netDebt));
    expect([pv1 + pv2 + pv3, pvf + pvtv, entity - netDebt]).toEqual([pvf, entity, equity]);
  });

  it("fixed witnesses cover all four claim cells", () => {
    const witnesses = [ma32, contrasts.heavyDebt, contrasts.netAssets, contrasts.highWacc];
    expect(witnesses.map(({ inputs }) => cellOf(inputs))).toEqual(everyCell);
  });

  it("the claim boundaries: PVTV = PVF is notDominant, Q = 0 is nonPositive", () => {
    const tie = { forecastPresentValue: 100n, terminalPresentValue: 100n, equityValue: 0n };
    expect(enterpriseValuationClaims(tie)).toEqual({
      terminal: "notDominant",
      equity: "nonPositive",
    });
    expect(
      enterpriseValuationClaims({ ...tie, terminalPresentValue: 101n, equityValue: 1n }),
    ).toEqual({ terminal: "dominant", equity: "positive" });
    expect(cellOf(contrasts.zeroEquity.inputs)).toBe("dominant nonPositive");
    expect(cellOf(contrasts.w2.inputs)).toBe("dominant nonPositive");
  });

  it("t1: TV shows 1.91 but PVTV is 1.43; t2: ±3.13 both away from zero", () => {
    const t1 = figuresOf(contrasts.exactTerminal.inputs);
    expect([t1.terminalValue, t1.terminalPresentValue]).toEqual(["1.91", "1.43"]);
    expect(figuresOf(contrasts.halfCentUp.inputs).presentValue1).toBe("3.13");
    expect(figuresOf(contrasts.halfCentDown.inputs).presentValue1).toBe("-3.13");
  });

  it("the widest rows: 17 characters grouped (w1 Q, w2 Q, w3 TV)", () => {
    const { w1, w2, w3 } = contrasts;
    expect(grouped(w1.expected.equityValue)).toBe("10,999,999,899.99");
    expect(grouped(w2.expected.equityValue)).toBe("-1,001,999,600.03");
    expect(grouped(w3.expected.terminalValue)).toBe("14,999,999,850.00");
  });
});

describe("MA-32 wire schema (D1299)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, -0", () => {
    expect(accepts(ma32.inputs)).toBe(true);
    expect(accepts(withMa32({ wacc: "010", growthRate: "5" }))).toBe(true);
    expect(accepts(withMa32({ netDebt: "  00000000000003000.00  " }))).toBe(true);
    expect(accepts(withMa32({ growthRate: "-0", fcf2: "0" }))).toBe(true);
  });

  it("n2′: the signed fields at their lowest bounds are legal", () => {
    const lowest = withMa32({ fcf1: "-999999.99", fcf2: "0", netDebt: "-999999999.99" });
    expect(accepts(lowest)).toBe(true);
  });

  it("accepts a broken whole-set rule: it is answered 200 with `invalid`, not 400", () => {
    for (const { inputs } of ma32RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("n3′: rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { netDebt: _, ...missing } = ma32Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma32Inputs, result: ma32.expected })).toBe(false);
    expect(accepts({ ...ma32Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma32Inputs, wacc: 10 })).toBe(false);
    for (const { inputs, issues } of ma32FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = enterpriseValuationInputSchema.safeParse(
      withMa32({ fcf1: "", wacc: "10%", netDebt: "-1000000000" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["fcf1 required", "wacc invalid", "netDebt out_of_range"],
    );
  });
});

describe("MA-32 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: EnterpriseValuationContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("dominant and positive (sample)", () => {
    expect(both(ma32.inputs)).toEqual([
      [
        "终值现值 12,622.09 高于预测期现金流量现值合计 1,725.01，企业价值主要来自预测期以后。",
        "企业实体价值 14,347.10 减去净债务 3,000.00，股权价值为 11,347.10。",
      ],
      [
        "The terminal value's present value of 12,622.09 is above the 1,725.01 total present value of the forecast years, so most of the value comes after them.",
        "The entity value of 14,347.10 less net debt of 3,000.00 gives an equity value of 11,347.10.",
      ],
    ]);
  });

  it("notDominant and nonPositive (a): Q quoted with its sign", () => {
    expect(both(contrasts.highWacc.inputs)).toEqual([
      [
        "终值现值 1,213.78 不高于预测期现金流量现值合计 1,239.87，企业价值主要不是来自预测期以后。",
        "企业实体价值 2,453.65 减去净债务 3,000.00，股权价值为 -546.35，不大于零，按本页口径股权没有价值。",
      ],
      [
        "The terminal value's present value of 1,213.78 is not above the 1,239.87 total present value of the forecast years, so most of the value does not come after them.",
        "The entity value of 2,453.65 less net debt of 3,000.00 gives an equity value of -546.35; at zero or below, the equity has no value on this page's basis.",
      ],
    ]);
  });

  it("c quotes negative net debt; d's zero equity reads as not above zero", () => {
    expect(claimText("zh", contrasts.netAssets.inputs)[1]).toBe(
      "企业实体价值 2,453.65 减去净债务 -500.00，股权价值为 2,953.65。",
    );
    expect(claimText("zh", contrasts.zeroEquity.inputs)[1]).toBe(
      "企业实体价值 14,347.10 减去净债务 14,347.10，股权价值为 0.00，不大于零，按本页口径股权没有价值。",
    );
  });

  it("b and w2 group signed amounts", () => {
    expect(claimText("en", contrasts.heavyDebt.inputs)[1]).toBe(
      "The entity value of 14,347.10 less net debt of 20,000.00 gives an equity value of -5,652.90; at zero or below, the equity has no value on this page's basis.",
    );
    expect(claimText("zh", contrasts.w2.inputs)[0]).toBe(
      "终值现值 99.97 高于预测期现金流量现值合计 -1,999,700.01，企业价值主要来自预测期以后。",
    );
  });
});
