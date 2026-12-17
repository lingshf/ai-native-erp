// FAMA-70 (D1278): MA-29's page as the GUI tests read it — its fields, the forecast table's seven
// amounts and the two claim sentences, each amount written by `money()` (D1228) — shared by the
// teaching-sample E2E (textbook-sample-ma29-gui) and the MA walk (textbook-walkthrough-ma29).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
} from "@erp/core/contracts/funding-need-forecast";
import type {
  FundingNeedForecastContrast,
  FundingNeedForecastExpectation,
  FundingNeedForecastSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { fundingNeedForecastEn as en } from "../../../web/src/funding-need-forecast/funding-need-forecast-labels-en.ts";
import { fundingNeedForecastZh as zh } from "../../../web/src/funding-need-forecast/funding-need-forecast-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const fnfTexts = { zh, en } as const;
export type Ma29Field = keyof FundingNeedForecastSampleInputs;

export const field = (page: Page, name: Ma29Field) => page.locator(`#fnf-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, fnfTexts[language]["fnf.explain"]);
export const forecastTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: fnfTexts[language]["fnf.forecast"], exact: true });

/** Types the seven inputs in Tab order. */
export async function fillMa29(page: Page, inputs: FundingNeedForecastSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma29Field).fill(value);
}

/** The seven inputs read back from the page. */
export async function expectMa29Inputs(
  page: Page,
  inputs: FundingNeedForecastSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma29Field).inputValue(), value, `${at}: ${name}`);
}

/** The table's rows ΔS, ΔA, ΔL, N, F, RE and E, top to bottom; F is the input. */
const figureCells = (e: FundingNeedForecastExpectation, financialAssets: string) =>
  [
    e.salesChange,
    e.operatingAssetIncrease,
    e.operatingLiabilityIncrease,
    e.totalFinancingNeed,
    financialAssets,
    e.retainedEarningsIncrease,
    e.externalFinancing,
  ].map(money);

/** The sales and financing sentences of `language` for the case, amounts by `money()`. */
export const claimSentences = (
  language: Language,
  { inputs, expected }: FundingNeedForecastContrast,
) =>
  fundingNeedForecastClaimText(
    language,
    expected.claims,
    fundingNeedForecastClaimFigures(expected, inputs.financialAssets, money),
  );

/** The table shows exactly the case's seven amounts, and the claims are its two sentences. */
export async function expectForecast(
  page: Page,
  language: Language,
  forecast: FundingNeedForecastContrast,
  at: string,
) {
  const table = forecastTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  assert.deepEqual(cells, figureCells(forecast.expected, forecast.inputs.financialAssets), at);
  const claims = await page.locator(".fnf-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, forecast), `${at}: the claims`);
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
