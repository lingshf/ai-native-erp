// FAMA-79 (D1315, S63 rules 27, 31): every contrast typed into the page shows its own table and
// entry, exactly the claim sentences of its own `result.claims` — the type first, then whether the
// price exceeds the share — none of another value's, and the fixed teaching paragraph; then the
// task's "Claim 渲染清单" for each of the four controlType × consideration cells in Chinese and
// English, the boundaries d and d′, and the "说 / 不说" lists.
import {
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationFieldText,
  businessCombinationTeaching,
} from "@erp/core/contracts/business-combination";
import {
  type BusinessCombinationContrast,
  fa39BusinessCombination,
  fa39Contrasts,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessCombinationEn as en } from "../src/business-combination/business-combination-labels-en.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  cost,
  entries,
  fill,
  initial,
  open,
  shown,
  type Text,
} from "./business-combination-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, BusinessCombinationContrast][] = [
  ["sample", fa39BusinessCombination],
  ...Object.entries(fa39Contrasts),
];
const zhAmount = (value: string | null) => decimalText(value ?? "", "zh");

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: BusinessCombinationContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = businessCombinationClaimFigures(
    expected,
    businessCombinationClaimInputs(inputs),
    format,
  );
  return businessCombinationClaimText(language, expected.claims, figures);
}

/** The amount column of the type's table, in the page's row order. */
function measurementOf({ inputs, expected: e }: BusinessCombinationContrast) {
  const paid = businessCombinationFieldText("consideration", inputs.consideration);
  if (e.controlType === "nonCommon")
    return [paid, e.fairShare, e.goodwill, e.bargainGain, e.nonControllingInterest].map(zhAmount);
  return [e.bookShare, paid, e.difference, e.premiumReduced, e.retainedReduced, e.premiumAdded].map(
    zhAmount,
  );
}

const teaching = (language: Language) =>
  businessCombinationTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /商誉减值|抵销|分步合并|反向购买|递延所得税|直接相关费用|或有对价|应当合并|不应当合并|属于同一控制|属于非同一控制/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: BusinessCombinationContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-79 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, entry, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    const { expected } = contrast;
    const table = expected.controlType === "nonCommon" ? cost() : initial();
    const other = expected.controlType === "nonCommon" ? initial() : cost();
    expect(table.map((row) => row[1])).toEqual(measurementOf(contrast));
    expect(other).toEqual([]);
    expect(entries().map((row) => row[2])).toEqual(
      expected.entries.map(({ amount }) => zhAmount(amount)),
    );
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, another] of cases)
      for (const sentence of claimsOf(another, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(`${claims().join("")}${teaching("zh")}`).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", undefined],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=FA-39", [], t as Text | undefined);
    expect(claims()).toEqual(claimsOf(fa39BusinessCombination, language));
    expect(shown()).toContain(teaching(language));
  });
});

const nonCommon = (c: string) =>
  `非同一控制：长期股权投资按合并成本 ${c} 入账，可辨认净资产公允价值份额 8,000,000.00，少数股东权益 2,000,000.00。`;
const COMMON =
  "同一控制：长期股权投资按被合并方账面净资产的 80.00% 入账，初始投资成本 6,400,000.00，不确认商誉。";

/** controlType × consideration: all four cells, each with a fixed FA-39 value. */
const branches: [string, BusinessCombinationContrast, string[]][] = [
  [
    "nonCommon × exceeds (sample)",
    fa39BusinessCombination,
    [
      nonCommon("9,000,000.00"),
      "合并成本 9,000,000.00 超过所取得份额 8,000,000.00，差额 1,000,000.00 在合并财务报表中确认为商誉。",
    ],
  ],
  [
    "nonCommon × notExceeds (b)",
    fa39Contrasts.bargain,
    [
      nonCommon("7,000,000.00"),
      "合并成本 7,000,000.00 不超过所取得份额 8,000,000.00，差额 1,000,000.00 计入当期营业外收入。",
    ],
  ],
  [
    "common × exceeds (a)",
    fa39Contrasts.common,
    [
      COMMON,
      "支付的对价 9,000,000.00 超过初始投资成本 6,400,000.00，差额 2,600,000.00 先冲减资本公积（股本溢价）500,000.00，不足部分冲减留存收益 2,100,000.00。",
    ],
  ],
  [
    "common × notExceeds (c)",
    fa39Contrasts.premiumAdded,
    [
      COMMON,
      "支付的对价 6,000,000.00 不超过初始投资成本 6,400,000.00，差额 400,000.00 计入资本公积（股本溢价）。",
    ],
  ],
];

describe("FAMA-79 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    [
      "C = SF does not exceed (d)",
      fa39Contrasts.equalFairShare,
      "合并成本 8,000,000.00 不超过所取得份额 8,000,000.00，差额 0.00 计入当期营业外收入。",
    ],
    [
      "C = SB does not exceed (d′)",
      fa39Contrasts.equalBookShare,
      "支付的对价 6,400,000.00 不超过初始投资成本 6,400,000.00，差额 0.00 计入资本公积（股本溢价）。",
    ],
  ] as const)("boundary: %s", async (_case, contrast, sentence) => {
    await typed(contrast);
    expect(claims()[1]).toBe(sentence);
  });

  it.each([
    [
      "nonCommon × exceeds (sample)",
      fa39BusinessCombination,
      [
        "Not under common control: the investment is carried at the 9,000,000.00 cost; the share of net assets at fair value is 8,000,000.00 and the non-controlling interest 2,000,000.00.",
        "The 9,000,000.00 cost exceeds the 8,000,000.00 share, so the 1,000,000.00 difference is goodwill in the consolidated statements.",
      ],
    ],
    [
      "nonCommon × notExceeds (b)",
      fa39Contrasts.bargain,
      [
        "Not under common control: the investment is carried at the 7,000,000.00 cost; the share of net assets at fair value is 8,000,000.00 and the non-controlling interest 2,000,000.00.",
        "The 7,000,000.00 cost does not exceed the 8,000,000.00 share, so the 1,000,000.00 difference is non-operating income of the period.",
      ],
    ],
    [
      "common × exceeds (a)",
      fa39Contrasts.common,
      [
        "Under common control: the investment is carried at 80.00% of book net assets, 6,400,000.00, with no goodwill.",
        "The 9,000,000.00 paid exceeds the 6,400,000.00 initial cost, so the 2,600,000.00 difference reduces share premium by 500,000.00, then retained earnings by 2,100,000.00.",
      ],
    ],
    [
      "common × notExceeds (c)",
      fa39Contrasts.premiumAdded,
      [
        "Under common control: the investment is carried at 80.00% of book net assets, 6,400,000.00, with no goodwill.",
        "The 6,000,000.00 paid does not exceed the 6,400,000.00 initial cost, so the 400,000.00 difference is added to share premium.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await open("", [], en);
    fill(contrast.inputs);
    expect(claims()).toEqual(sentences);
  });
});
