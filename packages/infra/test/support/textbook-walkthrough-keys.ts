// FAMA-10 (D891): the financial-accounting walk through FA-1, FA-3, FA-4 and FA-2 with the keyboard
// alone — Tab reaches every control, Enter triggers it, Esc closes a panel and focus returns to
// its opener. No pointer events are used anywhere in this file.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import {
  fa1ServiceCycle,
  fa2Merchandising,
  fa3Figures,
  fa4Figures,
  fa4IndirectCashFlow,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { indirectLabels } from "../../../web/src/ledger-reports/cash-flow-indirect-labels.ts";
import { tradeReportText } from "../../../web/src/trade-reports/trade-report-text.ts";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { ledgerZh } from "../../../web/src/ui/ledger-labels.ts";
import { bar, filledText, prompt, text as command } from "./ai-command-gui.ts";
import { button, type T, visible } from "./business-events-gui.ts";
import {
  demoSend,
  expectAnswer,
  interpretPanel,
  money,
  type WriteGuard,
} from "./textbook-walkthrough.ts";

/** More stops than any page here has, so a missing control fails instead of cycling for ever. */
const MAX_TABS = 300;
/** Keys that type an ISO date into Chromium's en-US date field, whose order is month/day/year. */
const dateKeys = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/u, "$2$3$1");
/** FA-2 posted stock through January, so its purchase is drafted in the month the student opens. */
const FA2_MONTH = "2026-02";
const FA1_MEMO = "演示：提供设计服务收到银行存款";

export const isFocused = (target: Locator) =>
  target.evaluate((element) => element === document.activeElement);

/**
 * Presses Tab (or Shift+Tab, to reach a control after the journal editor, whose last cell adds a
 * line on Tab) until `target` holds the focus.
 */
export async function tabTo(page: Page, target: Locator, key: "Tab" | "Shift+Tab" = "Tab") {
  await visible(target);
  for (let stops = 0; stops < MAX_TABS; stops++) {
    if (await isFocused(target)) return;
    await page.keyboard.press(key);
  }
  throw new Error(`Tab never reached ${target}`);
}

/** Tab to `target`, then Enter. */
export async function activate(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
}

/** FA-1 step 5 drafted by the demo AI on the journals page; the candidate is not adopted. */
export async function draftFa1(page: Page, t: T, guard: WriteGuard, url: string) {
  const step = fa1ServiceCycle.steps.find(({ id }) => id === fa1ServiceCycle.aiTouchpoint.step);
  assert.ok(step, "FA-1 names its AI step");
  await page.goto(url);
  await guard.unchanged("FA-1 AI draft", async () => {
    await activate(page, button(page, t("journal.new")));
    // The AI panel takes its context month from the journal date.
    const date = page.getByLabel(t("journal.date"), { exact: true });
    await tabTo(page, date);
    await page.keyboard.type(dateKeys(step.date));
    assert.equal(await date.inputValue(), step.date, "journal date typed");
    const panel = page.getByRole("region", { name: t("ai.title"), exact: true });
    await tabTo(page, panel.getByLabel(t("ai.prompt"), { exact: true }), "Shift+Tab");
    await page.keyboard.type(fa1ServiceCycle.aiTouchpoint.prompt);
    await activate(page, button(panel, aiStatusLabels.zh.send));
    const candidate = panel.getByRole("article");
    await visible(candidate.getByRole("heading", { name: new RegExp(` · ${FA1_MEMO}$`, "u") }));
    const rows = candidate.getByRole("table", { name: t("ai.draft") }).getByRole("row");
    const lines = (await rows.allInnerTexts()).slice(1).map((row) => row.split("\t"));
    const amount = (value = "") => Number(value || 0);
    assert.deepEqual(
      lines.map(([account, debit, credit]) => [account, amount(debit), amount(credit)]),
      step.lines.map((line) => [line.account, amount(line.debit), amount(line.credit)]),
    );
  });
}

/**
 * ✦ `name` (AI 解读 by default) by keyboard: the answer quotes `quotes`, `whileOpen` checks the
 * page with the panel still open, Esc returns focus. The panel speaks `language` (zh by default).
 */
export async function interpretStatements(
  page: Page,
  guard: WriteGuard,
  sample: string,
  quotes: string[],
  name = "✦ AI 解读",
  whileOpen?: (panel: Locator) => Promise<void>,
  language: Language = "zh",
) {
  const opener = button(page, name);
  await guard.unchanged(`${sample} interpretation`, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await activate(page, demoSend(panel, language));
    await expectAnswer(panel, language, quotes, true);
    await whileOpen?.(panel);
    // Sending disables the button, so focus first moves back into the panel; Esc is the close.
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener), `focus returns to ${name}`);
}

