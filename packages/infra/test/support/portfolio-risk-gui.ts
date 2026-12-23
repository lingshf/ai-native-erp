// FAMA-83 (D1322): MA-38's page as the GUI tests read it — its fields, the portfolio table's four
// rows and the method and diversification sentences, each percentage written by `money()`
// (D1228) — shared by the teaching-sample E2E (textbook-sample-ma38-gui) and the MA walk
// (textbook-walkthrough-ma38).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskRows,
} from "@erp/core/contracts/portfolio-risk";
import type { PortfolioRiskContrast, PortfolioRiskSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { portfolioRiskEn as en } from "../../../web/src/portfolio-risk/portfolio-risk-labels-en.ts";
import { portfolioRiskZh as zh } from "../../../web/src/portfolio-risk/portfolio-risk-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const ptfTexts = { zh, en } as const;
export type Ma38Field = keyof PortfolioRiskSampleInputs;

export const field = (page: Page, name: Ma38Field) => page.locator(`#ptf-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ptfTexts[language]["ptf.explain"]);
/** The sample button, which refills all six inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: ptfTexts[language]["ptf.sample"], exact: true });

/** The one result table, named "组合的报酬与标准差" / its English label. */
export const portfolioTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: ptfTexts[language]["ptf.table"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa38(page: Page, inputs: Partial<PortfolioRiskSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma38Field).fill(value);
}

/** The six inputs read back from the page. */
export async function expectMa38Inputs(page: Page, inputs: PortfolioRiskSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma38Field).inputValue(), value, `${at}: ${name}`);
}

/**
 * The method sentence, then the diversification sentence. Every figure is at most 100.00, so
 * `money()` leaves it as the core writes it; the correlation keeps its ASCII "-".
 */
export function claimSentences(language: Language, { inputs, expected }: PortfolioRiskContrast) {
  const figures = portfolioRiskClaimFigures(expected, inputs);
  return portfolioRiskClaimText(language, expected.claims, figures);
}

/** The table shows exactly the case's four figures, and the sentences are its two. */
export async function expectPortfolio(
  page: Page,
  language: Language,
  contrast: PortfolioRiskContrast,
  at: string,
) {
  const table = portfolioTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  const figures = portfolioRiskRows.map((row) => money(contrast.expected[row]));
  assert.deepEqual(cells, figures, `${at}: ${ptfTexts[language]["ptf.table"]}`);
  const claims = await page.locator(".ptf-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma38Field) {
  const t = ptfTexts[language];
  const text = t[kind === "fix" ? "ptf.fixField" : "ptf.missingField"];
  return text.replace("{field}", t[`ptf.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no result is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.ptf-note").getByText(reason, { exact: true }));
  assert.equal(await portfolioTable(page, language).count(), 0, `${at}: no result`);
}

/** ✦ opened by keyboard without sending, `whileOpen` checked, then Esc with focus back on ✦. */
export async function withPanel(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  whileOpen: (panel: Locator) => Promise<void>,
) {
  const star = opener(page, language);
  await writes.unchanged(at, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}
