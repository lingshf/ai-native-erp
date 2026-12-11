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
