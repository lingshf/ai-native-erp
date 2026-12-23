// FAMA-88 (D1336, S63 rules 27, 31): every contrast typed into the page shows its own tables and
// exactly the two claim sentences of its own `result.claims`, none of another value's; the task's
// "Claim 渲染清单" word for word for the sample, a, c and i in Chinese and English, no amount with
// a sign; the "不说" list (`NEVER`); and the three whole-set rules (r1, r1s, r2, r3, r3′, r13),
// which show only the rule text and put ✦ out of scope, while r1′, r3″ and r3s calculate.
import {
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
} from "@erp/core/contracts/sale-leaseback";
import {
  fa43Contrasts,
  fa43RuleBreaks,
  fa43SaleLeaseback,
  type SaleLeasebackContrast,
  withFa43,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { saleLeasebackEn as en } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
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
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const cases: [string, SaleLeasebackContrast][] = [
  ["sample", fa43SaleLeaseback],
  ...Object.entries(fa43Contrasts),
];

/** The page with `contrast` typed in, in the language of `t`. */
async function typed({ inputs }: SaleLeasebackContrast, t: Text = zh) {
  await open("", [], t);
  fill(inputs, t);
}

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: SaleLeasebackContrast, language: Language) {
  const source = {
    ...(expected.transfer === "sale" ? expected : {}),
    carryingAmount: saleLeasebackFieldText("carryingAmount", inputs.carryingAmount),
    price: saleLeasebackFieldText("price", inputs.price),
  };
  const figures = saleLeasebackClaimFigures(source, (value) => decimalText(value, language));
  return saleLeasebackClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说", the `NEVER` list). */
const NEVER =
  /减值|折旧|利息|摊销|实际利率|所得税|应当|建议|保证|impairment|depreciat|interest|amortis|amortiz|effective rate|income tax|should|recommend|guarantee/iu;

describe("FAMA-88 figures and claims per contrast (rule 31)", () => {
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
    await open("?sample=FA-43", [], t);
    expect(claims()).toEqual([...claimsOf(fa43SaleLeaseback, language)]);
    expect(tables()).toEqual(tablesOf(fa43SaleLeaseback, t));
  });

  it("w shows its widest figure, the journal total 1,999,900,009.98", async () => {
    await typed(fa43Contrasts.widest);
    expect(tables()).toEqual(tablesOf(fa43Contrasts.widest));
    expect(tables().at(-1)?.[1].at(-1)).toEqual(["合计", "1,999,900,009.98", "1,999,900,009.98"]);
  });
});

/** The task's fixed witnesses: each with its Chinese, then its English sentences. */
const branches: [string, SaleLeasebackContrast, string[], string[]][] = [
  [
    "sample: above fair, most deferred",
    fa43SaleLeaseback,
    [
      "转让价格 5,400,000.00 高于资产公允价值，高出的 400,000.00 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 3,306,432.77。",
      "租回部分 3,306,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 677,426.89，其余 1,322,573.11 属于保留部分，不确认。",
    ],
    [
      "Price 5,400,000.00 exceeds fair value: the 400,000.00 excess is extra financing, a financial liability; market-terms lease value 3,306,432.77.",
      "Leaseback 3,306,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 677,426.89 is recognised, 1,322,573.11 retained.",
    ],
  ],
  [
    "a (R 200,000): above fair, most recognised",
    fa43Contrasts.aboveMostRecognized,
    [
      "转让价格 5,400,000.00 高于资产公允价值，高出的 400,000.00 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 1,144,346.99。",
      "租回部分 1,144,346.99 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 2,000,000.00 中确认 1,542,261.20，其余 457,738.80 属于保留部分，不确认。",
    ],
    [
      "Price 5,400,000.00 exceeds fair value: the 400,000.00 excess is extra financing, a financial liability; market-terms lease value 1,144,346.99.",
      "Leaseback 1,144,346.99 is under half of fair value, so most rights pass: of the 2,000,000.00 gain, 1,542,261.20 is recognised, 457,738.80 retained.",
    ],
  ],
  [
    "c (P 4,600,000): below fair, most deferred",
    fa43Contrasts.belowFair,
    [
      "转让价格 4,600,000.00 低于资产公允价值，差额 400,000.00 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 4,106,432.77。",
      "租回部分 4,106,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 357,426.89，其余 1,642,573.11 属于保留部分，不确认。",
    ],
    [
      "Price 4,600,000.00 is below fair value: the 400,000.00 gap is prepaid rent, added to the right-of-use asset; market-terms lease value 4,106,432.77.",
      "Leaseback 4,106,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 357,426.89 is recognised, 1,642,573.11 retained.",
    ],
  ],
  [
    "i: not a sale",
    fa43Contrasts.notSale,
    [
      "转让不属于销售：继续确认该资产，账面价值 3,000,000.00 不变；收到的 5,400,000.00 确认为金融负债。",
      "不终止确认资产，不确认使用权资产，也不确认处置利得。",
    ],
    [
      "The transfer is not a sale: the asset stays at 3,000,000.00; the 5,400,000.00 received is a financial liability.",
      "No derecognition, no right-of-use asset, no gain.",
    ],
  ],
];

