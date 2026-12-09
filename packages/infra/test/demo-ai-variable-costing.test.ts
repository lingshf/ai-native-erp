import type { AiInterpretContext } from "@erp/core/application";
import {
  ma16Contrasts as cases,
  ma16VariableCosting as ma16,
  type VariableCostingSampleInputs,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { variableCostingResult } from "./support/demo-answer-cases-variable-costing.ts";

// FAMA-39 (D1090) AC 7: the demo answer quotes the context's own figures in both languages, states
// the direction only from `direction`, says each source of the difference only when its own amount
// is above 0, and never ties the direction to production against sales (S56 rule 7).
const answer = (language: "zh" | "en", inputs: VariableCostingSampleInputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "variableCosting",
    teaching,
    language,
    inputs,
    result: variableCostingResult(inputs),
  } satisfies AiInterpretContext);
const everyAnswer = (inputs: VariableCostingSampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, inputs, teaching)),
  );
const RETAINED = /留在期末存货|stays in ending inventory/u;
const RELEASED = /释放|released/u;
const PRODUCTION_AGAINST_SALES = /产量|销量|产大于销|销大于产|production|sales units|sell more/iu;

describe("demoVariableCosting", () => {
  it("sample: absorption higher by 24,000.00, all of it retained in ending inventory", () => {
    const zh = answer("zh", ma16.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain(
      "变动成本法利润 56000.00 元，完全成本法利润 80000.00 元，完全成本法高 24000.00 元",
    );
    expect(zh).toContain("期初 0.00 元，期末 24000.00 元");
    expect(zh).toContain("本期固定制造费用中有 24000.00 元留在期末存货中");
    expect(zh).not.toMatch(RELEASED);
    const en = answer("en", ma16.inputs);
    expect(en).toContain("absorption costing is 24000.00 higher");
    expect(en).toContain("24000.00 of this period's fixed overhead stays in ending inventory");
  });

  it("case 2: absorption lower, only the release explains it", () => {
    const zh = answer("zh", cases.released.inputs);
    expect(zh).toContain("完全成本法低 24000.00 元");
    expect(zh).toContain("上期固定制造费用 24000.00 元在本期释放进销货成本");
    expect(zh).not.toMatch(RETAINED);
    expect(answer("en", cases.released.inputs)).toContain("absorption costing is 24000.00 lower");
  });

  it("case 4: both sources, and the identity 108,000 = 132,000 − 24,000", () => {
    const zh = answer("zh", cases.bothLayers.inputs);
    expect(zh).toMatch(RETAINED);
    expect(zh).toMatch(RELEASED);
    expect(zh).toContain("差额 108000.00 元 = 期末 132000.00 元 − 期初 24000.00 元");
  });

  it("case 1: equal profits, neither source said", () => {
    const zh = answer("zh", cases.balanced.inputs);
    expect(zh).toContain("两法利润相同");
    expect(zh).not.toMatch(RETAINED);
    expect(zh).not.toMatch(RELEASED);
  });

  it("cases 7 and 8: no claim from production against sales; case 8 lower despite retaining", () => {
    for (const inputs of [cases.noBeginningFixed.inputs, cases.releasedOutweighs.inputs])
      for (const text of everyAnswer(inputs)) expect(text).not.toMatch(PRODUCTION_AGAINST_SALES);
    expect(answer("zh", cases.noBeginningFixed.inputs)).toContain("两法利润相同");
    const zh = answer("zh", cases.releasedOutweighs.inputs);
    expect(zh).toContain("完全成本法低 155000.00 元");
    expect(zh).toMatch(RETAINED);
    expect(zh).toMatch(RELEASED);
  });

  it("case 9: balances of 24.00 reported, neither released nor retained said", () => {
    for (const text of everyAnswer(cases.nothingSold.inputs)) {
      expect(text).not.toMatch(RETAINED);
      expect(text).not.toMatch(RELEASED);
    }
    expect(answer("zh", cases.nothingSold.inputs)).toContain("期初 24.00 元，期末 24.00 元");
  });

  it("principles only when teaching, with the FIFO and unit cost assumption", () => {
    const zh = answer("zh", ma16.inputs, true);
    expect(zh).toContain("方向只看这个差额");
    expect(zh).toContain("假设期初单位变动成本与本期相同");
    expect(answer("en", ma16.inputs, true)).toContain("Accounting principles");
    expect(answer("zh", ma16.inputs)).not.toContain("会计原理");
    expect(answer("en", ma16.inputs)).not.toContain("Accounting principles");
  });
});
