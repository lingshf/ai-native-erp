import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateFairValueMeasurement,
  type FairValueMeasurementInput,
  fairValueMeasurementClaimValues,
} from "@erp/core/application";
import {
  fa40Contrasts as cases,
  fa40FairValueMeasurement as fa40,
  withFa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  fairValueMeasurementContext,
  NEVER,
} from "./support/demo-answer-cases-fair-value-measurement.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/fair-value-measurement-claim-patterns.ts";

// FAMA-82 (D1321) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama82.out.txt prints the sample and a;
// each claim value's sentence appears only in that value's cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-fa-s80-fair-value-measurement.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: FairValueMeasurementInput, teaching = true) =>
  demoInterpretAnswer({
    ...fairValueMeasurementContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: FairValueMeasurementInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa40.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, FairValueMeasurementInput][];
const { basis: everyBasis } = fairValueMeasurementClaimValues;

function basisOf(input: FairValueMeasurementInput) {
  const result = calculateFairValueMeasurement(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims.basis;
}

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n会计原理：公允价值是市场参与者在计量日发生的有序交易中，出售一项资产所能收到的价格。有主要市场（交易量和交易活跃程度最高的市场）时按主要市场的价格计量；没有主要市场时，按扣除交易费用和运输费用后能以最高金额出售资产的最有利市场的价格计量。交易费用只用来比较市场，不调整公允价值；运输费用要从价格中扣除。本页只计算，不记账。",
  en: "\n\nAccounting principles: Fair value is the price received to sell an asset in an orderly transaction between market participants at the measurement date. It uses the principal market (the greatest volume and level of activity) or, without one, the most advantageous market: the one that nets the most after transaction and transport costs. Transaction costs only compare markets and do not adjust fair value; transport costs are deducted from the price. Nothing is posted.",
};

const sampleFacts = {
  zh: "市场 A：价格 26.00，交易费用 3.00，运输费用 2.00；市场 B：价格 25.00，交易费用 1.00，运输费用 2.00；",
  en: "Market A: price 26.00, transaction costs 3.00, transport costs 2.00; market B: price 25.00, transaction costs 1.00, transport costs 2.00;",
};

/** recompute-fama82.out.txt: the sample and a, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: fa40.inputs,
    lengths: [394, 1006],
    zh: [
      `${sampleFacts.zh}主要市场：无。`,
      "没有主要市场，市场 B 扣除交易费用和运输费用后的净额 22.00 高于市场 A 的 21.00，是最有利市场；公允价值为其价格 25.00 减运输费用 2.00，即 23.00，低于市场 A 的 24.00：交易费用只用来选市场，不计入公允价值。",
    ],
    en: [
      `${sampleFacts.en} principal market: none.`,
      "With no principal market, market B is the most advantageous: its 22.00 net after transaction and transport costs beats market A's 21.00. Fair value is its 25.00 price less 2.00 transport, 23.00, below market A's 24.00: transaction costs only pick the market and are not part of fair value.",
    ],
  },
  {
    name: "a",
    input: cases.principalA.inputs,
    lengths: [362, 893],
    zh: [
      `${sampleFacts.zh}主要市场：市场 A。`,
      "市场 A 是主要市场，按其价格 26.00 减运输费用 2.00 计量，公允价值 24.00；市场 B 的净额 22.00 虽高于本市场的 21.00，有主要市场时仍用主要市场。",
    ],
    en: [
      `${sampleFacts.en} principal market: market A.`,
      "Market A is the principal market, so fair value is its 26.00 price less 2.00 transport, 24.00; market B's 22.00 net beats its 21.00, but the principal market still applies.",
    ],
  },
] as const;

const WIDEST = "999999999.99";
/** Every placeholder as wide as the renderer can quote it (D1321 D990, recompute-fama82.py). */
function lengthOf(language: Language, teaching: boolean, basis: (typeof everyBasis)[number]) {
  const input = {
    principalMarket: "A",
    priceA: WIDEST,
    transactionCostA: WIDEST,
    transportCostA: WIDEST,
    priceB: WIDEST,
    transactionCostB: WIDEST,
    transportCostB: WIDEST,
  };
  const result = {
    netA: WIDEST,
    netB: WIDEST,
    priceLessTransportA: WIDEST,
    priceLessTransportB: WIDEST,
    fairValue: WIDEST,
    market: "A",
    claims: { basis },
  } as const;
  const context = { scope: "fairValueMeasurement", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoFairValueMeasurement", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("a′: the inputs are quoted normalised, 026 and 26.0 as 26.00", () => {
    const [quoted] = printed[0].zh;
    expect(answer("zh", withFa40({ priceA: "026" }))).toContain(quoted);
    expect(answer("zh", withFa40({ priceA: "26.0", transactionCostB: "1" }))).toContain(quoted);
  });

  it("w1 and w2 group the figures", () => {
    expect(answer("en", cases.w1.inputs)).toContain("Fair value is its 999,999,999.99 price");
    expect(answer("zh", cases.w2.inputs)).toContain("公允价值 999,999,999.98；");
  });

  it.each(named)("%s says only its own claim's sentence", (_, input) => {
    const { said, unsaid } = claimExpectations(fairValueMeasurementContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      expect(text).toMatch(said);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoFairValueMeasurement teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa40.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa40.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.principalA.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every claim value at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, string[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = everyBasis.map((basis) => lengthOf(language, teaching, basis));
        bounds[key] = Math.max(...lengths);
        widest[key] = everyBasis.filter((_, at) => lengths[at] === bounds[key]);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-40 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama82.py): both languages at mostAdvantageousNotHighest;
    // margin 77.
    expect(bounds).toEqual({ "zh+principles": 510, zh: 347, "en+principles": 1123, en: 651 });
    const notHighest = ["mostAdvantageousNotHighest"];
    expect(widest).toEqual({
      "zh+principles": notHighest,
      zh: notHighest,
      "en+principles": notHighest,
      en: notHighest,
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(77);
  });

  it("D990: the search's starts cover all 4 claim values", () => {
    const entry = searchEntries.find(({ scope }) => scope === "fairValueMeasurement");
    if (!entry?.claim) throw new Error("fairValueMeasurement is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as FairValueMeasurementInput);
    expect([...new Set(starts.map(basisOf))].sort()).toEqual([...everyBasis].sort());
  });
});
