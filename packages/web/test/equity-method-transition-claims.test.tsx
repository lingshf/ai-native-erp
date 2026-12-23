// FAMA-86 (D1331 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own four
// tables and exactly the two claim sentences of its own `result.claims`, none of another value's;
// the task's "Claim 渲染清单" word for word for the sample, a–d and k (b the bargain, d the loss,
// k the half cent and a negative investment income) in Chinese and English, the difference and the
// disposal gain quoted without sign; the "不说" list; and the three whole-set rules (r1–r4), which
// show only the rule text and put ✦ out of scope, while r1′ (pd 40) recovers.
import {
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
} from "@erp/core/contracts/equity-method-transition";
import {
  type EquityMethodTransitionContrast,
  fa42Contrasts,
  fa42EquityMethodTransition,
  fa42RuleBreaks,
  withFa42,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { equityMethodTransitionEn as en } from "../src/equity-method-transition/equity-method-transition-labels-en.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  adjusted,
  amountsOf,
  belowInfluence,
  claims,
  earnings,
  expectNoResult,
  explain,
  fill,
  influenceEdge,
  open,
  resetPage,
  rules,
  shown,
  tables,
  tablesOf,
  type Text,
  typed,
} from "./equity-method-transition-support.tsx";

afterEach(resetPage);

