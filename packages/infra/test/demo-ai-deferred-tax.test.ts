import type { AiInterpretContext } from "@erp/core/application";
import { calculateDeferredTax } from "@erp/core/application";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoDeferredTax } from "../src/demo-ai-deferred-tax.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { offsetZero, sameSideOffset } from "./support/audit-10-counterexamples.ts";

// FAMA-28 (D1025): the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof calculateDeferredTax>[0];
const answer = (inputs: Inputs) => demoDeferredTax({ result: calculateDeferredTax(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "deferredTax",
  teaching,
  language,
  inputs: fa11.inputs,
  result: calculateDeferredTax(fa11.inputs),
});
const ZERO_ZH = "递延所得税净额为零，所得税费用等于当期所得税";
const TOTALS_EQUAL_ZH =
  "递延所得税资产和负债的期初、期末合计分别相等，递延所得税为零，所得税费用等于当期所得税。";
const TOTALS_EQUAL_EN =
  "The deferred tax asset and liability totals are each the same at the start and the end of the period, so the deferred tax is zero and the income tax expense equals the current tax.";
const closing = (item: string, closingCarrying: string, closingTaxBase: string) => ({
  item,
  openingCarrying: "0.00",
  openingTaxBase: "0.00",
  closingCarrying,
  closingTaxBase,
});
/** Equal movements of both sides: ΔDTA = ΔDTL = +25.00, so the net deferred tax is zero. */
const equalMovements: Inputs = {
  taxRate: "25.00",
  accountingProfit: "1000.00",
  nonDeductibleExpenses: "0.00",
  exemptIncome: "0.00",
  items: [closing("receivable", "0.00", "100.00"), closing("fixedAsset", "100.00", "0.00")],
};

describe("demoDeferredTax", () => {
  it("quotes 1020000.00, 255000.00, -2500.00 and 252500.00 in order, in both languages", () => {
    const { zh, en } = answer(fa11.inputs);
    for (const { text } of [zh, en]) {
      const at = ["1020000.00", "255000.00", "-2500.00", "252500.00"].map((f) => text.indexOf(f));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("所得税费用小于应交所得税");
    expect(zh.text).toContain("递延所得税资产增加或负债转回使费用小于应交");
    expect(zh.text).toContain("按税率计算的理论值 252500.00 元等于所得税费用");
    expect(en.text).toContain("The expense is less than the tax payable");
    expect(en.text).toContain("equals the theoretical 252500.00");
  });

  it("says the totals are unchanged, not that nothing moved, when both are 0.00 (case 1)", () => {
    const { zh, en } = answer(fa11Contrasts.noDifferences.inputs);
    expect(zh.text).toContain(TOTALS_EQUAL_ZH);
    expect(zh.text).not.toContain("没有暂时性差异变动");
    expect(en.text).toContain(TOTALS_EQUAL_EN);
  });

  it("says the asset and liability offset when both move by the same 25.00", () => {
    const result = calculateDeferredTax(equalMovements);
    expect(result).toMatchObject({
      deferredTaxAsset: { movement: "25.00" },
      deferredTaxLiability: { movement: "25.00" },
      deferredEffect: "zero",
    });
    const { zh } = answer(equalMovements);
    expect(zh.text).toContain(ZERO_ZH);
    expect(zh.text).toContain("本期变动相等（都是 25.00 元），相互抵消");
    expect(zh.text).not.toContain("没有暂时性差异变动");
  });

  it("explains an expense above the tax payable (case 2)", () => {
    const { zh, en } = answer(fa11Contrasts.signFlip.inputs);
    expect(zh.text).toContain("所得税费用大于应交所得税");
    expect(zh.text).toContain("递延所得税负债增加或资产转回使费用大于应交");
    expect(en.text).toContain("The expense is more than the tax payable");
  });

  it("explains the rounding difference of -0.0025 (case 5)", () => {
    const { zh, en } = answer(fa11Contrasts.rounding.inputs);
    expect(zh.text).toContain(
      "各项目余额与当期所得税分别舍入到分，所以与按税率计算的理论值差 -0.0025",
    );
    expect(en.text).toContain("rounded to the cent on their own");
    expect(en.text).toContain("by -0.0025");
  });

  it("adds the principles only in teaching mode, contrasted with FA-10", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of ["计税基础", "应纳税暂时性差异", "可抵扣暂时性差异", "资产负债表债务法"])
      expect(zh).toContain(term);
    expect(zh).toContain("永久性差异不产生递延所得税");
    expect(zh).toContain("FA-10 利润分配的起点");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("FA-10");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for a tax loss (case 3)", () => {
    const { zh } = answer(fa11Contrasts.taxLoss.inputs);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("-40000.00");
  });
});

