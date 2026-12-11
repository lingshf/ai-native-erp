import { calculateProcessCosting } from "@erp/core/application";
import type { AiInterpretContext } from "@erp/core/application";
import {
  ma8NoUnitsCompleted as none,
  ma8OpeningNotCompleted as notCompleted,
  ma8ProcessCosting as ma8,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoProcessCosting } from "../src/demo-ai-process-costing.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  processCostingElementsCancel,
  processCostingExactTie,
  processCostingNoOpening,
  processCostingRoundedTie,
} from "../../core/test/support/audit-08-inputs.ts";

// FAMA-17 (D937) AC5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma8.inputs) =>
  demoProcessCosting({ inputs, result: calculateProcessCosting(inputs) });

describe("demoProcessCosting", () => {
  it("quotes 49.00, 48.53, 10380.00 and 10800.00 in both languages", () => {
    for (const { text } of Object.values(answer(ma8.inputs)))
      for (const figure of ["49.00", "48.53", "10380.00", "10800.00", "51.00"])
        expect(text).toContain(figure);
    expect(answer(ma8.inputs).zh.text).toMatch(/^演示解读/u);
    expect(answer(ma8.inputs).zh.text).toContain("口径不同");
  });

  it("quotes no cost per unit completed when nothing was completed", () => {
    const { zh, en } = answer(none.inputs);
    expect(zh.text).toContain("本月无完工产品");
    expect(zh.text).toContain("1500.00");
    expect(en.text).toContain("1500.00");
    for (const text of [zh.text, en.text]) expect(text).not.toContain("200.00");
  });

  it("says FIFO does not apply when fewer units were completed than were open", () => {
    const { zh, en } = answer(notCompleted.inputs);
    expect(zh.text).toContain("先进先出法本月不适用");
    expect(en.text).toContain("FIFO does not apply");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean): AiInterpretContext => ({
      scope: "processCosting",
      teaching,
      language: "zh",
      inputs: ma8.inputs,
      result: calculateProcessCosting(ma8.inputs),
    });
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true))).toContain("混合平均");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma8.inputs, unitsCompleted: "1201" });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("49.00");
  });
});

// AUDIT-08 (D1158 ③): each claim value's sentence, only the changed sentences, in both languages.
describe("demoProcessCosting claims (AUDIT-08)", () => {
  const measuredDifferently = "covers this month's costs only; 48.53 is measured differently";
  const splitDifferently = {
    zh: "只是在完工产品与月末在产品之间分法不同",
    en: "split it differently",
  };
  const splitAlike = { zh: "分法也完全相同", en: "they split it the same way" };

  it("says FIFO's equivalent-unit cost is measured differently only with opening work", () => {
    const { zh, en } = answer(ma8.inputs);
    expect(zh.text).toContain("与 48.53 元口径不同");
    expect(en.text).toContain(measuredDifferently);
    expect(answer(processCostingExactTie).en.text).toContain(
      "covers this month's costs only; 20.00",
    );
  });

  it("says the 40.00 is the cost per unit completed when nothing was open", () => {
    const { zh, en } = answer(processCostingNoOpening);
    expect(zh.text).toContain("没有月初在产品，两种方法都只分配本月成本");
    expect(en.text).toContain("There is no opening work in process");
    for (const text of [zh.text, en.text]) expect(text).not.toContain("口径不同");
  });

  it("splits the cost differently, alike, or by weighted average alone", () => {
    for (const language of ["zh", "en"] as const) {
      expect(answer(ma8.inputs)[language].text).toContain(splitDifferently[language]);
      expect(answer(processCostingRoundedTie)[language].text).toContain(splitDifferently[language]);
      for (const inputs of [processCostingNoOpening, processCostingExactTie, none.inputs])
        expect(answer(inputs)[language].text).toContain(splitAlike[language]);
    }
    expect(answer(notCompleted.inputs).zh.text).toContain("只按加权平均法分配总成本");
    expect(answer(notCompleted.inputs).en.text).toContain("only the weighted-average method");
  });

  it("states the principle conditionally, even when the cost elements cancel out", () => {
    const { zh, en } = answer(processCostingElementsCancel);
    expect(zh.principles).toContain("两种方法的单位成本可能不同；没有月初在产品时，两者相同");
    expect(en.principles).toContain(
      "the unit costs may differ; with no opening work, they are the same",
    );
  });
});
