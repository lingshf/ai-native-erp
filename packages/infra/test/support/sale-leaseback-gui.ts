// FAMA-88 (D1336): FA-43's page as the GUI tests read it — the transfer choice and six values,
// the leaseback value, right-of-use and journal tables (or the asset kept without a sale), the two
// claim sentences and the whole-set rules' text — shared by the teaching-sample E2E
// (textbook-sample-fa43-gui) and the FA walk (textbook-walkthrough-fa43).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { vi } from "vitest";
import type {
  SaleLeasebackNumberField,
  SaleLeasebackRuleCode,
  SaleLeasebackTransfer,
} from "@erp/core/contracts/sale-leaseback";
import type { SaleLeasebackContrast, SaleLeasebackSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { saleLeasebackEn as en } from "../../../web/src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../../../web/src/sale-leaseback/sale-leaseback-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { claimSentences, type TableKey, tableCells, tablesOf } from "./sale-leaseback-gui-cells.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

export const slbTexts = { zh, en } as const;

export const field = (page: Page, name: SaleLeasebackNumberField) => page.locator(`#slb-${name}`);
/** One of the two transfer radios, named by its option text. */
export const transferRadio = (page: Page, language: Language, transfer: SaleLeasebackTransfer) =>
  page.getByRole("radio", { name: slbTexts[language][`slb.transfer.${transfer}`], exact: true });
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, slbTexts[language]["slb.explain"]);
/** The sample button, which refills the choice and all six values. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: slbTexts[language]["slb.sample"], exact: true });
export const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: slbTexts[language][key], exact: true });
/** The case's first table: 租回付款额现值 for a sale, 继续确认 without one. */
export const firstTable = (page: Page, language: Language, contrast: SaleLeasebackContrast) =>
  table(page, language, tablesOf(contrast)[0] ?? "slb.journal");
/** The result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".slb-table";

/** The transfer by keyboard: Tab to the checked radio, then an arrow key to the other one. */
export async function chooseTransfer(
  page: Page,
  language: Language,
  transfer: SaleLeasebackTransfer,
) {
  const target = transferRadio(page, language, transfer);
  if (await target.isChecked()) return;
  const other = transferRadio(page, language, transfer === "sale" ? "notSale" : "sale");
  await tabTo(page, other);
  await page.keyboard.press(transfer === "notSale" ? "ArrowDown" : "ArrowUp");
  await vi.waitFor(async () => assert.ok(await target.isChecked(), `${transfer} chosen`));
}

/** Sets the values given, in Tab order; a transfer is chosen by keyboard first. */
export async function fillFa43(
  page: Page,
  language: Language,
  { transfer, ...values }: Partial<SaleLeasebackSampleInputs>,
) {
  if (transfer) await chooseTransfer(page, language, transfer);
  for (const [name, value] of Object.entries(values))
    await field(page, name as SaleLeasebackNumberField).fill(value);
}

/** The choice and the six values read back from the page. */
export async function expectFa43Inputs(
  page: Page,
  language: Language,
  { transfer, ...values }: SaleLeasebackSampleInputs,
  at: string,
) {
  assert.ok(await transferRadio(page, language, transfer).isChecked(), `${at}: ${transfer}`);
  for (const [name, value] of Object.entries(values)) {
    const shown = await field(page, name as SaleLeasebackNumberField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The page shows exactly the case's tables and its two claim sentences, and no rule. */
export async function expectSaleLeaseback(
  page: Page,
  language: Language,
  contrast: SaleLeasebackContrast,
  at: string,
) {
  const t = slbTexts[language];
  await visible(firstTable(page, language, contrast));
  const keys = tablesOf(contrast);
  assert.equal(await page.locator(RESULT_TABLES).count(), keys.length, `${at}: the tables`);
  const expected = tableCells(contrast);
  for (const [index, key] of keys.entries()) {
    const cells = await table(page, language, key).locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".slb-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  assert.equal(await page.locator("ul.slb-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: SaleLeasebackNumberField,
) {
  const t = slbTexts[language];
  const text = t[kind === "fix" ? "slb.fixField" : "slb.missingField"];
  return text.replace("{field}", t[`slb.${name}`]);
}

/** ✦ blocked for `reason`, with no result table: its title and the page's note both say it. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator(".slb-results > p.slb-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: SaleLeasebackRuleCode,
  at: string,
) {
  const t = slbTexts[language];
  await visible(page.locator("ul.slb-rules li").first());
  const rules = await page.locator("ul.slb-rules li").allTextContents();
  assert.deepEqual(rules, [t[`slb.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".slb-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["slb.outOfScope"], at);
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
