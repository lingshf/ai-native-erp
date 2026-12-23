// FAMA-90 (D1340, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the six
// claim combinations (sample, a, d, e, f, g) word for word in Chinese and English, no amount with
// a sign; z′ binding while its constrained amount shows 0.00, r's rows against E; the "不说" list
// (`NEVER`); and the two whole-set rules (x1, x2, x2′, x1+x2), which show only the rule text and
// put ✦ out of scope, while x1′, x2″ and l calculate.
import {
  variableConsiderationClaimFigures,
  variableConsiderationClaimText,
  variableConsiderationFieldText,
} from "@erp/core/contracts/variable-consideration";
import {
  fa44Contrasts,
  fa44RuleBreaks,
  fa44VariableConsideration as sample,
  type VariableConsiderationContrast,
  withFa44,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { variableConsiderationEn as en } from "../src/variable-consideration/variable-consideration-labels-en.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  open,
  resetPage,
  rules,
  shown,
  tables,
  tablesOf,
  type Text,
} from "./variable-consideration-support.tsx";

afterEach(resetPage);

const cases: [string, VariableConsiderationContrast][] = [
  ["sample", sample],
  ...Object.entries(fa44Contrasts),
];

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: VariableConsiderationContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: VariableConsiderationContrast, language: Language) {
  const source = {
    ...expected,
    constraintAmount: variableConsiderationFieldText(inputs.constraintAmount),
  };
  const figures = variableConsiderationClaimFigures(source, (value) =>
    decimalText(value, language),
  );
  return variableConsiderationClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER =
  /分录|一定|保证|应当|建议|单独售价|履约进度|收入确认时点|journal|guarantee|should|recommend|stand-alone selling price|progress/iu;

describe("FAMA-90 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables and sentences, no rule", async (_name, contrast) => {
    await typed(contrast);
    expect(tables()).toEqual(tablesOf(contrast));
    expect(rules()).toEqual([]);
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual([...own]);
    for (const [, another] of cases)
      for (const sentence of claimsOf(another, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claims().join("")).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(/[-\u2212]\d/u);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and tables in %s", async (language, t) => {
    await open("?sample=FA-44", [], t);
    expect(claims()).toEqual([...claimsOf(sample, language)]);
    expect(tables()).toEqual(tablesOf(sample, t));
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it("z′: the constrained 0.003 shows as 0.00, yet the limit binds", async () => {
    await typed(fa44Contrasts["z′"] ?? sample);
    expect(tables()[1]?.[1][4]).toEqual([zh["vc.row.constrained"], "0.00"]);
    expect(claims()[0]).toBe(
      "估计额 130,000.00 高于限制上限 130,000.00：只把 130,000.00 计入交易价格，0.00 暂不计入，交易价格为 1,130,000.00。",
    );
  });

  it("r: two rows of 0.01 each, while E shows 0.01 — the rounding footnote's witness", async () => {
    await typed(fa44Contrasts.r ?? sample);
    expect(tables()[0]?.[1].map((row) => row.at(-1))).toEqual(["0.01", "0.01", "0.00", "0.01"]);
    expect(shown()).toContain(zh["vc.rounding"]);
  });
});

/** The six claim combinations: each with its Chinese, then its English sentences. */
const branches: [string, VariableConsiderationContrast | undefined, string[], string[]][] = [
  [
    "sample: binding, most likely higher",
    sample,
    [
      "估计额 130,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，30,000.00 暂不计入，交易价格为 1,100,000.00。",
      "最可能发生金额高于期望值，两种方法的估计相差 70,000.00。",
    ],
    [
      "The estimate 130,000.00 exceeds the constraint limit 100,000.00: only 100,000.00 enters the transaction price, 30,000.00 stays out, and the price is 1,100,000.00.",
      "The most likely amount exceeds the expected value by 70,000.00.",
    ],
  ],
  [
    "a (C 150,000): not binding, most likely higher",
    fa44Contrasts.a,
    [
      "估计额 130,000.00 不高于限制上限 150,000.00：全部计入交易价格，交易价格为 1,130,000.00。",
      "最可能发生金额高于期望值，两种方法的估计相差 70,000.00。",
    ],
    [
      "The estimate 130,000.00 is within the constraint limit 150,000.00: all of it enters the transaction price, which is 1,130,000.00.",
      "The most likely amount exceeds the expected value by 70,000.00.",
    ],
  ],
  [
    "d (50/30/20): not binding, expected higher",
    fa44Contrasts.d,
    [
      "估计额 70,000.00 不高于限制上限 100,000.00：全部计入交易价格，交易价格为 1,070,000.00。",
      "期望值高于最可能发生金额，两种方法的估计相差 70,000.00。",
    ],
    [
      "The estimate 70,000.00 is within the constraint limit 100,000.00: all of it enters the transaction price, which is 1,070,000.00.",
      "The expected value exceeds the most likely amount by 70,000.00.",
    ],
  ],
  [
    "e (50/30/20, C 50,000): binding, expected higher",
    fa44Contrasts.e,
    [
      "估计额 70,000.00 高于限制上限 50,000.00：只把 50,000.00 计入交易价格，20,000.00 暂不计入，交易价格为 1,050,000.00。",
      "期望值高于最可能发生金额，两种方法的估计相差 70,000.00。",
    ],
    [
      "The estimate 70,000.00 exceeds the constraint limit 50,000.00: only 50,000.00 enters the transaction price, 20,000.00 stays out, and the price is 1,050,000.00.",
      "The expected value exceeds the most likely amount by 70,000.00.",
    ],
  ],
  [
    "f (0/0/100): binding, equal",
    fa44Contrasts.f,
    [
      "估计额 200,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，100,000.00 暂不计入，交易价格为 1,100,000.00。",
      "期望值与最可能发生金额相等，两种方法的估计相同。",
    ],
    [
      "The estimate 200,000.00 exceeds the constraint limit 100,000.00: only 100,000.00 enters the transaction price, 100,000.00 stays out, and the price is 1,100,000.00.",
      "The expected value equals the most likely amount, so both methods give the same estimate.",
    ],
  ],
  [
    "g (0/0/100, C 200,000): not binding, equal",
    fa44Contrasts.g,
    [
      "估计额 200,000.00 不高于限制上限 200,000.00：全部计入交易价格，交易价格为 1,200,000.00。",
      "期望值与最可能发生金额相等，两种方法的估计相同。",
    ],
    [
      "The estimate 200,000.00 is within the constraint limit 200,000.00: all of it enters the transaction price, which is 1,200,000.00.",
      "The expected value equals the most likely amount, so both methods give the same estimate.",
    ],
  ],
];

describe("FAMA-90 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentences) => {
    await typed(contrast ?? sample);
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentences) => {
    await typed(contrast ?? sample, en);
    expect(claims()).toEqual(sentences);
  });
});

