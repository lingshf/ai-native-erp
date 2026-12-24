// FAMA-96 (D1361, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the six
// claim values (sample, a, b, c, e — each expedient and each impairment) word for word in Chinese
// and English, no amount with a sign; r1 and r2 against the rounding footnote; the "不说" list
// (`NEVER`, on the claim sentences only); and the whole-set rule (x1, x1″, x1‴), which shows only
// the rule text and puts ✦ out of scope, while x1′ calculates.
import {
  contractCostsClaimFigures,
  contractCostsClaimText,
} from "@erp/core/contracts/contract-costs";
import {
  type ContractCostsContrast,
  fa47ContractCosts as sample,
  fa47Contrasts,
  fa47RuleBreaks,
  withFa47,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { contractCostsEn as en } from "../src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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
} from "./contract-costs-support.tsx";

afterEach(resetPage);

const cases: [string, ContractCostsContrast][] = [
  ["sample", sample],
  ...Object.entries(fa47Contrasts),
];

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: ContractCostsContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: ContractCostsContrast, language: Language) {
  const figures = contractCostsClaimFigures(expected, inputs, (value) =>
    decimalText(value, language),
  );
  return contractCostsClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER = new RegExp(
  "分录|一定|保证|应当|建议|可变对价|退货|积分|预计负债|增值税|坏账|存货|journal|guarantee|" +
    "should|recommend|variable consideration|refund|loyalty|provision|vat|bad debt|inventory",
  "iu",
);

describe("FAMA-96 figures and claims per contrast (rule 31)", () => {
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
    await open("?sample=FA-47", [], t);
    expect(claims()).toEqual([...claimsOf(sample, language)]);
    expect(tables()).toEqual(tablesOf(sample, t));
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it("r1: carrying amounts 0.01 and 0.01 total 0.01 — the footnote's witness", async () => {
    await typed(fa47Contrasts.r1 ?? sample);
    expect(tables()[0]?.[1].at(-1)).toEqual([zh["ccs.row.carrying"], "0.01", "0.01"]);
    expect(tables()[1]?.[1][0]).toEqual([zh["ccs.row.carryingTotal"], "0.01"]);
    expect(shown()).toContain(zh["ccs.rounding"]);
  });

  it("r2: a total of 0.03 less an impairment of 0.01 leaves 0.02", async () => {
    await typed(fa47Contrasts.r2 ?? sample);
    const test = tables()[1]?.[1];
    expect(test?.[0]).toEqual([zh["ccs.row.carryingTotal"], "0.03"]);
    expect(test?.[4]).toEqual([zh["ccs.row.impairmentLoss"], "0.01"]);
    expect(test?.[5]).toEqual([zh["ccs.row.carryingAfter"], "0.02"]);
  });
});

const capitalisedZh =
  "摊销期 60 个月，超过一年：增量取得成本 120,000.00 确认为合同取得成本，每月摊销 2,000.00。";
const capitalisedEn =
  "60 months is over a year: the incremental cost 120,000.00 is an asset, " +
  "amortised 2,000.00 a month.";

/** Each expedient and each impairment: its Chinese, then its English sentences. */
const branches: [string, ContractCostsContrast | undefined, string[], string[]][] = [
  [
    "sample: capitalised, partial",
    sample,
    [
      capitalisedZh,
      "减值前账面价值 384,000.00 高于剩余对价 1,000,000.00 减估计将要发生的成本 700,000.00 " +
        "后的差额 300,000.00：计提减值 84,000.00，减值后账面价值为 300,000.00。",
    ],
    [
      capitalisedEn,
      "The carrying amount 384,000.00 exceeds 1,000,000.00 less 700,000.00, which is " +
        "300,000.00: an impairment of 84,000.00 leaves 300,000.00.",
    ],
  ],
  [
    "a (E 500,000): capitalised, none",
    fa47Contrasts.a,
    [
      capitalisedZh,
      "减值前账面价值 384,000.00 不高于剩余对价 1,000,000.00 减估计将要发生的成本 " +
        "500,000.00 后的差额 500,000.00：不计提减值。",
    ],
    [
      capitalisedEn,
      "The carrying amount 384,000.00 does not exceed 1,000,000.00 less 500,000.00, which is " +
        "500,000.00: no impairment.",
    ],
  ],
  [
    "b (E 1,000,000): capitalised, full",
    fa47Contrasts.b,
    [
      capitalisedZh,
      "剩余对价 1,000,000.00 不超过估计将要发生的成本 1,000,000.00：" +
        "减值前账面价值 384,000.00 全部计提减值。",
    ],
    [
      capitalisedEn,
      "Consideration left 1,000,000.00 does not exceed costs to come 1,000,000.00: " +
        "all of 384,000.00 is impaired.",
    ],
  ],
  [
    "c (T 12, m 6): applied, none",
    fa47Contrasts.c,
    [
      "摊销期 12 个月，不超过一年：增量取得成本 120,000.00 采用简化处理，在发生时计入当期损益，" +
        "不确认为资产。",
      "减值前账面价值 180,000.00 不高于剩余对价 1,000,000.00 减估计将要发生的成本 " +
        "700,000.00 后的差额 300,000.00：不计提减值。",
    ],
    [
      "12 months is a year or less: the incremental cost 120,000.00 is expensed as incurred.",
      "The carrying amount 180,000.00 does not exceed 1,000,000.00 less 700,000.00, which is " +
        "300,000.00: no impairment.",
    ],
  ],
  [
    "e (m 60): capitalised, nothingToTest",
    fa47Contrasts.e,
    [capitalisedZh, "减值前账面价值为 0.00，不需要减值测试。"],
    [capitalisedEn, "The carrying amount is 0.00; there is nothing to test for impairment."],
  ],
];

describe("FAMA-96 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentences) => {
    await typed(contrast ?? sample);
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentences) => {
    await typed(contrast ?? sample, en);
    expect(claims()).toEqual(sentences);
  });
});

describe("FAMA-96 whole-set rule (x1, x1″, x1‴)", () => {
  it.each([
    ["x1: m 61 > T 60", fa47RuleBreaks[0]],
    ["x1″: T 1, m 2", fa47RuleBreaks[1]],
    ["x1‴: T 12, m 120", fa47RuleBreaks[2]],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r) => {
    await open();
    fill(r?.inputs ?? sample.inputs);
    expect(rules()).toEqual(["已摊销月数超过摊销期，先修改输入"]);
    expectNoResult(zh["ccs.outOfScope"]);
  });

  it("x1′: m 60 = T calculates", async () => {
    const contrast = fa47Contrasts["x1′"] ?? sample;
    await typed(contrast);
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(contrast));
  });

  it("x1 with R cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa47({ elapsedMonths: "61", remainingConsideration: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“剩余对价”，填完全部输入即显示结果。");
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(fa47RuleBreaks[0]?.inputs ?? {});
    expect(rules()).toEqual(["Months amortised exceed the amortisation period; change the inputs"]);
    expect(explain(en).title).toBe(en["ccs.outOfScope"]);
  });
});
