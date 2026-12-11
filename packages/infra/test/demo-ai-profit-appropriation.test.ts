import type { AiInterpretContext } from "@erp/core/application";
import { calculateProfitAppropriation } from "@erp/core/application";
import { fa10Contrasts, fa10ProfitAppropriation as fa10 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoProfitAppropriation } from "../src/demo-ai-profit-appropriation.ts";
import { capExact } from "./support/audit-10-counterexamples.ts";

// FAMA-25 (D994): the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof fa10.inputs) =>
  demoProfitAppropriation({ result: calculateProfitAppropriation(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "profitAppropriation",
  teaching,
  language,
  inputs: fa10.inputs,
  result: calculateProfitAppropriation(fa10.inputs),
});

describe("demoProfitAppropriation", () => {
  it("quotes 20000.00, 130000.00, 13000.00, 6500.00 and 50500.00 in order, in both languages", () => {
    const { zh, en } = answer(fa10.inputs);
    for (const { text } of [zh, en]) {
      const at = ["20000.00", "130000.00", "13000.00", "6500.00", "50500.00"].map((figure) =>
        text.indexOf(figure),
      );
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("先弥补以前年度亏损");
    expect(zh.text).not.toContain("累计上限");
    expect(en.text).toContain("first makes good 20000.00");
  });

  it("says a loss is made good first only when one is (AUDIT-03)", () => {
    const noRecovery = ["profitForward", "lossYear", "overRates", "roundingPerStep"] as const;
    for (const name of noRecovery) {
      const { zh, en } = answer(fa10Contrasts[name].inputs);
      expect(zh.text, name).not.toContain("先弥补以前年度亏损");
      expect(en.text, name).not.toContain("first makes good");
      expect(zh.text, name).toContain("提取基数为");
      expect(en.text, name).toContain("The appropriation base is");
    }
  });

  it("names the cap and quotes 5000.00 when the statutory reserve is capped", () => {
    const { zh, en } = answer(fa10Contrasts.capped.inputs);
    expect(zh.text).toContain("已达累计上限，本年只能再提取 5000.00 元");
    expect(en.text).toContain("reached its cap: only 5000.00");
  });

  it("says the discretionary reserve is limited when the statutory reserve took the base", () => {
    const { zh, en } = answer(fa10Contrasts.overRates.inputs);
    expect(zh.text).toContain("只能在法定提取后的余额内提取");
    expect(en.text).toContain("limited to what the statutory reserve left");
  });

  it("explains a negative -50000.00 available to investors as an unrecovered loss", () => {
    const { zh, en } = answer(fa10Contrasts.lossForward.inputs);
    expect(zh.text).toContain("-50000.00 元：这是尚有未弥补的亏损");
    expect(en.text).toContain("-50000.00: a loss not yet made good");
  });

  it("adds the principles only in teaching mode", () => {
    for (const language of ["zh", "en"] as const)
      expect(demoInterpretAnswer(context(true, language))).toMatch(/10%.*50%/su);
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer(fa10Contrasts.lossForwardDividends.inputs);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("-50000.00");
  });
});

// AUDIT-05 (D1152, FA10-2, FA10-4): an order of reserves only when both are drawn; the dividend
// only when one is declared.
describe("demoProfitAppropriation, reserves and dividends (AUDIT-05)", () => {
  it("names the order only when both reserves are drawn", () => {
    const sample = answer(fa10.inputs);
    expect(sample.zh.text).toContain(
      "先提取法定盈余公积 13000.00 元，再提取任意盈余公积 6500.00 元",
    );
    const statutoryOnly = answer({ ...fa10.inputs, discretionaryRate: "0" });
    expect(statutoryOnly.zh.text).toContain("提取法定盈余公积 13000.00 元，未提取任意盈余公积");
    expect(statutoryOnly.en.text).toContain("and no discretionary surplus reserve");
    const discretionaryOnly = answer({ ...fa10.inputs, statutoryReserveBalance: "200000.00" });
    expect(discretionaryOnly.zh.text).toContain("未提取法定盈余公积，提取任意盈余公积 6500.00 元");
    expect(discretionaryOnly.en.text).toContain("no statutory surplus reserve is drawn");
    for (const inputs of [
      fa10Contrasts.lossYear.inputs,
      { ...fa10.inputs, statutoryRate: "0", discretionaryRate: "0" },
    ]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain("本年未提取盈余公积");
      expect(en.text).toContain("no surplus reserve is drawn this year");
      expect(zh.text).not.toContain("先提取");
      expect(en.text).not.toContain("drawn first");
    }
  });

  it("names no dividend when none is declared", () => {
    const { zh, en } = answer({ ...fa10.inputs, dividends: "0.00" });
    expect(zh.text).toContain(
      "本年未宣告现金股利，期末未分配利润等于可供投资者分配的利润 110500.00 元",
    );
    expect(en.text).toContain(
      "no cash dividend is declared, so ending retained earnings equal the profit available, 110500.00",
    );
    expect(answer(fa10.inputs).zh.text).not.toContain("未宣告现金股利");
  });
});

// AUDIT-10 (D1159, FA10-3): a reserve exactly filling the cap, said only while it stays there.
describe("demoProfitAppropriation, cap exactly reached (AUDIT-10)", () => {
  const reachesZh =
    "法定盈余公积本年提取后恰好达到累计上限；只要余额仍达到上限，以后年度可不再提取。";
  const reachesEn =
    "This year's statutory reserve exactly reaches its cap; while it remains at the cap, none need be drawn in later years.";

  it("says the cap is exactly reached in both languages", () => {
    const { zh, en } = answer(capExact);
    expect(zh.text).toContain(reachesZh);
    expect(en.text).toContain(reachesEn);
    expect(zh.text).not.toContain("已达累计上限，本年只能再提取");
  });

  it("keeps the capped sentence and says nothing new for the sample", () => {
    const capped = answer(fa10Contrasts.capped.inputs);
    expect(capped.zh.text).toContain("已达累计上限，本年只能再提取");
    for (const { zh, en } of [capped, answer(fa10.inputs)]) {
      expect(zh.text).not.toContain(reachesZh);
      expect(en.text).not.toContain(reachesEn);
    }
  });
});