const ruleText = {
  sum: "vc.rule.probability_sum",
  tie: "vc.rule.most_likely_tie",
} as const;

describe("FAMA-90 whole-set rules (x1, x2, x2′, x1+x2)", () => {
  it.each([
    ["x1: p₃ 49.99, the sum is 99.99%", fa44RuleBreaks[0], ruleText.sum],
    ["x2: a 40% tie of different amounts, most likely", fa44RuleBreaks[1], ruleText.tie],
    ["x2′: the same tie under the expected value", fa44RuleBreaks[2], ruleText.tie],
    ["x1+x2: 110% and a tie, only the first", fa44RuleBreaks[3], ruleText.sum],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r, key) => {
    await open();
    fill(r?.inputs ?? sample.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["vc.outOfScope"]);
  });

  it.each([
    ["x1′: 19.99 + 30 + 50.01 is 100%", fa44Contrasts["x1′"]],
    ["x2″: one outcome at 100%", fa44Contrasts["x2″"]],
    ["l: a 40% tie sharing one amount", fa44Contrasts.l],
  ] as const)("%s calculates", async (_c, contrast) => {
    await typed(contrast ?? sample);
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(contrast ?? sample));
  });

  it("x1 with C cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa44({ probability3: "49.99", constraintAmount: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“限制上限（极可能不会发生重大转回的金额）”，填完全部输入即显示结果。");
  });

  it("speaks the two rules in English", async () => {
    await open("", [], en);
    fill(fa44RuleBreaks[0]?.inputs ?? {});
    expect(rules()).toEqual(["The three probabilities do not add up to 100%; change the inputs"]);
    fill(fa44RuleBreaks[1]?.inputs ?? {});
    expect(rules()).toEqual([
      "More than one outcome with different amounts has the largest probability, so the most likely amount is not unique; change the inputs",
    ]);
    expect(explain(en).title).toBe(en["vc.outOfScope"]);
  });
});
