import {
  type AiInterpretContext,
  aiInterpretLimits,
  type EarningsPerShareInput,
} from "@erp/core/application";
import { fa23Contrasts as cases, fa23EarningsPerShare as fa23 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  bondRaisesEps,
  earningsPerShareResult,
  fourTried,
  lossNoPotential,
  optionAtPriceOnly,
  zeroEarningsOption,
  zeroEarningsWidest,
} from "./support/demo-answer-cases-earnings-per-share.ts";

// FAMA-46 (D1135 ⑤) AC 4: the demo answer quotes the claim gate's figures in both languages and
// says each sentence of the claim list only when `earningsPerShareClaims` says it holds; every
// counterexample is checked in both languages, with and without the principles (S60 rule 23).
const answer = (language: "zh" | "en", input: EarningsPerShareInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "earningsPerShare",
    teaching,
    language,
    input,
    result: earningsPerShareResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: EarningsPerShareInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: EarningsPerShareInput, ...claims: RegExp[]) => {
  for (const text of everyAnswer(input))
    for (const claim of claims) expect(text).not.toMatch(claim);
};
const alwaysIn = (input: EarningsPerShareInput, ...claims: RegExp[]) => {
  for (const text of everyAnswer(input)) for (const claim of claims) expect(text).toMatch(claim);
};

const INCLUDED = (id: string) =>
  new RegExp(`加入 ${id} 后每股收益降到|Including ${id} lowers`, "u");
const DILUTIVE = (id: string) => new RegExp(`${id} 有稀释性|${id} is dilutive`, "u");
const ENTERS = (id: string) => new RegExp(`${id}[^。.]*(进入试加|enters? the trials)`, "u");
const OUT_OF_MONEY = /不参与计算|left out of the calculation/u;
const ANTIDILUTIVE = /反稀释|antidilutive/u;
const NO_EFFECT = /每股收益不变|leaves EPS unchanged/u;
const LOSS = /亏损时|With a loss/u;
const BELOW = /低于基本每股收益|below basic EPS/u;
const NONE = /没有稀释性项目|No item is dilutive/u;
const NO_POTENTIAL = /没有期权或可转换债券|no options or convertible bonds/u;
const ALWAYS_DILUTIVE = /总是有稀释|一定有稀释|always dilut/iu;
const ABOVE_BASIC = /高于基本每股收益|(above|exceeds?) basic EPS/iu;
const ISSUE_ORDER = /按发行顺序|按发行先后|order of issue|issue order/iu;
const everyInput = [fa23.inputs, ...Object.values(cases).map(({ inputs }) => inputs), fourTried];

