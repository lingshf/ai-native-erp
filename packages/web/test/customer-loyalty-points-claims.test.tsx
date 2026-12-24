// FAMA-92 (D1347, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the claim
// values (sample, a, e, f — each allocation and each redemption) word for word in Chinese and
// English, no amount with a sign; r1 and r2 against the rounding footnote; the "不说" list
// (`NEVER`, on the claim sentences only); and the three whole-set rules (x1, x2, x3, x3″, q′, x1+x2,
// x2+x3), which show only the rule text and put ✦ out of scope, while q, x1′ and x3′ calculate.
import {
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
} from "@erp/core/contracts/customer-loyalty-points";
import {
  type CustomerLoyaltyPointsContrast,
  fa45Contrasts,
  fa45CustomerLoyaltyPoints as sample,
  fa45RuleBreaks,
  withFa45,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { customerLoyaltyPointsEn as en } from "../src/customer-loyalty-points/customer-loyalty-points-labels-en.ts";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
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
  tables,
  tablesOf,
  type Text,
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

const cases: [string, CustomerLoyaltyPointsContrast][] = [
  ["sample", sample],
  ...Object.entries(fa45Contrasts),
];

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: CustomerLoyaltyPointsContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: CustomerLoyaltyPointsContrast, language: Language) {
  const figures = customerLoyaltyPointsClaimFigures(expected, inputs, (value) =>
    decimalText(value, language),
  );
  return customerLoyaltyPointsClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|退货|journal|guarantee|should|recommend|variable consideration|expected value|refund/iu;

describe("FAMA-92 figures and claims per contrast (rule 31)", () => {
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
    await open("?sample=FA-45", [], t);
    expect(claims()).toEqual([...claimsOf(sample, language)]);
    expect(tables()).toEqual(tablesOf(sample, t));
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it("r1: the two rows show 0.01 each while P is 0.01, and L 0.00 — the footnote's witness", async () => {
    await typed(fa45Contrasts.r1 ?? sample);
    expect(tables()[0]?.[1].map((row) => row.at(-1))).toEqual(["0.01", "0.01", "0.01"]);
    expect(tables()[1]?.[1].at(-1)).toEqual([zh["clp.row.contractLiability"], "0.00"]);
    expect(shown()).toContain(zh["clp.rounding"]);
  });

  it("r2: the ratios show 12.35 and 87.66, while the total says 100.00", async () => {
    await typed(fa45Contrasts.r2 ?? sample);
    expect(tables()[0]?.[1].map((row) => row[2])).toEqual(["12.35", "87.66", "100.00"]);
  });
});

/** Each allocation and each redemption: its Chinese, then its English sentences. */
const branches: [string, CustomerLoyaltyPointsContrast | undefined, string[], string[]][] = [
  [
    "sample: discounted, partial",
    sample,
    [
      "合同价款 100,000.00 低于商品与积分的单独售价之和 109,500.00，折扣按单独售价比例分摊：商品分得 91,324.20，积分分得 8,675.80。",
      "按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,109.59，本期 4,109.59，合同负债余额 4,566.21。",
    ],
    [
      "The contract price 100,000.00 is below the total stand-alone price 109,500.00, so the discount is shared in proportion: goods get 91,324.20, points get 8,675.80.",
      "Revenue follows 4,500 redeemed of 9,500 expected points: 4,109.59 to date, 4,109.59 this period, and a contract liability of 4,566.21.",
    ],
  ],
  [
    "a (R 0): discounted, none",
    fa45Contrasts.a,
    [
      "合同价款 100,000.00 低于商品与积分的单独售价之和 109,500.00，折扣按单独售价比例分摊：商品分得 91,324.20，积分分得 8,675.80。",
      "截至期末尚无积分兑换：本期不确认积分收入，分摊至积分的 8,675.80 全部留在合同负债中。",
    ],
    [
      "The contract price 100,000.00 is below the total stand-alone price 109,500.00, so the discount is shared in proportion: goods get 91,324.20, points get 8,675.80.",
      "No points have been redeemed: no points revenue this period, and all 8,675.80 allocated to the points stays a contract liability.",
    ],
  ],
  [
    "e (P 109,500, R 9,500): atStandalone, complete",
    fa45Contrasts.e,
    [
      "合同价款 109,500.00 等于商品与积分的单独售价之和 109,500.00：商品分得 100,000.00，积分分得 9,500.00，各为其单独售价。",
      "预计兑换的积分已全部兑换：分摊至积分的 9,500.00 全部确认为收入，本期 9,500.00，合同负债余额 0.00。",
    ],
    [
      "The contract price 109,500.00 equals the total stand-alone price 109,500.00: goods get 100,000.00 and points get 9,500.00, each its own stand-alone price.",
      "All expected points have been redeemed: the 9,500.00 allocated to the points is all revenue, 9,500.00 this period, and the contract liability is 0.00.",
    ],
  ],
  [
    "f (P 120,000): premium, partial",
    fa45Contrasts.f,
    [
      "合同价款 120,000.00 高于商品与积分的单独售价之和 109,500.00，溢价按单独售价比例分摊：商品分得 109,589.04，积分分得 10,410.96。",
      "按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,931.51，本期 4,931.51，合同负债余额 5,479.45。",
    ],
    [
      "The contract price 120,000.00 exceeds the total stand-alone price 109,500.00, so the premium is shared in proportion: goods get 109,589.04, points get 10,410.96.",
      "Revenue follows 4,500 redeemed of 9,500 expected points: 4,931.51 to date, 4,931.51 this period, and a contract liability of 5,479.45.",
    ],
  ],
];

describe("FAMA-92 Claim 渲染清单 (D1253 ②)", () => {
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
  granted: "clp.rule.expected_exceeds_granted",
  expected: "clp.rule.redeemed_exceeds_expected",
  prior: "clp.rule.prior_exceeds_cumulative",
} as const;

describe("FAMA-92 whole-set rules (x1, x2, x3, x3″, q′, x1+x2, x2+x3)", () => {
  it.each([
    ["x1: E 10,001 > N", fa45RuleBreaks[0], ruleText.granted],
    ["x2: R 9,501 > E", fa45RuleBreaks[1], ruleText.expected],
    ["x3: Q 4,109.59, the shown C, exceeds the exact C", fa45RuleBreaks[2], ruleText.prior],
    ["x3″: R 0, Q 0.01", fa45RuleBreaks[3], ruleText.prior],
    ["q′: P 109,500, Q 4,500.01", fa45RuleBreaks[4], ruleText.prior],
    ["x1+x2: only the first", fa45RuleBreaks[5], ruleText.granted],
    ["x2+x3: only the first", fa45RuleBreaks[6], ruleText.expected],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r, key) => {
    await open();
    fill(r?.inputs ?? sample.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["clp.outOfScope"]);
  });

  it.each([
    ["q: Q equals the exact C 4,500.00", fa45Contrasts.q],
    ["x1′: E 10,000 = N", fa45Contrasts["x1′"]],
    ["x3′: Q 4,109.58 just below the exact C", fa45Contrasts["x3′"]],
  ] as const)("%s calculates", async (_c, contrast) => {
    await typed(contrast ?? sample);
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(contrast ?? sample));
  });

  it("x1 with Q cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa45({ expectedTotalRedemption: "10001", priorPointsRevenue: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“以前期间已确认的积分收入”，填完全部输入即显示结果。");
  });

  it("speaks the three rules in English", async () => {
    await open("", [], en);
    fill(fa45RuleBreaks[0]?.inputs ?? {});
    expect(rules()).toEqual([
      "Expected total redemptions exceed the points granted; change the inputs",
    ]);
    fill(fa45RuleBreaks[1]?.inputs ?? {});
    expect(rules()).toEqual([
      "Points redeemed exceed the expected total redemptions; change the inputs",
    ]);
    fill(fa45RuleBreaks[2]?.inputs ?? {});
    expect(rules()).toEqual([
      "Points revenue recognised before exceeds the cumulative points revenue, and this page does not reverse revenue; change the inputs",
    ]);
    expect(explain(en).title).toBe(en["clp.outOfScope"]);
  });
});