/** FAMA-16 (D936): "打开 {sample}" in the companies list of `host` by Tab and Enter, landing on `hash`. */
export async function openFromList(
  page: Page,
  { address, host }: { address: string; host: string },
  sample: string,
  hash: string,
) {
  await page.goto(`${address}/#/companies?company=${host}`);
  const link = page.getByRole("link", { name: `${companyZh["co.open"]} ${sample}`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash === hash);
}

/** The ledger reports' period, view and stage as the link left them; nothing is chosen here. */
export async function expectReportSelects(page: Page, values: readonly string[]) {
  const labels = ["ledger.period", "ledger.view", "ledger.stage"] as const;
  const read = () =>
    Promise.all(
      labels.map((label) => page.getByLabel(ledgerZh[label], { exact: true }).inputValue()),
    );
  // The period list is fetched after the page opens, so the period reads empty until it arrives.
  await expect.poll(read, { message: "period, view and stage", timeout: 10_000 }).toEqual(values);
}

type Opened = { address: string; host: string; month: string };
const cashFlow = ({ host, month }: Opened) =>
  `#/ledger-reports?company=${host}&view=cash-flow&month=${month}`;

/** FA-3 from the list: ✦ on FA-1's adjusted January statements quotes the three nets and the change. */
export async function interpretFa3(page: Page, guard: WriteGuard, opened: Opened) {
  await openFromList(page, opened, "FA-3", cashFlow(opened));
  const quotes = fa3Figures(fa1ServiceCycle).map(({ value }) => money(value));
  await interpretStatements(page, guard, "FA-3", quotes);
}
/**
 * FAMA-11 (D902) FA-4, opened from the companies list of its `host` (FA-1's company): the cash flow
 * view shows the supplementary note's figures and ✦ quotes the indirect method beside the direct one.
 */
export async function interpretFa4(page: Page, guard: WriteGuard, opened: Opened) {
  await openFromList(page, opened, "FA-4", cashFlow(opened));
  await expectReportSelects(page, [opened.month, "cash-flow", "adjusted"]);
  const note = page.getByRole("table", { name: indirectLabels("zh").title });
  const quotes = fa4Figures(fa4IndirectCashFlow).map(({ value }) => money(value));
  // The report page writes a negative with an ASCII hyphen; the answer uses the minus sign.
  for (const quote of quotes)
    await visible(note.getByText(quote.replace("\u2212", "-"), { exact: true }).first());
  await interpretStatements(page, guard, "FA-4", quotes);
}

/** The command bar opens from "✦ 问 AI" by Tab and Enter, and Esc hands focus back to it. */
async function openAndCloseBar(page: Page, opener: Locator) {
  await activate(page, opener);
  await visible(bar(page));
  await page.keyboard.press("Escape");
  await bar(page).waitFor({ state: "detached" });
  assert.ok(await isFocused(opener), "focus returns to ✦ 问 AI");
}

/**
 * The student's own steps before FA-2's purchase, on the period-close page: preview and confirm
 * January's close, open the next period, then admit trade and tax to it (new periods admit
 * neither). These are writes, so they stay outside the guard.
 */
async function openFebruary(page: Page, t: T, url: string) {
  await page.goto(url);
  await activate(page, button(page, t("close.preview")));
  await activate(page, button(page, t("close.confirm")));
  await activate(page, button(page, t("close.next")));
  await visible(page.getByText(`${FA2_MONTH} · ${t("close.status.open")}`));
  // The admission form's text is route-local (REFAC-47); this walkthrough runs in Chinese.
  const admission = tradeReportText("zh");
  for (const module of ["trpt.trade", "trpt.taxModule"] as const) {
    await tabTo(page, page.getByLabel(admission(module), { exact: true }));
    await page.keyboard.press("Space");
  }
  await tabTo(page, page.getByLabel(admission("trpt.reason"), { exact: true }));
  await page.keyboard.type("开始 2 月购销业务");
  await activate(page, button(page, admission("trpt.save")));
  await visible(page.getByText(admission("trpt.saved")));
}

/**
 * FA-2 on the generated host: February is opened as a student would, then the command bar fills
 * an unsaved AP invoice dated February 1st for the sample's purchase sentence.
 */
export async function fillFa2(page: Page, t: T, guard: WriteGuard, host: string) {
  const step = fa2Merchandising.steps.find(({ id }) => id === fa2Merchandising.aiTouchpoint.step);
  assert.ok(step?.kind === "invoice", "FA-2's AI step is an invoice");
  // The command bar's month is today's.
  await page.clock.setFixedTime(new Date(`${FA2_MONTH}-15T10:00:00`));
  const { origin } = new URL(page.url());
  await openFebruary(page, t, `${origin}/#/period-close?company=${host}&month=2026-01`);
  await page.goto(`${origin}/#/journals?company=${host}`);
  const opener = button(page, `✦ ${t("ai.ask")}`);
  await openAndCloseBar(page, opener);
  await guard.unchanged("FA-2 command bar fill", async () => {
    await page.keyboard.press("Enter");
    await tabTo(page, prompt(page));
    assert.equal(
      await bar(page).getByLabel(command.month, { exact: true }).inputValue(),
      FA2_MONTH,
    );
    await page.keyboard.type(fa2Merchandising.aiTouchpoint.prompt);
    await page.keyboard.press("Enter");
    const result = bar(page).getByRole("region", { name: command.AP, exact: true });
    await activate(page, button(result, command.fillInvoice));
    await bar(page).waitFor({ state: "detached" });
    await visible(page.getByText(filledText));
    const read = (key: Parameters<T>[0], line = "") =>
      page.getByLabel(line ? `${t(key)} ${line}` : t(key), { exact: true }).inputValue();
    assert.deepEqual(
      [
        await read("tinv.accountingDate"),
        await read("tinv.party"),
        await read("tinv.product", "L1"),
        await read("tinv.quantity", "L1"),
        await read("tinv.unitPrice", "L1"),
      ],
      [`${FA2_MONTH}-01`, step.party, fa2Merchandising.product.code, step.quantity, step.unitPrice],
    );
  });
}
