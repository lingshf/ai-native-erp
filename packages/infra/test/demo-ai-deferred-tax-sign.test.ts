import { calculateDeferredTax } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  type Fa11SignGroup,
  fa11SignForbidden,
  fa11SignGroupOf,
  fa11SignGroups,
} from "../../core/test/support/fa11-sign-inputs.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

type Inputs = Parameters<typeof calculateDeferredTax>[0];
const TOTALS_EQUAL_ZH =
  "递延所得税资产和负债的期初、期末合计分别相等，递延所得税为零，所得税费用等于当期所得税。";
const TOTALS_EQUAL_EN =
  "The deferred tax asset and liability totals are each the same at the start and the end of the period, so the deferred tax is zero and the income tax expense equals the current tax.";

// FA11-SIGN (D1172): every direction group, in both languages, with teaching on and off.
const signText = (group: Fa11SignGroup, language: "zh" | "en", teaching: boolean) =>
  demoInterpretAnswer({
    scope: "deferredTax",
    teaching,
    language,
    inputs: group.inputs,
    result: calculateDeferredTax(group.inputs),
  });
const signed = (movement: string) => movement.startsWith("-");
const unsigned = (movement: string) => movement.replace(/^-/, "");
const zhSide = (name: string, movement: string) =>
  movement === "0.00"
    ? `${name}本期合计不变`
    : `${name}本期${signed(movement) ? "减少" : "增加"} ${unsigned(movement)} 元`;
const enSide = (name: string, movement: string) =>
  movement === "0.00"
    ? `the ${name} total was unchanged`
    : `the ${name} ${signed(movement) ? "fell" : "rose"} by ${unsigned(movement)}`;
/** The phrases each group's answer must say, per the task book's wording table. */
function expectedPhrases(group: Fa11SignGroup, language: "zh" | "en"): string[] {
  const { effect, liability, asset } = group;
  if (effect === "zero" && liability === "0.00")
    return [language === "zh" ? TOTALS_EQUAL_ZH : TOTALS_EQUAL_EN];
  if (effect === "zero") {
    const both = signed(asset) ? ["都减少", "both fell by"] : ["都增加", "both rose by"];
    return language === "zh"
      ? [`本期${both[0]} ${unsigned(asset)} 元，相互抵消`]
      : [`${both[1]} ${unsigned(asset)}, so they offset`];
  }
  return language === "zh"
    ? [
        zhSide("递延所得税资产", asset),
        zhSide("负债", liability),
        "两项变动的净影响即上文的递延所得税",
      ]
    : group.effect === "expense"
      ? [enSide("deferred tax liability", liability), enSide("asset", asset), "their net effect"]
      : [enSide("deferred tax asset", asset), enSide("liability", liability), "their net effect"];
}
/** The forbidden phrases for a group: comparisons and signs always, offsets and "no movement" by case. */
function forbiddenPhrases(group: Fa11SignGroup): readonly string[] {
  const { comparison, signed: signedWords, offset, noMovement } = fa11SignForbidden;
  const unchangedSide = group.liability === "0.00" || group.asset === "0.00";
  return [
    ...comparison,
    ...signedWords,
    ...(group.effect === "zero" ? [] : offset),
    ...(unchangedSide ? noMovement : []),
    ...(group.effect === "zero" && group.liability === "0.00"
      ? ["增加", "减少", " rose ", " fell "]
      : []),
  ];
}

describe("FA11-SIGN direction wording", () => {
  describe.each(fa11SignGroups)("$name", (group) => {
    it.each([
      ["zh", false],
      ["zh", true],
      ["en", false],
      ["en", true],
    ] as const)(
      "%s, teaching %s: says each direction and never the signed comparison",
      (language, teaching) => {
        const text = signText(group, language, teaching);
        for (const phrase of expectedPhrases(group, language)) expect(text).toContain(phrase);
        for (const phrase of forbiddenPhrases(group)) expect(text).not.toContain(phrase);
        if (group.effect === "expense") {
          expect(text).toContain(
            language === "zh" ? "所得税费用大于应交所得税" : "The expense is above the tax payable",
          );
        }
      },
    );
  });
});

describe("FA11-SIGN search registration", () => {
  it("starts the length search in every direction group", () => {
    const entry = searchEntries.find(({ scope }) => scope === "deferredTax");
    const reached = new Set(
      startsOf(entry as (typeof searchEntries)[number]).map(({ inputs }) =>
        fa11SignGroupOf(inputs as Inputs),
      ),
    );
    for (const group of fa11SignGroups) expect(reached).toContain(fa11SignGroupOf(group.inputs));
  });
});
