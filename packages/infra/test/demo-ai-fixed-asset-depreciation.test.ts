import type { AiInterpretContext } from "@erp/core/application";
import {
  fa20Contrasts as cases,
  fa20FixedAssetDepreciation as fa20,
  fa20Widest,
  fa20With,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { fixedAssetDepreciationResult } from "./support/demo-answer-cases-fixed-asset-depreciation.ts";

// FAMA-38 (D1086) AC 5: the demo answer quotes the context's own figures in both languages, says
// the years are equal only when `equalYears` does, and describes no row the excerpt leaves out.
type Inputs = Parameters<typeof fixedAssetDepreciationResult>[0];
const answer = (language: "zh" | "en", inputs: Inputs = fa20.inputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "fixedAssetDepreciation",
    teaching,
    language,
    inputs,
    result: fixedAssetDepreciationResult(inputs),
  } satisfies AiInterpretContext);
const UNIVERSAL = /每年|各年都|every year|each year/iu;
const SOY_ALWAYS_FALLS = /(?<!权数|不一定)逐年递减|decreases every year/u;
const everyAnswer = (inputs: Inputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, inputs, teaching)),
  );

describe("demoFixedAssetDepreciation", () => {
  it("quotes D, the three first years, the switch year and the entry", () => {
    for (const text of [answer("zh"), answer("en")])
      for (const figure of ["96000.00", "19200.00", "40000.00", "32000.00"])
        expect(text).toContain(figure);
    const zh = answer("zh");
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("从第 4 年起");
    expect(zh).toContain("不扣净残值");
    expect(zh).toContain("借 管理费用 40000.00 元，贷 累计折旧 40000.00 元");
    expect(answer("en")).toContain("From year 4");
  });

  it("case 4: year 3 reaches the cap and the later years are 0", () => {
    expect(answer("zh", cases.capped.inputs)).toContain("第 3 年取到上限");
    expect(answer("zh", cases.capped.inputs)).toContain("之后折旧为 0");
    expect(answer("en", cases.capped.inputs)).toContain("Year 3 reaches the cap");
  });

  it("cases 1, 7 and 8b claim nothing for every year", () => {
    for (const inputs of [cases.rounding.inputs, fa20Widest.inputs, cases.twoCents.inputs])
      for (const text of everyAnswer(inputs)) expect(text).not.toMatch(UNIVERSAL);
    expect(answer("zh", fa20With({ method: "straightLine" }))).toContain(
      "5 年中每年折旧相等，均为 19200.00 元",
    );
  });

  it("case 7: year 50 jumps above year 1, and year 48 is never quoted", () => {
    const zh = answer("zh", fa20Widest.inputs);
    expect(zh).toContain("第 50 年（末年）折旧 70467552.91 元，高于第 1 年的 40000000.00 元");
    expect(zh).toContain("末年跳升");
    expect(answer("en", fa20Widest.inputs)).toContain("so the last two years jump");
    for (const text of everyAnswer(fa20Widest.inputs)) expect(text).not.toContain("5872296.08");
  });

  it("case 8: year 1 is 0, so there is no first-year entry", () => {
    expect(answer("zh", cases.cent.inputs)).toContain("第 1 年折旧为 0，所以没有首年分录");
    expect(answer("en", cases.cent.inputs)).toContain("so there is no first-year entry");
  });

  it("never says the sum of the years' digits always falls; principles only when teaching", () => {
    for (const inputs of [fa20.inputs, cases.twoCents.inputs, cases.fourYears.inputs])
      for (const text of everyAnswer(inputs)) expect(text).not.toMatch(SOY_ALWAYS_FALLS);
    const zh = answer("zh", fa20.inputs, true);
    expect(zh).toContain("三种方法的折旧总额都等于原值减预计净残值，只是各年分法不同");
    expect(zh).toContain("显示金额受按分取整影响，不一定逐年递减");
    expect(zh).toContain("末两年可能较转换前跳升");
    expect(zh).not.toContain("会跳升");
    const en = answer("en", fa20.inputs, true);
    expect(en).toContain("Accounting principles");
    expect(en).toContain("if some remains at the switch, those years can jump");
    expect(answer("zh")).not.toContain("会计原理");
    expect(answer("en")).not.toContain("Accounting principles");
  });
});