describe("demoEarningsPerShare", () => {
  it("case 1 (sample): O1 and C1 included, diluted 0.88 below basic 1.00", () => {
    const zh = answer("zh", fa23.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("加权平均股数 11500000.00，基本每股收益 1.00 元");
    expect(zh).toContain("加入 O1 后每股收益降到 0.98 元");
    expect(zh).toContain("稀释每股收益 0.88 元，低于基本每股收益 1.00 元");
    expect(answer("en", fa23.inputs)).toContain("Including C1 lowers EPS to 0.88");
    alwaysIn(fa23.inputs, INCLUDED("O1"), INCLUDED("C1"), ENTERS("O1"), BELOW);
    neverIn(fa23.inputs, ANTIDILUTIVE, LOSS, OUT_OF_MONEY, NONE);
  });

  it("case 2: C1 is antidilutive and never said to be included", () => {
    alwaysIn(cases.bondAntidilutive.inputs, ANTIDILUTIVE, INCLUDED("O1"));
    neverIn(cases.bondAntidilutive.inputs, INCLUDED("C1"), DILUTIVE("C1"), NONE);
  });

  it.each(["optionBelowPrice", "optionAtPrice"] as const)(
    "%s: O1 is left out, never entering or included",
    (key) => {
      alwaysIn(cases[key].inputs, OUT_OF_MONEY);
      neverIn(cases[key].inputs, ENTERS("O1"), INCLUDED("O1"), DILUTIVE("O1"), NONE);
    },
  );

  it("case 5: with a loss O1 enters but is antidilutive, never dilutive", () => {
    alwaysIn(cases.loss.inputs, ENTERS("O1"), ANTIDILUTIVE, LOSS, NONE);
    neverIn(cases.loss.inputs, INCLUDED("O1"), DILUTIVE("O1"), BELOW, OUT_OF_MONEY);
  });

  it("equalIsNotDecrease: nothing dilutive, never below basic", () => {
    alwaysIn(cases.equalIsNotDecrease.inputs, NONE);
    neverIn(cases.equalIsNotDecrease.inputs, BELOW, LOSS, NO_POTENTIAL);
  });

  // AUDIT-11 (D1160) FA23-2: with no option or bond at all, say so instead of "no item is dilutive".
  it.each([
    ["noPotentialShares", cases.noPotentialShares.inputs, "1.00"],
    ["lossNoPotential", lossNoPotential, "-0.10"],
  ] as const)("%s: no options or convertible bonds, diluted equals basic", (_, input, eps) => {
    expect(answer("zh", input)).toContain(
      `没有期权或可转换债券，稀释每股收益等于基本每股收益 ${eps} 元。`,
    );
    expect(answer("en", input)).toContain(
      `There are no options or convertible bonds, so diluted EPS equals basic EPS, ${eps}.`,
    );
    neverIn(input, NONE, BELOW, LOSS);
  });

  it("optionAtPriceOnly: an option is there but not dilutive, so the original sentence stays", () => {
    alwaysIn(optionAtPriceOnly, NONE, OUT_OF_MONEY);
    neverIn(optionAtPriceOnly, NO_POTENTIAL);
    neverIn(fa23.inputs, NO_POTENTIAL);
  });

  it("four items tried, two excluded, within the answer limit", () => {
    alwaysIn(fourTried, INCLUDED("O1"), INCLUDED("O2"), ANTIDILUTIVE, BELOW);
    neverIn(fourTried, INCLUDED("C1"), INCLUDED("C2"));
    for (const text of everyAnswer(fourTried))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("never says options or bonds always dilute, diluted above basic, or issue order", () => {
    for (const input of everyInput) neverIn(input, ALWAYS_DILUTIVE, ABOVE_BASIC, ISSUE_ORDER);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa23.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa23.inputs, false)).not.toContain("会计原理");
  });

  // AUDIT-07 (D1157, rule 31): a rise is antidilutive; an exactly equal EPS has no effect.
  it("a rise: C1 is antidilutive because EPS rises", () => {
    expect(answer("zh", bondRaisesEps)).toContain("加入 C1 后每股收益上升，有反稀释性，剔除。");
    expect(answer("en", bondRaisesEps)).toContain(
      "C1 is antidilutive (EPS rises when added) and excluded.",
    );
    neverIn(bondRaisesEps, NO_EFFECT);
  });

  it.each([
    ["equalIsNotDecrease", cases.equalIsNotDecrease.inputs, "C1"],
    ["zeroEarningsOption", zeroEarningsOption, "O1"],
  ] as const)("%s: EPS unchanged, %s is not dilutive and never antidilutive", (_, input, id) => {
    expect(answer("zh", input)).toContain(`加入 ${id} 后每股收益不变，无稀释性，不纳入。`);
    expect(answer("en", input)).toContain(
      `Adding ${id} leaves EPS unchanged; ${id} is not dilutive and is excluded.`,
    );
    neverIn(input, ANTIDILUTIVE);
  });

  it("a fall: the sample has neither sentence", () => {
    neverIn(fa23.inputs, NO_EFFECT, /每股收益上升|EPS rises/u);
  });

  it("several items with no effect are listed together", () => {
    expect(answer("zh", zeroEarningsWidest)).toContain(
      "分别加入 O1、O2、C1 后每股收益不变，无稀释性，不纳入。加入 C2 后每股收益上升",
    );
    expect(answer("en", zeroEarningsWidest)).toContain(
      "Adding O1 and O2 and C1 each leaves EPS unchanged; O1 and O2 and C1 are not dilutive and are excluded. C2 is antidilutive",
    );
  });
});
