import {
  type AiInterpretContext,
  type AssetGroupClaimFigures,
  type AssetGroupImpairmentClaims,
  type AssetGroupImpairmentInput,
  aiInterpretLimits,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
} from "@erp/core/application";
import { fa28Contrasts as cases, fa28AssetGroupImpairment as fa28 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimCases, claimExpectations } from "./support/asset-group-impairment-claim-patterns.ts";
import {
  assetGroupImpairmentContext,
  bases,
  combination,
  NEVER,
  reachableStructures,
} from "./support/demo-answer-cases-asset-group-impairment.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-55 (D1192 ③) AC 5–6: the demo answer quotes the context's own figures in both languages
// and says each claim value's sentence only in that value's cases; every counterexample is checked
// on the whole answer, both languages, with and without the principles (S63 rule 31). The demo
// quotes amounts ungrouped (1600000.00), the page groups them (1,600,000.00). The Copilot
// instruction's side is in http/ai-interpret-fa-s66-asset-group-impairment.test.ts.
const answer = (language: "zh" | "en", input: AssetGroupImpairmentInput, teaching = true) =>
  demoInterpretAnswer({
    ...assetGroupImpairmentContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: AssetGroupImpairmentInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/**
 * The widest text of each figure as the renderer quotes it, ungrouped (rule 35): RA, GNF and PV are
 * at most 9999999999.99; GCA, L and everything taken from L (remainder, unallocated, recognised)
 * at most 5999999999.94; the goodwill figures at most 999999999.99. Thirteen characters bound them
 * all. A capped count is one digit, at five for the English plural.
 */
const widest = "9999999999.99";
const widestFigures = Object.fromEntries(
  [
    "recoverable",
    "valueInUse",
    "groupNetFairValue",
    "groupCarrying",
    "loss",
    "goodwillLoss",
    "goodwillLeft",
    "remainder",
    "unallocated",
    "recognised",
  ].map((key) => [key, widest]),
) as unknown as AssetGroupClaimFigures;

/** All 36 reachable combinations (four bases × nine structures), each capped count at five. */
const reachable: AssetGroupImpairmentClaims[] = bases.flatMap((basis) =>
  reachableStructures.map((structure) => ({
    basis,
    ...structure,
    cappedCount: structure.floor === "some" ? 5 : 0,
  })),
);

const claimTextLength = (
  language: "zh" | "en",
  claims: AssetGroupImpairmentClaims,
  figures: AssetGroupClaimFigures,
) => Object.values(assetGroupImpairmentClaimText(language, claims, figures)).join("").length;

/**
 * The longest answer for `claims` at the widest figures: the demo answer of the widest case with
 * these claims, its own claim sentences swapped for the same sentences quoting the widest figures.
 */
function boundOf(language: "zh" | "en", teaching: boolean, claims: AssetGroupImpairmentClaims) {
  const base = assetGroupImpairmentContext(cases.widest.inputs, language);
  const result = { ...base.result, claims };
  const answerLength = demoInterpretAnswer({
    ...base,
    teaching,
    result,
  } as AiInterpretContext).length;
  const ownFigures = assetGroupImpairmentClaimFigures(result, base.input);
  return (
    answerLength -
    claimTextLength(language, claims, ownFigures) +
    claimTextLength(language, claims, widestFigures)
  );
}

/** D990 structural bound per language × teaching: the longest of the 36 combinations. */
function structuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...reachable.map((claims) => boundOf(language, teaching, claims)),
      );
  return bounds;
}
describe("demoAssetGroupImpairment", () => {
  it("case 1 (sample): basis, shortfall, goodwill, floor, in the task book's order", () => {
    const zh = answer("zh", fa28.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "可收回金额 4000000.00 取未来现金流量的现值，它高于公允价值减处置费用后的净额 3800000.00。",
      "资产组账面价值 5600000.00 高于可收回金额 4000000.00，分摊前差额 1600000.00，全部确认为减值损失。",
      "先冲减商誉 600000.00，冲完后余下 1000000.00",
      "有 1 项资产按比例应摊额超过其可承担额",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa28.inputs)).toContain(
      "Goodwill is first written down by 600000.00; what is left after that, 1000000.00,",
    );
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it.each([
    ["case 6", cases.allCapped.inputs, "1600000.00", "1000000.00"],
    ["case 17", cases.noRoom.inputs, "50.00", "0.00"],
  ])(
    "%s keeps the shortfall apart from the impairment actually recognised",
    (_, input, gap, loss) => {
      const [zh, , en] = everyAnswer(input);
      expect(zh).toContain(`分摊前差额 ${gap}。`);
      expect(zh).toContain(`实际确认的减值为 ${loss}，`);
      expect(en).toContain(`a shortfall before allocation of ${gap}.`);
      expect(en).toContain(`the impairment actually recognised is ${loss},`);
      for (const text of everyAnswer(input))
        expect(text).not.toMatch(/减值损失\s*(?:1,?600,?000|50)\.00|impairment loss (?:of )?\d/u);
    },
  );

  it("the teaching note follows ASBE 8 and forbids reversal, citing no IAS", () => {
    for (const text of everyAnswer(fa28.inputs).filter((_, at) => at % 2 === 0)) {
      expect(text).toMatch(/企业会计准则第8号|ASBE 8/u);
      expect(text).toMatch(/不得转回|may not be reversed/u);
      expect(text).not.toMatch(/IAS/u);
    }
    for (const text of everyAnswer(fa28.inputs).filter((_, at) => at % 2 === 1))
      expect(text).not.toMatch(/转回|revers/u);
  });

  it("D990 structural bound: every reachable combination at the widest figures fits", () => {
    for (const text of everyAnswer(cases.widest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    for (const length of Object.values(structuralBounds()))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 36 reachable claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "assetGroupImpairment");
    if (!entry?.claim) throw new Error("assetGroupImpairment is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => Parameters<typeof combination>[0];
    const covered = new Set(startsOf(entry).map(({ inputs }) => combination(claim(inputs))));
    const expected = reachable.map(combination);
    expect([...covered].sort()).toEqual([...expected].sort());
    expect(covered.size).toBe(36);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa28.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa28.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa28.inputs, true)).toContain("Principles: ");
    expect(answer("en", fa28.inputs, false)).not.toContain("Principles: ");
  });
});
