// AUDIT-12 (D1161) MA5-2: the ✦ demo answer for a flexible budget replaces its closing volume
// sentence with one short sentence when a variance is exactly zero for a stated reason, and is
// never longer for it (D990).
import { describe, expect, it } from "vitest";
import {
  calculateFlexibleBudget,
  type FlexibleBudgetClaims,
  type FlexibleBudgetInputs,
} from "@erp/core/contracts/flexible-budget";
import { ma5FlexibleBudget } from "@erp/core/textbook";
import {
  demoFlexibleBudget,
  volumeGeneral,
  volumeSentence,
} from "../src/demo-ai-flexible-budget.ts";
import { calculatorAnswerCases } from "./support/demo-answer-cases-calculators.ts";

const sample = ma5FlexibleBudget.inputs as FlexibleBudgetInputs;
const answer = (overrides: Partial<FlexibleBudgetInputs> = {}) => {
  const inputs = { ...sample, ...overrides };
  const script = demoFlexibleBudget({ inputs, result: calculateFlexibleBudget(inputs) });
  return { zh: script.zh.text, en: script.en.text };
};

const fixedReasons: FlexibleBudgetClaims["fixedVolumeReason"][] = [
  "noFixedOverhead",
  "volumeAsBudgeted",
  null,
];
const variableReasons: FlexibleBudgetClaims["variableEfficiencyReason"][] = [
  "noVariableRate",
  "hoursAsStandard",
  null,
];
const reasonCombinations = fixedReasons
  .flatMap((fixedVolumeReason) =>
    variableReasons.map((variableEfficiencyReason) => ({
      fixedVolumeReason,
      variableEfficiencyReason,
    })),
  )
  .filter((claims) => claims.fixedVolumeReason || claims.variableEfficiencyReason);

describe("volumeSentence", () => {
  it("covers all eight combinations with a reason", () => {
    expect(reasonCombinations).toHaveLength(8);
  });

  it.each(reasonCombinations)("is never longer than the general sentence: %o", (claims) => {
    for (const language of ["zh", "en"] as const) {
      const sentence = volumeSentence(language, claims);
      expect(sentence).not.toBe(volumeGeneral[language]);
      expect(sentence.length).toBeLessThanOrEqual(volumeGeneral[language].length);
    }
  });

  it("keeps the general sentence when neither reason holds", () => {
    const none = { fixedVolumeReason: null, variableEfficiencyReason: null };
    expect(volumeSentence("zh", none)).toBe(volumeGeneral.zh);
    expect(volumeSentence("en", none)).toBe(volumeGeneral.en);
  });
});

describe("demoFlexibleBudget's volume sentence", () => {
  it("keeps the sample's answer ending in the general sentence", () => {
    const { zh, en } = answer();
    expect(zh.endsWith(volumeGeneral.zh)).toBe(true);
    expect(en.endsWith(volumeGeneral.en)).toBe(true);
  });

  it("says only that the fixed overhead budget is zero, not the actual cost", () => {
    for (const overrides of [
      { fixedOverheadBudget: "0", actualFixedOverhead: "0" },
      { fixedOverheadBudget: "0" },
    ]) {
      const { zh, en } = answer(overrides);
      expect(zh.endsWith("。无固定费用预算，产量差异为 0。")).toBe(true);
      expect(en.endsWith(" No fixed overhead budget: zero volume variance.")).toBe(true);
      expect(zh).not.toContain("无固定制造费用，");
      expect(en).not.toContain("No fixed overhead,");
    }
  });

  it("says units equal budget without saying capacity was used as planned", () => {
    const { zh, en } = answer({ actualUnits: "1200" });
    expect(zh.endsWith("。产量等于预算，产量差异为 0。")).toBe(true);
    expect(en.endsWith(" Units equal budget, so volume variance is zero.")).toBe(true);
    expect(zh).not.toContain("按计划利用");
    expect(en).not.toContain("as planned");
  });

  it("adds the variable reason to the capacity half", () => {
    const zeroRate = answer({ variableOverheadRate: "0", actualVariableOverhead: "0" });
    expect(zeroRate.zh.endsWith("。产量差异只反映产能，非多花钱；分配率为零，效率差异为 0。")).toBe(
      true,
    );
    expect(
      zeroRate.en.endsWith(
        " Volume variance shows capacity use, not spending; zero variable rate, so efficiency variance is zero.",
      ),
    ).toBe(true);
    const standard = answer({ actualHours: "500" });
    expect(standard.zh.endsWith("；工时合标准，效率差异为 0。")).toBe(true);
    expect(standard.en.endsWith("; hours equal standard, so efficiency variance is zero.")).toBe(
      true,
    );
  });

  it("joins both reasons into one sentence when both hold", () => {
    const { zh, en } = answer({ actualUnits: "1200", actualHours: "600" });
    expect(zh.endsWith("。产量等于预算，产量差异为 0；工时合标准，效率差异为 0。")).toBe(true);
    expect(
      en.endsWith(
        " Units equal budget, so volume variance is zero; hours equal standard, so efficiency variance is zero.",
      ),
    ).toBe(true);
  });

  it("keeps the general sentence a millionth of an hour off standard", () => {
    expect(answer({ actualHours: "500.000001" }).en.endsWith(volumeGeneral.en)).toBe(true);
  });

  it("gives only the general sentence for an invalid result", () => {
    const { en } = answer({ standardHoursPerUnit: "0" });
    expect(en.endsWith(volumeGeneral.en)).toBe(true);
  });
});

// AI-LEN-02 (D1162) shortens the English answer only: the Chinese answers for the sample and its
// claim-preserving widening stay as they were on main f521e6f.
describe("demoFlexibleBudget's Chinese answer", () => {
  const zhBefore: Readonly<Record<string, string>> = {
    "MA-5":
      "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。营业利润的弹性预算差异 −4,690.00（不利），销量差异 −7,200.00（不利）；制造费用总差异 2,920.00（不利），其中变动制造费用耗费差异 260.00（不利），变动制造费用效率差异 160.00（不利），固定制造费用耗费差异 500.00（不利），固定制造费用产量差异 2,000.00（不利）。弹性预算按实际产量重排预算，实际减弹性预算是经营控制的差异（价格、耗用与费用水平），弹性预算减静态预算是销量变化带来的差异；固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。",
    "MA-5 widest":
      "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。营业利润的弹性预算差异 1,000,000,000,001,999,987,999,996,979,980,000,021.03（有利），销量差异 9,000,000,000,008,999,982.00（有利）；制造费用总差异 −999,999,999,999,999,987,999,999,000,000,000,021.01（有利），其中变动制造费用耗费差异 −999,999,999,998,999,998,000,000.01（有利），变动制造费用效率差异 −999,999,999,998,999,988,000,000,000,002,000,021.00（有利），固定制造费用耗费差异 0.00（持平），固定制造费用产量差异 0.00（不利*）（*按未舍入差异判定）。弹性预算按实际产量重排预算，实际减弹性预算是经营控制的差异（价格、耗用与费用水平），弹性预算减静态预算是销量变化带来的差异；固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。",
  };

  it.each(Object.entries(zhBefore))("is unchanged for %s", (name, before) => {
    const found = calculatorAnswerCases.find((answerCase) => answerCase.name === name);
    if (!found) throw new Error(`missing answer case ${name}`);
    const { inputs } = found.context as { inputs: FlexibleBudgetInputs };
    const script = demoFlexibleBudget({ inputs, result: calculateFlexibleBudget(inputs) });
    expect(script.zh.text).toBe(before);
  });
});
