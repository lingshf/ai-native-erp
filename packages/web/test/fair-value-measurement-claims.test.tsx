// FAMA-82 (D1321 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own two
// tables and exactly the claim sentence of its own `result.claims`, none of another value's; the
// task's "Claim 渲染清单" for the four basis values in Chinese and English (b, a, c and the
// sample); the "说 / 不说" lists; and the two whole-set rules (d and e, as MA-37's), which show
// only the rule text and put ✦ out of scope, while d′ with a principal market recovers.
import {
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
} from "@erp/core/contracts/fair-value-measurement";
import {
  type FairValueMeasurementContrast,
  fa40Contrasts,
  fa40FairValueMeasurement,
  fa40RuleBreaks,
  withFa40,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fairValueMeasurementEn as en } from "../src/fair-value-measurement/fair-value-measurement-labels-en.ts";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  comparison,
  expectNoResult,
  explain,
  fill,
  measurement,
  open,
  rules,
  shown,
  type Text,
  typed,
} from "./fair-value-measurement-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, FairValueMeasurementContrast][] = [
  ["sample", fa40FairValueMeasurement],
  ...Object.entries(fa40Contrasts),
];

/** The claim sentence a contrast's claims choose, as the page words it. */
function claimOf({ inputs, expected }: FairValueMeasurementContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = fairValueMeasurementClaimFigures(expected, inputs, format);
  return fairValueMeasurementClaimText(language, expected.claims, figures);
}

/** The derived rows (N, F) and the fair value as the page shows them. */
function derivedOf({ expected: e }: FairValueMeasurementContrast) {
  const zhAmount = (value: string) => decimalText(value, "zh");
  return [
    [e.netA, e.netB].map(zhAmount),
    [e.priceLessTransportA, e.priceLessTransportB].map(zhAmount),
    zhAmount(e.fairValue),
    zh[`fvm.market.${e.market}`],
  ];
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /第一层次|第二层次|第三层次|市场法|收益法|成本法|最佳用途|负债|自身权益工具|利得|损失|应当在|应在.*出售|是不是主要市场/u;

describe("FAMA-82 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables and sentence, no rule", async (_name, contrast) => {
    await typed(contrast);
    const [net, priceLessTransport, fairValue, market] = derivedOf(contrast);
    expect(comparison()[3]?.slice(1)).toEqual(net);
    expect(comparison()[4]?.slice(1)).toEqual(priceLessTransport);
    expect(measurement()[0]?.[1]).toBe(market);
    expect(measurement()[2]?.[1]).toBe(fairValue);
    expect(rules()).toEqual([]);
    const own = claimOf(contrast, "zh");
    expect(claims()).toEqual([own]);
    for (const [, another] of cases) {
      const sentence = claimOf(another, "zh");
      if (sentence !== own) expect(shown()).not.toContain(sentence);
    }
    expect(claims().join("")).not.toMatch(NEVER);
  });

  it.each([
    ["zh", undefined],
    ["en", en],
  ] as const)("speaks the sample's sentence in %s", async (language, t) => {
    await open("?sample=FA-40", [], t as Text | undefined);
    expect(claims()).toEqual([claimOf(fa40FairValueMeasurement, language)]);
  });
});