describe("FAMA-88 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});

const ruleText = {
  below: "slb.rule.fair_value_below_carrying",
  notPositive: "slb.rule.leaseback_not_positive",
  whole: "slb.rule.leaseback_whole_asset",
} as const;

describe("FAMA-88 whole-set rules (r1, r1s, r2, r3, r3′, r13)", () => {
  it.each([
    ["r1: FV 2,999,999.99 is below CA", fa43RuleBreaks[0], ruleText.below],
    ["r1s: the same when not a sale", fa43RuleBreaks[1], ruleText.below],
    ["r2: M is 0.00", fa43RuleBreaks[2], ruleText.notPositive],
    ["r3: R 750,000 makes M at least FV", fa43RuleBreaks[3], ruleText.whole],
    ["r3′: M exactly FV", fa43RuleBreaks[4], ruleText.whole],
    ["r13: both broken, only the first", fa43RuleBreaks[5], ruleText.below],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, r, key) => {
    await open();
    fill(r?.inputs ?? fa43SaleLeaseback.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["slb.outOfScope"]);
  });

  it.each([
    ["r1′: FV equal to CA", fa43Contrasts.fairEqualsCarrying],
    ["r2′: M 0.01", fa43Contrasts.smallestLeaseback],
    ["r3″: M 0.01 below FV", fa43Contrasts.largestLeaseback],
    ["r3s: R 750,000 when not a sale", fa43Contrasts.notSaleHighRent],
  ] as const)("%s calculates", async (_c, contrast) => {
    await typed(contrast);
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(contrast));
  });

  it("r3 with r cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa43({ annualRent: "750000", discountRate: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“折现率（%）”，填完全部输入即显示结果。");
  });

  it("speaks the three rules in English", async () => {
    await open("", [], en);
    fill(withFa43({ fairValue: "2999999.99" }), en);
    expect(rules()).toEqual([
      "Fair value is below the carrying amount, so the asset needs an impairment first, which is outside this page; change the inputs",
    ]);
    fill(withFa43({ term: "1", annualRent: "1050000", price: "6000000" }), en);
    expect(rules()).toEqual([
      "The extra financing is at least the lease present value, so the market-terms lease value is not positive, which is outside this page; change the inputs",
    ]);
    fill(withFa43({ annualRent: "750000" }), en);
    expect(rules()).toEqual([
      "The market-terms lease value is not below fair value, so the seller keeps almost every right, which usually means the transfer is not a sale and is outside this page; change the inputs",
    ]);
    expect(explain(en).title).toBe(en["slb.outOfScope"]);
  });
});
