// FAMA-98 (D1364, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the six
// reachable claim combinations (sample, a, b, b′, c, c′) word for word in Chinese and English, no
// amount with a sign; r1, r2 and r3 against the rounding footnote; the "不说" list (`NEVER`, on
// the claim sentences only). There is no whole-set rule: no rule text and no out-of-scope note.
import {
  type SignificantFinancingInput,
  significantFinancingClaimFigures,
  significantFinancingClaimSource,
  significantFinancingClaimText,
} from "@erp/core/contracts/significant-financing";
import {
  fa48Contrasts,
  fa48SignificantFinancing as sample,
  type SignificantFinancingContrast,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { significantFinancingEn as en } from "../src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  fill,
  open,
  resetPage,
  shown,
  type Text,
  tables,
  tablesOf,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const cases: [string, SignificantFinancingContrast][] = [
  ["sample", sample],
  ...Object.entries(fa48Contrasts),
];
const contrast = (name: string) => fa48Contrasts[name] ?? sample;

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: SignificantFinancingContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs, t);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: SignificantFinancingContrast, language: Language) {
  const figures = significantFinancingClaimFigures(
    significantFinancingClaimSource(expected),
    inputs as SignificantFinancingInput,
    (value) => decimalText(value, language),
  );
  return significantFinancingClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER = new RegExp(
  "分录|一定|保证|应当|建议|可变对价|退货|积分|合同取得成本|增值税|坏账|租赁|债权投资|journal|" +
    "guarantee|should|recommend|variable consideration|refund|loyalty|costs to obtain|vat|" +
    "bad debt|lease|bond",
  "iu",
);

describe("FAMA-98 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables and sentences, no rule", async (_name, shownCase) => {
    await typed(shownCase);
    expect(tables()).toEqual(tablesOf(shownCase));
    expect(shown()).not.toContain(zh["sfc.outOfScope"]);
    const own = claimsOf(shownCase, "zh");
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
    await open("?sample=FA-48", [], t);
    expect(claims()).toEqual([...claimsOf(sample, language)]);
    expect(tables()).toEqual(tablesOf(sample, t));
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it("r1: year 1's exact 95,663.265… shows 95,663.26, the shown balances' difference", async () => {
    await typed(contrast("r1"));
    expect(tables()[1]?.[1][0]).toEqual(["第 1 年", "797,193.88", "95,663.26", "892,857.14"]);
    expect(shown()).toContain(zh["sfc.rounding"]);
  });

  it("r2: 78.13 + 3.80 and 1.87 + 1.92 are each 0.01 off — the footnote's witness", async () => {
    await typed(contrast("r2"));
    expect(tables()[0]?.[1]).toEqual([
      ["合同对价", "81.92"],
      ["交易价格", "78.13"],
      ["融资成分", "3.80"],
    ]);
    expect(tables()[1]?.[1].map((row) => row[2])).toEqual(["1.87", "1.92", "3.80"]);
    expect(shown()).toContain(zh["sfc.rounding"]);
  });

  it("r3: the price shows 0.00 but is judged exactly: still below", async () => {
    await typed(contrast("r3"));
    expect(tables()[0]?.[1][1]).toEqual(["交易价格", "0.00"]);
    expect(claims()[1]).toContain("低于合同对价");
  });
});

const overZh =
  "间隔 2 年，超过一年：按年折现率 10.00% 计算重大融资成分，逐年按实际利率法确认利息。";
const zeroZh = "间隔 2 年，超过一年：按年折现率 0.00% 计算重大融资成分，逐年按实际利率法确认利息。";
const equalZh = (amount: string) => `交易价格 ${amount} 等于合同对价 ${amount}：不确认融资成分。`;
const overEn =
  "An interval of 2 years is over a year: the financing component is measured at 10.00% by " +
  "the effective interest method.";
const shortZh =
  "间隔 1 年，不超过一年：采用简化处理，不考虑重大融资成分，交易价格即合同对价，不列逐年明细。";
const shortEn =
  "An interval of 1 year is a year or less: the financing component is ignored and the price " +
  "is the consideration.";

/** Each reachable combination: its Chinese, then its English sentences. */
const branches: [string, string, string[], string[]][] = [
  [
    "sample: notApplied, below",
    "sample",
    [
      overZh,
      "交易价格 1,000,000.00 是合同对价 1,210,000.00 按 10.00% 折现 2 年的现值，低于合同对价：" +
        "差额 210,000.00 为未实现融资收益，在 2 年内按实际利率法确认为利息收入。",
    ],
    [
      overEn,
      "The price 1,000,000.00 is 1,210,000.00 discounted at 10.00% for 2 years, below the " +
        "consideration: the difference 210,000.00 is interest income over the 2 years.",
    ],
  ],
  [
    "a (advance, K 1,000,000): notApplied, above",
    "a",
    [
      overZh,
      "交易价格 1,210,000.00 是合同对价 1,000,000.00 按 10.00% 计息 2 年后的金额，高于合同对价：" +
        "差额 210,000.00 在 2 年内按实际利率法确认为利息费用，计入合同负债。",
    ],
    [
      overEn,
      "The price 1,210,000.00 is 1,000,000.00 grown at 10.00% for 2 years, above the " +
        "consideration: the difference 210,000.00 is interest expense over the 2 years, added " +
        "to the contract liability.",
    ],
  ],
  [
    "b (n 1): applied, equal",
    "b",
    [shortZh, equalZh("1,210,000.00")],
    [
      shortEn,
      "The price 1,210,000.00 equals the consideration 1,210,000.00: no financing component is " +
        "recognised.",
    ],
  ],
  [
    "b′ (advance, n 1): applied, equal",
    "b′",
    [shortZh, equalZh("1,000,000.00")],
    [
      shortEn,
      "The price 1,000,000.00 equals the consideration 1,000,000.00: no financing component is " +
        "recognised.",
    ],
  ],
  [
    "c (r 0): notApplied, equal",
    "c",
    [zeroZh, equalZh("1,210,000.00")],
    [
      "An interval of 2 years is over a year: the financing component is measured at 0.00% by " +
        "the effective interest method.",
      "The price 1,210,000.00 equals the consideration 1,210,000.00: no financing component is " +
        "recognised.",
    ],
  ],
];

describe("FAMA-98 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, name, sentences) => {
    await typed(contrast(name));
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, name, _zh, sentences) => {
    await typed(contrast(name), en);
    expect(claims()).toEqual(sentences);
  });

  it("c′ (advance, r 0): the same two sentences as c with K 1,000,000.00", async () => {
    await typed(contrast("c′"));
    expect(claims()).toEqual([zeroZh, equalZh("1,000,000.00")]);
  });
});
