// FAMA-83 (D1322 ④, S63 rules 27, 31): every contrast typed into the page shows its own table,
// exactly the claim sentences of its own `result.claims` — the method sentence first, then the
// diversification claim — and none of another value's, no teaching paragraph (the page has none;
// the sentences are only for the answer) and the simplifications. There is no whole-set rule. The
// task's "Claim 渲染清单" is in portfolio-risk-claim-list.test.tsx.
import {
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskTeaching,
} from "@erp/core/contracts/portfolio-risk";
import { ma38Contrasts, ma38PortfolioRisk, type PortfolioRiskContrast } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { portfolioRiskEn as en } from "../src/portfolio-risk/portfolio-risk-labels-en.ts";
import { portfolioRiskZh as zh } from "../src/portfolio-risk/portfolio-risk-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  open,
  shown,
  type Text,
  table,
  typed,
  valuesOf,
} from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, PortfolioRiskContrast][] = [
  ["sample", ma38PortfolioRisk],
  ...Object.entries(ma38Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: PortfolioRiskContrast, language: Language) {
  const figures = portfolioRiskClaimFigures(expected, inputs);
  return portfolioRiskClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /CAPM|贝塔|有效集|最优组合|更好|买入|卖出|资本成本|optimal portfolio|\bbetter\b|\bbuy\b|\bsell\b|cost of capital/iu;
/** What only the simplifications may name, as left out; never a claim sentence. */
const LEFT_OUT =
  /β|资本资产定价模型|有效边界|资本市场线|\bbeta\b|capital asset pricing|efficient frontier|capital market line/iu;

/** The page shows none of the answer's teaching sentences. */
function expectNoTeaching(language: Language) {
  for (const sentence of portfolioRiskTeaching(language)) expect(shown()).not.toContain(sentence);
}

describe("FAMA-83 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(table().map((row) => row[1])).toEqual(valuesOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(LEFT_OUT);
    expectNoTeaching("zh");
    expect(shown()).toContain(zh["ptf.simplified"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-38", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma38PortfolioRisk, language));
    expect(shown()).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(LEFT_OUT);
    expectNoTeaching(language);
    expect(shown()).toContain(t["ptf.simplified"]);
  });

  it("states the three values only in words, never by colour (红绿主题)", async () => {
    for (const contrast of [ma38PortfolioRisk, ma38Contrasts.perfect, ma38Contrasts.opposite]) {
      await typed(contrast);
      for (const claim of document.querySelectorAll(".ptf-claim"))
        expect(claim.className).toBe("ptf-claim");
      for (const cell of document.querySelectorAll(".ptf-table td"))
        expect(cell.className).toBe("num");
      cleanup();
    }
  });
});