/** The four basis values, each with its fixed FA-40 witness (b, a, c, the sample). */
const branches: [string, FairValueMeasurementContrast, string, string][] = [
  [
    "principal (b)",
    fa40Contrasts.principalB,
    "市场 B 是主要市场，按其价格 25.00 减运输费用 2.00 计量，公允价值 23.00；本市场的净额 22.00 也不低于市场 A 的 21.00。",
    "Market B is the principal market, so fair value is its 25.00 price less 2.00 transport, 23.00; its 22.00 net is also not below market A's 21.00.",
  ],
  [
    "principalOverAdvantageous (a)",
    fa40Contrasts.principalA,
    "市场 A 是主要市场，按其价格 26.00 减运输费用 2.00 计量，公允价值 24.00；市场 B 的净额 22.00 虽高于本市场的 21.00，有主要市场时仍用主要市场。",
    "Market A is the principal market, so fair value is its 26.00 price less 2.00 transport, 24.00; market B's 22.00 net beats its 21.00, but the principal market still applies.",
  ],
  [
    "mostAdvantageous (c)",
    fa40Contrasts.cheaperA,
    "没有主要市场，市场 A 扣除交易费用和运输费用后的净额 23.00 高于市场 B 的 22.00，是最有利市场；公允价值为其价格 26.00 减运输费用 2.00，即 24.00，不低于市场 B 的 23.00。",
    "With no principal market, market A is the most advantageous: its 23.00 net after transaction and transport costs beats market B's 22.00. Fair value is its 26.00 price less 2.00 transport, 24.00, not below market B's 23.00.",
  ],
  [
    "mostAdvantageousNotHighest (sample)",
    fa40FairValueMeasurement,
    "没有主要市场，市场 B 扣除交易费用和运输费用后的净额 22.00 高于市场 A 的 21.00，是最有利市场；公允价值为其价格 25.00 减运输费用 2.00，即 23.00，低于市场 A 的 24.00：交易费用只用来选市场，不计入公允价值。",
    "With no principal market, market B is the most advantageous: its 22.00 net after transaction and transport costs beats market A's 21.00. Fair value is its 25.00 price less 2.00 transport, 23.00, below market A's 24.00: transaction costs only pick the market and are not part of fair value.",
  ],
];

describe("FAMA-82 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentence) => {
    await typed(contrast);
    expect(claims()).toEqual([sentence]);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentence) => {
    await typed(contrast, en);
    expect(claims()).toEqual([sentence]);
  });

  it.each([
    [
      "d′: equal nets with a principal market are principal",
      fa40Contrasts.tiedPrincipalA,
      "市场 A 是主要市场，按其价格 26.00 减运输费用 2.00 计量，公允价值 24.00；本市场的净额 22.00 也不低于市场 B 的 22.00。",
    ],
    [
      "f: equal prices less transport are mostAdvantageous",
      fa40Contrasts.equalPrices,
      "没有主要市场，市场 B 扣除交易费用和运输费用后的净额 22.00 高于市场 A 的 21.00，是最有利市场；公允价值为其价格 25.00 减运输费用 2.00，即 23.00，不低于市场 A 的 23.00。",
    ],
  ] as const)("boundary %s", async (_case, contrast, sentence) => {
    await typed(contrast);
    expect(claims()).toEqual([sentence]);
  });
});

describe("FAMA-82 whole-set rules (d, e)", () => {
  it.each([
    ["d: TA 2 ties the nets", fa40RuleBreaks[0], "fvm.rule.markets_tied"],
    ["e: CA 23 leaves A no net", fa40RuleBreaks[1], "fvm.rule.net_not_positive"],
    [
      "both broken: only the first, a net not above zero",
      fa40RuleBreaks[2],
      "fvm.rule.net_not_positive",
    ],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, e, key) => {
    await open();
    fill(e?.inputs ?? fa40FairValueMeasurement.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["fvm.outOfScope"]);
  });

  it("d′: with market A as principal the tied nets measure again", async () => {
    await open();
    fill(withFa40({ transactionCostA: "2" }));
    expect(rules()).toEqual(["没有主要市场时两个市场的净额相同，无法选出最有利市场，先修改输入"]);
    fill(fa40Contrasts.tiedPrincipalA.inputs);
    expect(rules()).toEqual([]);
    expect(measurement()[2]?.[1]).toBe("24.00");
  });

  it("d with PB cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa40({ transactionCostA: "2", priceB: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“市场 B 的价格”，填完全部输入即显示结果。");
  });

  it("speaks both rules in English", async () => {
    await open("", [], en);
    fill(withFa40({ transactionCostA: "2" }));
    expect(rules()).toEqual([
      "With no principal market, both markets net the same, so no market is most advantageous; change the inputs",
    ]);
    fill(withFa40({ transportCostA: "23" }));
    expect(rules()).toEqual([
      "Each market's price must exceed its transaction and transport costs; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
