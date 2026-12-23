import {
  type AiInterpretContext,
  aiInterpretLimits,
  type EquityMethodTransitionInput,
  equityMethodTransitionClaimValues,
} from "@erp/core/application";
import {
  fa42Contrasts as cases,
  fa42EquityMethodTransition as fa42,
  withFa42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  equityMethodTransitionContext,
  equityMethodTransitionResult,
  NEVER,
} from "./support/demo-answer-cases-equity-method-transition.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/equity-method-transition-claim-patterns.ts";

// FAMA-86 (D1331) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama86.out.txt prints the sample, b and d;
// each claim value's sentence appears only in its own cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-fa-s82-equity-method-transition.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: EquityMethodTransitionInput, teaching = true) =>
  demoInterpretAnswer({
    ...equityMethodTransitionContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: EquityMethodTransitionInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample and every fixed contrast: a–k, k2, r1′, r2′, r4′ and w1–w3. */
const named = [
  ["sample", fa42.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, EquityMethodTransitionInput][];
const { initialDifference: everyInitial, disposal: everyDisposal } =
  equityMethodTransitionClaimValues;
const combinations = everyInitial.flatMap((initial) =>
  everyDisposal.map((disposal) => `${initial}/${disposal}`),
);

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n会计原理：因处置部分股权丧失控制、但仍有重大影响或共同控制时，剩余股权由成本法改按权益法核算。剩余投资成本小于按剩余比例享有的取得日可辨认净资产公允价值份额的，差额调增投资成本并计入留存收益。取得日至处置日被投资单位的净损益、现金股利与其他综合收益按剩余比例追溯调整：以前年度的计入留存收益，本年的计入投资收益，其他综合收益计入其他综合收益。本页只计算，不记账。",
  en: "\n\nAccounting principles: Selling part of a subsidiary but keeping significant influence moves the rest to the equity method. A retained cost below its share of the acquisition-date fair value is topped up through retained earnings. Profit, dividends and OCI since acquisition follow at the retained percentage: earlier years to retained earnings, this year to investment income. Nothing is posted.",
};

/** The facts and outcome sentences; the sample, b and d differ only in FV0, P, RE and AC. */
const facts = {
  zh: (fv0: string, p: string) =>
    `原投资成本 6,000,000.00、持股 60.00%，取得日可辨认净资产公允价值 ${fv0}；处置 20.00%，价款 ${p}；以前年度净利润 1,500,000.00、现金股利 300,000.00，本年处置前净利润 500,000.00，其他综合收益变动 200,000.00；盈余公积提取比例 10.00%。`,
  en: (fv0: string, p: string) =>
    `Cost 6,000,000.00 for 60.00%, fair net assets ${fv0}; sold 20.00% for ${p}; prior profit 1,500,000.00, dividends 300,000.00, this year 500,000.00, OCI 200,000.00; reserve 10.00%.`,
};
const outcome = {
  zh: (re: string, ac: string) =>
    `剩余持股 40.00%：调整留存收益 ${re}，本年处置前净损益份额 200,000.00 计入投资收益，其他综合收益份额 80,000.00；追溯调整后的账面价值 ${ac}。`,
  en: (re: string, ac: string) =>
    `Retained 40.00%: retained earnings ${re}, this year's share 200,000.00 to investment income, OCI 80,000.00; adjusted carrying amount ${ac}.`,
};
const goodwill = {
  zh: "剩余投资成本 4,000,000.00 高于按剩余比例享有的取得日可辨认净资产公允价值份额 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。",
  en: "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
};
const gain = {
  zh: "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
  en: "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
};
const bargain = {
  zh: "剩余投资成本 4,000,000.00 低于按剩余比例享有的取得日可辨认净资产公允价值份额 4,400,000.00，差额 400,000.00 调增投资成本并计入留存收益。",
  en: "Remaining cost 4,000,000.00 is below its 4,400,000.00 share of fair net assets: 400,000.00 added to cost and retained earnings.",
};
const loss = {
  zh: "处置价款 1,800,000.00 低于处置部分的账面价值 2,000,000.00，处置损失 200,000.00；本年投资收益合计 0.00。",
  en: "Proceeds 1,800,000.00 are below the 2,000,000.00 carrying amount sold: a 200,000.00 loss; investment income 0.00.",
};
type Sentences = Record<Language, string>;
/** One printed answer: FV0, P, RE and AC fill the facts and outcome, then the two claims. */
function example(
  name: string,
  input: EquityMethodTransitionInput,
  lengths: [number, number],
  [fv0, p, re, ac]: string[],
  difference: Sentences,
  disposal: Sentences,
) {
  const sentences = (language: Language) => [
    facts[language](fv0 ?? "", p ?? ""),
    outcome[language](re ?? "", ac ?? ""),
    difference[language],
    disposal[language],
  ];
  return { name, input, lengths, zh: sentences("zh"), en: sentences("en") };
}

/** recompute-fama86.out.txt `== answers`: the sample, b and d, each sentence after the opening. */
const sampleFigures = ["9,000,000.00", "2,600,000.00", "480,000.00", "4,760,000.00"];
const bFigures = ["11,000,000.00", "2,600,000.00", "880,000.00", "5,160,000.00"];
const dFigures = ["9,000,000.00", "1,800,000.00", "480,000.00", "4,760,000.00"];
const printed = [
  example("sample", fa42.inputs, [656, 1057], sampleFigures, goodwill, gain),
  example("b", cases.bargain.inputs, [659, 1070], bFigures, bargain, gain),
  example("d", cases.disposalLoss.inputs, [650, 1054], dFigures, goodwill, loss),
];
const WIDEST = "999999999.99";
/** D1331 D990's placeholders: each no narrower than the widest legal value of its figure. */
const NEGATIVE = `-${WIDEST}`;
const WIDE16 = "3999999999.96";

/** Every placeholder as wide as the renderer can quote it (D1331 D990, recompute-fama86.py). */
function lengthOf(language: Language, teaching: boolean, combination: string) {
  const [initialDifference, disposal] = combination.split("/");
  const fields = Object.keys(fa42.inputs).map((field) => [field, WIDEST]);
  const input = {
    ...Object.fromEntries(fields),
    ...{ priorProfit: NEGATIVE, currentProfit: NEGATIVE, ociChange: NEGATIVE },
    ...{ originalPercent: "100.00", disposedPercent: "99.99", reserveRate: "100.00" },
  };
  const result = {
    ...Object.fromEntries(
      Object.keys(equityMethodTransitionResult(fa42.inputs)).map((key) => [key, WIDEST]),
    ),
    remainingPercent: "50.00",
    disposalGain: NEGATIVE,
    costLessShare: NEGATIVE,
    currentShare: NEGATIVE,
    ociShare: NEGATIVE,
    retainedEarningsAdjustment: WIDE16,
    adjustedCarryingAmount: WIDE16,
    investmentIncome: `-${WIDE16}`,
    claims: { initialDifference, disposal },
  };
  const context = { scope: "equityMethodTransition", language, teaching, input, result } as const;
  return demoInterpretAnswer(context as AiInterpretContext).length;
}

describe("demoEquityMethodTransition", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised: 02600000 and 2600000.0 as 2,600,000.00, 60 as 60.00", () => {
    const [quoted] = printed[0].zh;
    expect(answer("zh", withFa42({ disposalProceeds: "02600000" }))).toContain(quoted);
    expect(
      answer("zh", withFa42({ disposalProceeds: "2600000.0", originalPercent: "60" })),
    ).toContain(quoted);
  });

  it("n5: a profit of -0 is quoted as 0.00, without a sign", () => {
    const text = answer("zh", withFa42({ currentProfit: "-0" }));
    expect(text).toContain("本年处置前净利润 0.00，");
    expect(text).not.toMatch(/[-\u2212]0\.00/u);
  });

  it("negative figures are grouped and signed with U+2212, never a hyphen", () => {
    expect(answer("zh", cases.investeeLosses.inputs)).toContain(
      "以前年度净利润 \u2212500,000.00、现金股利 300,000.00，本年处置前净利润 \u2212800,000.00，其他综合收益变动 \u2212100,000.00",
    );
    expect(answer("en", cases.investeeLosses.inputs)).toContain(
      "retained earnings \u2212320,000.00, this year's share \u2212320,000.00 to investment income, OCI \u221240,000.00",
    );
    expect(answer("en", cases.w3.inputs)).toContain("investment income \u22121,000,000,000.00.");
    expect(answer("zh", cases.w1.inputs)).toContain("追溯调整后的账面价值 2,499,800,039.98。");
    for (const { inputs } of [cases.investeeLosses, cases.w3])
      for (const text of everyAnswer(inputs)) expect(text).not.toMatch(/-\d/u);
  });

  it.each(named)("%s says only its own claims' words", (_, input) => {
    const { said, unsaid } = claimExpectations(equityMethodTransitionResult(input));
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoEquityMethodTransition teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa42.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa42.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.bargain.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: all nine claim combinations at the widest fit", () => {
    for (const [, input] of named)
      for (const text of everyAnswer(input))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, string[]> = {};
    const measured: Record<string, number> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = combinations.map((combination) =>
          lengthOf(language, teaching, combination),
        );
        bounds[key] = Math.max(...lengths);
        widest[key] = combinations.filter((_, at) => lengths[at] === bounds[key]);
        measured[key] = Math.max(
          ...named.map(([, input]) => answer(language, input, teaching).length),
        );
        expect(measured[key]).toBeLessThanOrEqual(bounds[key]);
      }
    console.info("FA-42 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama86.py); zh ties bargain/gain with bargain/loss.
    expect(bounds).toEqual({ "zh+principles": 727, zh: 544, "en+principles": 1141, en: 744 });
    const zhWidest = ["bargain/gain", "bargain/loss"];
    expect(widest).toEqual({
      "zh+principles": zhWidest,
      zh: zhWidest,
      "en+principles": ["bargain/loss"],
      en: ["bargain/loss"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(59);
  });

  it("D990: the search's starts cover all nine claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "equityMethodTransition");
    if (!entry?.claim) throw new Error("equityMethodTransition is not registered with its claims");
    const seen = startsOf(entry).map(({ inputs }) => {
      const { claims } = equityMethodTransitionResult(inputs as EquityMethodTransitionInput);
      return `${claims.initialDifference}/${claims.disposal}`;
    });
    expect([...new Set(seen)].sort()).toEqual([...combinations].sort());
  });
});