// AUDIT-05 (D1152, FA11-2): a benefit names no cause beyond the two movements.
describe("demoDeferredTax, benefit without a cause (AUDIT-05)", () => {
  const dtlReversalOnly: Inputs = {
    taxRate: "25.00",
    accountingProfit: "1000000.00",
    nonDeductibleExpenses: "0.00",
    exemptIncome: "0.00",
    items: [
      {
        item: "fixedAsset",
        openingCarrying: "120000.00",
        openingTaxBase: "100000.00",
        closingCarrying: "100000.00",
        closingTaxBase: "100000.00",
      },
    ],
  };

  it("says the same neutral cause when only a liability reverses", () => {
    expect(calculateDeferredTax(dtlReversalOnly)).toMatchObject({ deferredEffect: "benefit" });
    const { zh, en } = answer(dtlReversalOnly);
    expect(zh.text).toContain("递延所得税资产增加或负债转回使费用小于应交");
    expect(en.text).toContain(
      "as an asset that grows or a liability that reverses reduces the expense",
    );
    expect(zh.text).not.toContain("可抵扣差异增加多于");
    expect(en.text).not.toContain("deductible differences grew");
  });
});

// AUDIT-10 (D1159, FA11-3): a zero net deferred tax, told apart by the two totals' movements.
describe("demoDeferredTax, zero net deferred tax (AUDIT-10)", () => {
  const offsetZh =
    "递延所得税资产与负债本期变动相等（都是 5000.00 元），相互抵消，递延所得税净额为零，所得税费用等于当期所得税；两者仍分别确认。";
  const offsetEn =
    "The deferred tax asset and liability moved by the same amount (5000.00 each), so they offset, the net deferred tax is zero and the income tax expense equals the current tax; each is still recognised.";

  it("speaks only of the totals when items on one side offset", () => {
    const result = calculateDeferredTax(sameSideOffset);
    expect(result).toMatchObject({
      deferredTaxAsset: { movement: "0.00" },
      deferredTaxLiability: { movement: "0.00" },
    });
    const { zh, en } = answer(sameSideOffset);
    expect(zh.text).toContain(TOTALS_EQUAL_ZH);
    expect(en.text).toContain(TOTALS_EQUAL_EN);
    for (const said of ["没有变动", "没有暂时性差异变动"]) expect(zh.text).not.toContain(said);
    expect(TOTALS_EQUAL_EN).not.toContain("moved");
  });

  it("quotes the equal movement that offsets: 5000.00 each", () => {
    const { zh, en } = answer(offsetZero);
    expect(zh.text).toContain(offsetZh);
    expect(en.text).toContain(offsetEn);
    expect(zh.text).not.toContain(TOTALS_EQUAL_ZH);
  });

  it("keeps the sample's benefit sentence", () => {
    const { zh, en } = answer(fa11.inputs);
    for (const sentence of [TOTALS_EQUAL_ZH, offsetZh]) expect(zh.text).not.toContain(sentence);
    for (const sentence of [TOTALS_EQUAL_EN, offsetEn]) expect(en.text).not.toContain(sentence);
  });
});
