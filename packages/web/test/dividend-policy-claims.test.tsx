// FAMA-68 (D1265 ④, S63 rules 27, 31): every contrast typed into the page shows its own comparison
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" row by row. A higher fixed
// dividend is said in words too, not by colour or the minus sign alone.
import {
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyFieldText,
  dividendPolicyTeaching,
} from "@erp/core/contracts/dividend-policy";
import { type DividendPolicyContrast, ma28Contrasts, ma28DividendPolicy } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dividendPolicyEn as en } from "../src/dividend-policy/dividend-policy-labels-en.ts";
import { dividendPolicyZh as zh } from "../src/dividend-policy/dividend-policy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { claims, comparison, fill, open, shown, type Text } from "./dividend-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, DividendPolicyContrast][] = [
  ["sample", ma28DividendPolicy],
  ...Object.entries(ma28Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: DividendPolicyContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const payout = `${format(dividendPolicyFieldText(inputs.payoutRatio))}%`;
  const figures = dividendPolicyClaimFigures(expected, payout, format);
  return dividendPolicyClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, E to Δ. */
const amountsOf = ({ expected }: DividendPolicyContrast) =>
  [
    expected.equityNeed,
    expected.residualDividend,
    expected.residualRetained,
    expected.externalEquity,
    expected.fixedDividend,
    expected.fixedRetained,
    expected.difference,
  ].map((amount) => decimalText(amount, "zh"));

const teaching = (language: Language) =>
  dividendPolicyTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /稳定增长|低正常股利|额外股利|股票股利|股票分割|股票回购|税差|信号|一鸟在手|每股股利|最优股利|更好|现金是否充足/u;
/** The results without the fixed notes, which name what the page leaves out. */
const claimed = () => shown().replace(zh["dvp.oneYear"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: DividendPolicyContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-68 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(comparison().map((row) => row[1])).toEqual(amountsOf(contrast));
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
    await open("?sample=MA-28", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma28DividendPolicy, language));
    expect(shown()).toContain(teaching(language));
  });
});

const fixedAt = (p: string, dp: string) => `按固定股利支付率政策，股利为净利润的 ${p}，即 ${dp}；`;

describe("FAMA-68 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: pays the remaining 920,000.00; the residual policy pays 120,000.00 more", async () => {
    await open("?sample=MA-28");
    expect(claims()).toEqual([
      "本年净利润高于投资所需权益资金 1,080,000.00，按剩余股利政策先满足投资需要，剩余的 920,000.00 作为股利发放。",
      `${fixedAt("40.00%", "800,000.00")}剩余股利政策的股利多 120,000.00。`,
    ]);
  });

  it("a: no dividend, 80,000.00 of new equity; the fixed policy pays 400,000.00 more, unsigned", async () => {
    await typed(ma28Contrasts.shortfall);
    expect(claims()).toEqual([
      "本年净利润低于投资所需权益资金 1,080,000.00，按剩余股利政策不发放股利，还需外部权益筹资 80,000.00。",
      `${fixedAt("40.00%", "400,000.00")}固定股利支付率政策的股利多 400,000.00。`,
    ]);
  });

  it("b: exactly the equity need, no new equity", async () => {
    await typed(ma28Contrasts.exact);
    expect(claims()[0]).toBe(
      "本年净利润恰好等于投资所需权益资金 1,080,000.00，按剩余股利政策不发放股利，也无需外部权益筹资。",
    );
  });

  it("g and h: both policies pay the same", async () => {
    await typed(ma28Contrasts.samePaid);
    expect(claims()[1]).toBe(`${fixedAt("46.00%", "920,000.00")}两种政策的股利相同。`);
    cleanup();
    await typed(ma28Contrasts.neitherPays);
    expect(claims()[1]).toBe(`${fixedAt("0.00%", "0.00")}两种政策的股利相同。`);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-28", [], en);
    expect(claims()).toEqual([
      "Net income exceeds the equity the investment needs (1,080,000.00), so the residual policy funds the investment first and pays the remaining 920,000.00 as dividends.",
      "Under the fixed payout policy the dividend is 40.00% of net income, or 800,000.00; the residual policy pays 120,000.00 more.",
    ]);
  });
});