const cases: [string, EquityMethodTransitionContrast][] = [
  ["sample", fa42EquityMethodTransition],
  ...Object.entries(fa42Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: EquityMethodTransitionContrast, language: Language) {
  const source = {
    ...expected,
    disposalProceeds: equityMethodTransitionFieldText(inputs.disposalProceeds),
  };
  const figures = equityMethodTransitionClaimFigures(source, (value) =>
    decimalText(value, language),
  );
  return equityMethodTransitionClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER =
  /合并财务报表|合并报表|重新计量|金融资产|分录|借记|贷记|所得税|增资|应当|建议|保证|consolidat|remeasur|financial asset|journal|debit|credit|income tax|should|recommend|guarantee/iu;

describe("FAMA-86 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables and sentences, no rule", async (_name, contrast) => {
    await typed(contrast);
    expect(tables()).toEqual(tablesOf(amountsOf(contrast)));
    expect(rules()).toEqual([]);
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual([...own]);
    for (const [, another] of cases)
      for (const sentence of claimsOf(another, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claims().join("")).not.toMatch(NEVER);
    // Only investment income keeps its sign; the difference and the gain are words.
    const [initial = "", disposal = ""] = claims();
    expect(initial).not.toMatch(/[-\u2212]/u);
    expect(disposal.replace(/本年投资收益合计 \u2212/u, "")).not.toMatch(/[-\u2212]/u);
  });

  it.each([
    ["zh", undefined],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s", async (language, t) => {
    await open("?sample=FA-42", [], t as Text | undefined);
    expect(claims()).toEqual([...claimsOf(fa42EquityMethodTransition, language)]);
  });

  it.each([
    ["w1", fa42Contrasts.w1, adjusted, "2,499,800,039.98"],
    ["w2", fa42Contrasts.w2, earnings, "999,999,999.99"],
    ["w3", fa42Contrasts.w3, earnings, "\u22121,000,000,000.00"],
  ] as const)("%s shows its widest figure", async (_w, w, inTable, widest) => {
    await open();
    fill(w.inputs);
    expect(tables()).toEqual(tablesOf(amountsOf(w)));
    expect(inTable()[5]?.[1]).toBe(widest);
  });
});

/** The task's fixed witnesses: each with its Chinese, then its English sentences. */
const branches: [string, EquityMethodTransitionContrast, string[], string[]][] = [
  [
    "sample: goodwill, gain",
    fa42EquityMethodTransition,
    [
      "剩余投资成本 4,000,000.00 高于按剩余比例享有的取得日可辨认净资产公允价值份额 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。",
      "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
    ],
    [
      "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
      "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
    ],
  ],
  [
    "a (FV0 10,000,000): none",
    fa42Contrasts.noDifference,
    [
      "剩余投资成本 4,000,000.00 等于按剩余比例享有的取得日可辨认净资产公允价值份额，不调整投资成本。",
      "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
    ],
    [
      "Remaining cost 4,000,000.00 equals its share of fair net assets: no adjustment.",
      "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
    ],
  ],
  [
    "b (FV0 11,000,000): bargain",
    fa42Contrasts.bargain,
    [
      "剩余投资成本 4,000,000.00 低于按剩余比例享有的取得日可辨认净资产公允价值份额 4,400,000.00，差额 400,000.00 调增投资成本并计入留存收益。",
      "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
    ],
    [
      "Remaining cost 4,000,000.00 is below its 4,400,000.00 share of fair net assets: 400,000.00 added to cost and retained earnings.",
      "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
    ],
  ],
  [
    "c (P 2,000,000): no disposal gain",
    fa42Contrasts.noDisposalGain,
    [
      "剩余投资成本 4,000,000.00 高于按剩余比例享有的取得日可辨认净资产公允价值份额 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。",
      "处置价款 2,000,000.00 等于处置部分的账面价值，没有处置损益；本年投资收益合计 200,000.00。",
    ],
    [
      "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
      "Proceeds 2,000,000.00 equal the carrying amount sold: no gain or loss; investment income 200,000.00.",
    ],
  ],
  [
    "d (P 1,800,000): loss",
    fa42Contrasts.disposalLoss,
    [
      "剩余投资成本 4,000,000.00 高于按剩余比例享有的取得日可辨认净资产公允价值份额 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。",
      "处置价款 1,800,000.00 低于处置部分的账面价值 2,000,000.00，处置损失 200,000.00；本年投资收益合计 0.00。",
    ],
    [
      "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
      "Proceeds 1,800,000.00 are below the 2,000,000.00 carrying amount sold: a 200,000.00 loss; investment income 0.00.",
    ],
  ],
  [
    "k (DC 3,000,000.01): bargain, loss, negative income with U+2212",
    fa42Contrasts.halfCentUp,
    [
      "剩余投资成本 3,000,000.00 低于按剩余比例享有的取得日可辨认净资产公允价值份额 3,600,000.00，差额 600,000.00 调增投资成本并计入留存收益。",
      "处置价款 2,600,000.00 低于处置部分的账面价值 3,000,000.01，处置损失 400,000.01；本年投资收益合计 \u2212200,000.01。",
    ],
    [
      "Remaining cost 3,000,000.00 is below its 3,600,000.00 share of fair net assets: 600,000.00 added to cost and retained earnings.",
      "Proceeds 2,600,000.00 are below the 3,000,000.01 carrying amount sold: a 400,000.01 loss; investment income \u2212200,000.01.",
    ],
  ],
];

describe("FAMA-86 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});

describe("FAMA-86 whole-set rules (r1–r4)", () => {
  it.each([
    ["r1: pd 40.01 leaves 19.99%", fa42RuleBreaks[0], "emt.rule.remaining_below_influence"],
    ["r2: p0 70.01 leaves 50.01%", fa42RuleBreaks[1], "emt.rule.remaining_still_control"],
    ["r3: pd 60 sells everything", fa42RuleBreaks[2], "emt.rule.remaining_below_influence"],
    ["r4: NPp −10,401,000 makes AC negative", fa42RuleBreaks[3], "emt.rule.excess_loss"],
    [
      "both broken: only the first, still control",
      fa42RuleBreaks[4],
      "emt.rule.remaining_still_control",
    ],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r, key) => {
    await open();
    fill(r?.inputs ?? fa42EquityMethodTransition.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["emt.outOfScope"]);
  });

  it("r1′: after pd 40.01, pd 40 (exactly 20.00% retained) calculates again", async () => {
    await open("?sample=FA-42");
    belowInfluence();
    expect(rules()).toEqual([
      "剩余持股比例低于 20%（含全部处置）时按金融工具核算，不在本页范围，先修改输入",
    ]);
    influenceEdge();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa42Contrasts.influenceEdge)));
  });

  it("r1 with r cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa42({ disposedPercent: "40.01", reserveRate: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“盈余公积提取比例（%）”，填完全部输入即显示结果。");
  });

  it("speaks the three rules in English", async () => {
    await open("", [], en);
    fill(withFa42({ originalPercent: "70.01" }));
    expect(rules()).toEqual([
      "Above 50% retained the investor still has control and keeps the cost method, which is outside this page; change the inputs",
    ]);
    fill(withFa42({ disposedPercent: "40.01" }));
    expect(rules()).toEqual([
      "Below 20% retained (including a full disposal) the interest is a financial instrument, which is outside this page; change the inputs",
    ]);
    fill(withFa42({ priorProfit: "-10401000" }));
    expect(rules()).toEqual([
      "The adjusted carrying amount would be negative; excess losses are outside this page; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
