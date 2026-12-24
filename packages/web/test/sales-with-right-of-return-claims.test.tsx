// FAMA-94 (D1352, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the six
// claim values (sample, a, b, c, f — each reestimate and each settlement) word for word in
// Chinese and English, no amount with a sign; r3 and u against the rounding footnote; the "不说"
// list (`NEVER`, on the claim sentences only); and the whole-set rule (x1, x1″, x1‴), which shows
// only the rule text and puts ✦ out of scope, while x1′ calculates.
import {
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
} from "@erp/core/contracts/sales-with-right-of-return";
import {
  fa46Contrasts,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn as sample,
  type SalesWithRightOfReturnContrast,
  withFa46,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { salesWithRightOfReturnEn as en } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels-en.ts";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  open,
  resetPage,
  rules,
  shown,
  type Text,
  tables,
  tablesOf,
} from "./sales-with-right-of-return-support.tsx";

afterEach(resetPage);

const cases: [string, SalesWithRightOfReturnContrast][] = [
  ["sample", sample],
  ...Object.entries(fa46Contrasts),
];

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: SalesWithRightOfReturnContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: SalesWithRightOfReturnContrast, language: Language) {
  const figures = salesWithRightOfReturnClaimFigures(expected, inputs, (value) =>
    decimalText(value, language),
  );
  return salesWithRightOfReturnClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|积分|预计负债|增值税|坏账|journal|guarantee|should|recommend|variable consideration|expected value|loyalty|provision|vat|bad debt/iu;

describe("FAMA-94 figures and claims per contrast (rule 31)", () => {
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
    await open("?sample=FA-46", [], t);
    expect(claims()).toEqual([...claimsOf(sample, language)]);
    expect(tables()).toEqual(tablesOf(sample, t));
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it("r3: balances 0.02 settle to −0.01 while the total says 0.00 — the footnote's witness", async () => {
    await typed(fa46Contrasts.r3 ?? sample);
    expect(tables()[0]?.[1].at(-1)).toEqual([zh["swr.row.left"], "−0.01", "−0.01"]);
    expect(tables()[1]?.[1].at(-1)).toEqual([zh["swr.row.total"], "0.00", "0.00"]);
    expect(shown()).toContain(zh["swr.rounding"]);
  });

  it("u: revenue at sale 0.01 with nothing expected back", async () => {
    await typed(fa46Contrasts.u ?? sample);
    expect(tables()[1]?.[1].at(-1)).toEqual([zh["swr.row.total"], "0.01", "0.01"]);
  });
});

/** Each reestimate and each settlement: its Chinese, then its English sentences. */
const branches: [string, SalesWithRightOfReturnContrast | undefined, string[], string[]][] = [
  [
    "sample: lower, fewer",
    sample,
    [
      "资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。",
      "实际退货 600 件，少于按 15.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 75,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 60,000.00 结转为成本。",
    ],
    [
      "The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125,000.00 and 100,000.00, added to revenue and cost.",
      "Fewer than expected at 15.00% came back: after refunds of 300,000.00, the remaining liability 75,000.00 becomes revenue; after goods back at cost 240,000.00, the remaining asset 60,000.00 becomes cost.",
    ],
  ],
  [
    "a (k 750): lower, asExpected",
    fa46Contrasts.a,
    [
      "资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。",
      "实际退货 750 件，与按 15.00% 预计的数量相同：应付退货款 375,000.00 正好用于退还价款，应收退货成本 300,000.00 正好转为收回的商品，收入与成本不再调整。",
    ],
    [
      "The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125,000.00 and 100,000.00, added to revenue and cost.",
      "As many as expected at 15.00% came back: the liability 375,000.00 covers the refunds and the asset 300,000.00 becomes the goods taken back; no further change.",
    ],
  ],
  [
    "b (k 900): lower, more",
    fa46Contrasts.b,
    [
      "资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。",
      "实际退货 900 件，多于按 15.00% 预计的数量：退还价款 450,000.00 超过应付退货款 375,000.00，差额 75,000.00 冲减收入；收回商品成本 360,000.00 超过应收退货成本 300,000.00，差额 60,000.00 冲减成本。",
    ],
    [
      "The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125,000.00 and 100,000.00, added to revenue and cost.",
      "More than expected at 15.00% came back: refunds of 450,000.00 exceed the liability 375,000.00 by 75,000.00, taken off revenue; goods back at cost 360,000.00 exceed the asset 300,000.00 by 60,000.00, taken off cost.",
    ],
  ],
  [
    "c (r1 20): unchanged, fewer",
    fa46Contrasts.c,
    [
      "资产负债表日退货率仍为 20.00%：应付退货款 500,000.00 与应收退货成本 400,000.00 不作调整。",
      "实际退货 600 件，少于按 20.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 200,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 160,000.00 结转为成本。",
    ],
    [
      "The rate stays at 20.00%: the refund liability 500,000.00 and return asset 400,000.00 are unchanged.",
      "Fewer than expected at 20.00% came back: after refunds of 300,000.00, the remaining liability 200,000.00 becomes revenue; after goods back at cost 240,000.00, the remaining asset 160,000.00 becomes cost.",
    ],
  ],
  [
    "f (r1 25): higher, fewer",
    fa46Contrasts.f,
    [
      "资产负债表日退货率由 20.00% 上调为 25.00%：应付退货款增加 125,000.00，冲减收入；应收退货成本增加 100,000.00，冲减成本。",
      "实际退货 600 件，少于按 25.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 325,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 260,000.00 结转为成本。",
    ],
    [
      "The rate is revised up from 20.00% to 25.00%: the refund liability and return asset grow by 125,000.00 and 100,000.00, taken off revenue and cost.",
      "Fewer than expected at 25.00% came back: after refunds of 300,000.00, the remaining liability 325,000.00 becomes revenue; after goods back at cost 240,000.00, the remaining asset 260,000.00 becomes cost.",
    ],
  ],
];

describe("FAMA-94 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentences) => {
    await typed(contrast ?? sample);
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentences) => {
    await typed(contrast ?? sample, en);
    expect(claims()).toEqual(sentences);
  });
});

describe("FAMA-94 whole-set rule (x1, x1″, x1‴)", () => {
  it.each([
    ["x1: k 5,001 > n", fa46RuleBreaks[0]],
    ["x1″: n 1, k 2", fa46RuleBreaks[1]],
    ["x1‴: k 99,999", fa46RuleBreaks[2]],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r) => {
    await open();
    fill(r?.inputs ?? sample.inputs);
    expect(rules()).toEqual(["实际退货数量超过销售数量，先修改输入"]);
    expectNoResult(zh["swr.outOfScope"]);
  });

  it("x1′: k 5,000 = n calculates", async () => {
    const contrast = fa46Contrasts["x1′"] ?? sample;
    await typed(contrast);
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(contrast));
  });

  it("x1 with r1 cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa46({ unitsReturned: "5001", revisedReturnRate: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“资产负债表日退货率（%）”，填完全部输入即显示结果。");
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(fa46RuleBreaks[0]?.inputs ?? {});
    expect(rules()).toEqual(["Units returned exceed units sold; change the inputs"]);
    expect(explain(en).title).toBe(en["swr.outOfScope"]);
  });
});
