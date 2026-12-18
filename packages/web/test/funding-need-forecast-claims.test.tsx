// FAMA-70 (D1278 ④, S63 rules 27, 31): every contrast typed into the page shows its own forecast
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" for each branch a fixed contrast
// witnesses (D1288). A surplus is said in words too, not by colour or the minus sign alone.
import {
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastFieldText,
  fundingNeedForecastTeaching,
} from "@erp/core/contracts/funding-need-forecast";
import {
  type FundingNeedForecastContrast,
  ma29Contrasts,
  ma29FundingNeedForecast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fundingNeedForecastEn as en } from "../src/funding-need-forecast/funding-need-forecast-labels-en.ts";
import { fundingNeedForecastZh as zh } from "../src/funding-need-forecast/funding-need-forecast-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  fill,
  forecast,
  open,
  shown,
  type Text,
} from "./funding-need-forecast-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, FundingNeedForecastContrast][] = [
  ["sample", ma29FundingNeedForecast],
  ...Object.entries(ma29Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: FundingNeedForecastContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const assets = fundingNeedForecastFieldText(inputs.financialAssets);
  const figures = fundingNeedForecastClaimFigures(expected, assets, format);
  return fundingNeedForecastClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, ΔS to E; F is the input. */
const amountsOf = ({ inputs, expected }: FundingNeedForecastContrast) =>
  [
    expected.salesChange,
    expected.operatingAssetIncrease,
    expected.operatingLiabilityIncrease,
    expected.totalFinancingNeed,
    fundingNeedForecastFieldText(inputs.financialAssets),
    expected.retainedEarningsIncrease,
    expected.externalFinancing,
  ].map((amount) => decimalText(amount, "zh"));

const teaching = (language: Language) =>
  fundingNeedForecastTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /外部融资销售增长比|可持续增长率|内含增长率|借款|发行股票|发股|资本结构|股利政策|融资总需求为负|最优|更好/u;
/** The results without the fixed notes, which name what the page leaves out. */
const claimed = () => shown().replace(zh["fnf.oneYear"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: FundingNeedForecastContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-70 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(forecast().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claimed()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-29", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma29FundingNeedForecast, language));
    expect(shown()).toContain(teaching(language));
  });
});

const rise = "预计销售收入比基期增加 2,000,000.00，经营资产与经营负债按销售百分比同比例增加。";
const fall = "预计销售收入比基期减少 1,000,000.00，经营资产与经营负债按销售百分比同比例减少。";
const same = "预计销售收入与基期相同，经营资产与经营负债不变。";
const need = (n: string, f: string, re: string, e: string) =>
  `融资总需求 ${n} 先由可动用的金融资产 ${f} 和留存收益增加 ${re} 满足，还需外部融资 ${e}。`;
const surplus = (n: string, f: string, re: string, e: string) =>
  `融资总需求 ${n} 减去可动用的金融资产 ${f} 和留存收益增加 ${re} 后，资金剩余 ${e}，无需外部融资。`;
const none = (n: string, f: string, re: string) =>
  `融资总需求 ${n} 恰好由可动用的金融资产 ${f} 和留存收益增加 ${re} 满足，外部融资额为 0.00。`;
/** D1288 ②: why falling sales still need funds, said only for decrease × need. */
const reason = "经营负债减少得更多，净经营资产反而增加。";
/** D1288 ③: with F = RE = 0 nothing is offset, so the sentence names no zero offsets. */
const needAll = (n: string) => `融资总需求 ${n} 全部需外部融资。`;
const noneBare = (n: string) => `融资总需求为 ${n}，外部融资额为 0.00。`;
const surplusBare = (n: string, e: string) => `融资总需求为 ${n}，资金剩余 ${e}，无需外部融资。`;

/** sales × financing × offsets: the branches the fixed contrasts witness. */
const branches: [string, FundingNeedForecastContrast, string[]][] = [
  [
    "increase × need (sample)",
    ma29FundingNeedForecast,
    [rise, need("800,000.00", "100,000.00", "360,000.00", "340,000.00")],
  ],
  [
    "increase × surplus (a)",
    ma29Contrasts.surplus,
    [rise, surplus("800,000.00", "100,000.00", "720,000.00", "20,000.00")],
  ],
  [
    "increase × none (b)",
    ma29Contrasts.exact,
    [rise, none("800,000.00", "440,000.00", "360,000.00")],
  ],
  [
    "increase × surplus, offsets absent (a2)",
    ma29Contrasts.surplusUnoffset,
    [rise, surplusBare("−800,000.00", "800,000.00")],
  ],
  ["decrease × need (c2)", ma29Contrasts.declineNeed, [fall, reason, needAll("400,000.00")]],
  [
    "decrease × need, offsets present (c4)",
    ma29Contrasts.declineNeedOffset,
    [fall, reason, need("400,000.00", "0.00", "270,000.00", "130,000.00")],
  ],
  [
    "decrease × surplus (c), N signed",
    ma29Contrasts.decline,
    [fall, surplus("−400,000.00", "100,000.00", "270,000.00", "770,000.00")],
  ],
  ["decrease × none (c3)", ma29Contrasts.declineNone, [fall, noneBare("0.00")]],
  [
    "unchanged × surplus (e)",
    ma29Contrasts.unchanged,
    [same, surplus("0.00", "100,000.00", "300,000.00", "400,000.00")],
  ],
  ["unchanged × none (e2)", ma29Contrasts.unchangedNone, [same, noneBare("0.00")]],
];

describe("FAMA-70 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-29", [], en);
    expect(claims()).toEqual([
      "Forecast sales rise by 2,000,000.00; operating assets and spontaneous liabilities rise in proportion.",
      "Available financial assets (100,000.00) and the increase in retained earnings (360,000.00) meet part of the total financing need of 800,000.00; 340,000.00 must be raised externally.",
    ]);
  });

  it("speaks c2's reason between the two English sentences (D1288)", async () => {
    await open("", [], en);
    fill(ma29Contrasts.declineNeed.inputs);
    expect(claims()).toEqual([
      "Forecast sales fall by 1,000,000.00; operating assets and spontaneous liabilities fall in proportion.",
      "Spontaneous liabilities fall more, so net operating assets rise.",
      "The total financing need of 400,000.00 must all be raised externally.",
    ]);
  });
});
