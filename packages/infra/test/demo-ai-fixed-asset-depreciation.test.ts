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

  // AUDIT-06 (D1154) FA20-3: after the cap nothing is left for the last two years to share.
  it("capped: no remaining years share anything after the cap", () => {
    expect(answer("zh", cases.capped.inputs)).not.toContain("剩余至多两年平均摊销");
    expect(answer("en", cases.capped.inputs)).not.toContain("the remaining at most two years");
  });

  // FA20-1: with a life of 1 or 2 years no year is charged at 2 / life.
  it.each([
    ["oneYear", cases.oneYear.inputs],
    ["twoYears", cases.twoYears.inputs],
  ] as const)("%s: double declining charges no year at 2 / life", (_, inputs) => {
    const zh = answer("zh", inputs);
    expect(zh).toContain(
      "选中双倍余额递减法：年限不超过 2 年，没有按期初账面净值 × 2 / 年限计提的年份，各年平均摊销原值减净残值。",
    );
    expect(zh).not.toContain("从第 1 年起");
    const en = answer("en", inputs);
    expect(en).toContain(
      "Double declining is selected: with a life of 2 years or less no year is charged at 2 / life; the years share the cost less the residual value evenly.",
    );
    expect(en).not.toContain("From year 1");
  });

  // FA20-2: one year is not compared with anything; two equal years still are.
  it("oneYear: one year is stated, not called equal to the others", () => {
    const zh = answer("zh", cases.oneYear.inputs);
    expect(zh).toContain("只有 1 年，折旧 4500.00 元。");
    expect(zh).not.toContain("每年折旧相等");
    const en = answer("en", cases.oneYear.inputs);
    expect(en).toContain("There is one year, at 4500.00.");
    expect(en).not.toContain("All 1 years");
    expect(answer("zh", cases.twoYears.inputs)).toContain("2 年中每年折旧相等，均为 4500.00 元");
    expect(answer("en", cases.twoYears.inputs)).toContain("All 2 years are equal at 4500.00.");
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

// FAMA-40 (D1091) AC 5: by units, the demo says the total units are used up only when the inputs
// add up to it, never multiplies the shown rate, and names the period's entry.
const byUnits = (
  cost: string,
  residualValue: string,
  [totalUnits, priorUnits, periodUnits]: readonly [string, string, string],
): Inputs => ({
  cost,
  residualValue,
  usefulLifeYears: "5",
  method: "unitsOfProduction",
  totalUnits,
  priorUnits,
  periodUnits,
});
const textbook = (period: string) => byUnits("300000.00", "15000.00", ["500000", "0", period]);
const rounding = byUnits("100000.00", "0.00", ["30000", "10000", "10000"]);
const usedUp = byUnits("10000.00", "1000.00", ["1000", "900", "100"]);
const USED_UP = /已用尽|used up/u;

describe("demoFixedAssetDepreciation by units of production", () => {
  it("case 1 quotes the period's figures and entry, and nothing is used up", () => {
    const zh = answer("zh", textbook("4000"));
    for (const figure of ["2280.00", "0.5700", "282720.00"]) expect(zh).toContain(figure);
    expect(zh).toContain("借 管理费用 2280.00 元，贷 累计折旧 2280.00 元");
    for (const text of everyAnswer(textbook("4000"))) expect(text).not.toMatch(USED_UP);
  });

  it("case 3 says the total units are used up only because prior plus period equals total", () => {
    expect(answer("zh", usedUp)).toContain("预计总工作量已用尽，累计折旧等于应计折旧额");
    expect(answer("en", usedUp)).toMatch(USED_UP);
  });

  it("case 2 rounds running totals and never multiplies the shown rate", () => {
    for (const text of everyAnswer(rounding)) {
      expect(text).toContain("33333.34");
      expect(text).not.toMatch(
        /单位额 × 本期工作量|工作量相同[^。]*折旧(?:也)?相[同等]|3\.3333 ×|× 10000/u,
      );
    }
    expect(answer("zh", rounding)).toContain("按累计工作量比例取整再相减");
    expect(answer("zh", rounding, true)).toContain("工作量相同的两期，折旧可能相差 0.01 元");
  });

  it("case 4: the period is 0, so the period has no entry", () => {
    expect(answer("zh", textbook("0"))).toContain("本期折旧为 0，所以本期不做分录");
    for (const text of everyAnswer(textbook("0"))) expect(text).not.toMatch(UNIVERSAL);
  });
});
