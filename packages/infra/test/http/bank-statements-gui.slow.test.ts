// FG26-A (D1177 AC11, first slice): in real Chrome by keyboard alone, from the sidebar: register
// a bank account → import a statement whose closing is wrong once (balance_mismatch), corrected →
// confirm → the statement's detail; FG26-B then [Auto-match] → [Choose entry] across the window with
// [Confirm cross-period] → the reconciliation; FG26-C then [Adjust] the fee → [Correct] the interest's
// one-cent voucher → [Complete reconciliation] → [Reopen] with a reason → ✦ on the statement (demo). zh/red with teaching on at 1440 px (detail read again at 390 px),
// en/green with it off and every step at 390 px; each step asserts no sideways overflow. No browser dialog may open (R3, task book "R3 对话框"). FG26-B and C append their steps.
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { bankText } from "../../../web/src/bank-statement/bank-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { bankVouchers } from "../support/bank-match-seed.ts";
import {
  addCashAccount,
  bankCsv,
  idCounter,
  seedBankTemplate,
} from "../support/bank-statement-seed.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { expectWordsWhole } from "../support/ledger-interpret-gui.ts";
import { expectTheme, teachingOn } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, checked, choose, tabTo, type, typeDate } from "../support/trade-gui/keyboard.ts";

const phase: Phase = (name, started) => guiPhase("bank-statements", name, started);
const log = diagnostics("bank-statements");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

type Case = {
  language: Language;
  theme: Theme;
  teaching: boolean;
  accountCode: string;
  width: number;
};

/** Each case registers its own fresh cash account, so both start from a nil ledger balance. */
const cases: readonly Case[] = [
  { language: "zh", theme: "red", teaching: true, accountCode: "1000", width: 1440 },
  { language: "en", theme: "green", teaching: false, accountCode: "1005", width: 390 },
];

/** Journal source references are unique per company, so each case's references name its language. */
const invoiceRef = ({ language }: Case) => `INV-${language}-1001`;
const rentMemo = ({ language }: Case) => `rent-${language}`;
const interestMemo = ({ language }: Case) => `interest-${language}`;

/** A March statement whose bank references are unique to the case's account. */
const march = (flow: Case) => ({
  number: `${flow.language}-2026-03`,
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  opening: "0.00",
  closing: "1150.25",
  csv: bankCsv(
    `2026-03-02,1500.00,${invoiceRef(flow)},Customer receipt,${flow.language}-0301`,
    `2026-03-10,-300.00,PAY-2001,Supplier payment,${flow.language}-0302`,
    `2026-03-31,-50.00,,Bank fee,${flow.language}-0303`,
    `2026-03-31,0.25,,Interest,${flow.language}-0304`,
  ),
});

/**
 * On each case's account: line 1's voucher carries its reference; line 2's only voucher is five
 * days away, beyond the auto-match window; line 3, the fee, has none and is adjusted; line 4's
 * interest was booked one cent short, so it is corrected.
 */
async function postVouchers(filename: string) {
  const store = createMasterDataStore({ filename });
  const nextId = idCounter();
  try {
    for (const flow of cases) {
      const vouchers = bankVouchers(store, nextId, flow.accountCode);
      await vouchers.voucher("2026-03-02", 150_000, invoiceRef(flow));
      await vouchers.voucher("2026-03-15", -30_000, rentMemo(flow));
      await vouchers.voucher("2026-03-31", 24, interestMemo(flow));
    }
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "bank-statements.sqlite");
  vi.stubEnv("AI_PROVIDER", "demo");
  await seedBankTemplate(filename);
  await addCashAccount(filename, "1005", "Second bank");
  await postVouchers(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the sidebar; an account already registered is chosen for the user, so choose none first. */
async function register(page: Page, { language, accountCode }: Case) {
  const t = bankText(language);
  const nav = page.getByRole("navigation", { name: label(language, "shell.navigation") });
  await activate(page, nav.getByRole("link", { name: label(language, "shell.bankStatements") }));
  const accounts = page.locator("#bank-account");
  await expect.poll(() => page.locator("#bank-accountCode").or(accounts).count()).toBe(1);
  if (await accounts.count()) await choose(page, accounts, "");
  await type(page, page.locator("#bank-accountCode"), accountCode);
  await type(page, page.locator("#bank-accountName"), `Bank ${accountCode}`);
  await activate(page, button(page, t("bankStatement.registerSubmit")));
  await page.locator("#bank-register").waitFor({ state: "detached" });
}

/** The form by keys; the first preview has a wrong closing, the second is clean. */
async function importStatement(page: Page, flow: Case) {
  const t = bankText(flow.language);
  const statement = march(flow);
  await activate(page, page.getByRole("link", { name: t("bankStatement.import"), exact: true }));
  await type(page, page.locator("#bank-number"), statement.number);
  await typeDate(page, page.locator("#bank-startDate"), statement.startDate);
  await typeDate(page, page.locator("#bank-endDate"), statement.endDate);
  expect(await page.locator("#bank-endDate").inputValue()).toBe(statement.endDate);
  await type(page, page.locator("#bank-opening"), statement.opening);
  await type(page, page.locator("#bank-closing"), "1100.00");
  await type(page, page.locator("#bank-csv"), statement.csv);
  await activate(page, button(page, t("bankStatement.preview")));
  const mismatch = page.getByText(t("bankStatement.error.balance_mismatch"));
  await mismatch.waitFor();
  expect(await button(page, t("bankStatement.confirm")).isDisabled()).toBe(true);
  await expectNoOverflow(page, `preview error ${flow.language} ${flow.width}`);
  await type(page, page.locator("#bank-closing"), statement.closing);
  await activate(page, button(page, t("bankStatement.preview")));
  const preview = page.getByRole("table", { name: t("bankStatement.lines"), exact: true });
  await expect.poll(() => preview.locator("tbody tr").count()).toBe(4);
  await expectNoOverflow(page, `preview ${flow.language} ${flow.width}`);
  expect(await mismatch.count()).toBe(0);
  await activate(page, button(page, t("bankStatement.confirm")));
}

/** The confirmed statement's detail: heading, facts, its four lines and [Void] reached by Tab, without
 * overflow. */
async function expectDetail(page: Page, flow: Case, name: string) {
  const t = bankText(flow.language);
  const number = march(flow).number;
  await page.getByRole("heading", { name: t("bankStatement.detail", { number }) }).waitFor();
  const lines = page.getByRole("table", { name: t("bankStatement.lines"), exact: true });
  await expect.poll(() => lines.locator("tbody tr").count()).toBe(4);
  await tabTo(page, button(page, t("bankStatement.void")));
  await expectNoOverflow(page, name);
  await expectWordsWhole(lines, `${name} lines`);
  await expectWordsWhole(page.locator(".bank-facts"), `${name} facts`);
}

/** [Auto-match] pairs line 1; line 2 is chosen by hand, [Match] waiting for [Confirm cross-period]. */
async function matchLines(page: Page, flow: Case, at: string) {
  const t = bankText(flow.language);
  const lines = page.getByRole("table", { name: t("bankStatement.lines"), exact: true });
  const matched = lines.getByText(t("bankStatement.line.matched"));
  await activate(page, button(page, t("bankStatement.autoMatch")));
  const counts = { matched: 1, ambiguous: 0, contended: 0 };
  await page.getByText(t("bankStatement.autoMatchResult", counts)).waitFor();
  await expect.poll(() => matched.count()).toBe(1);
  await expectNoOverflow(page, `auto-match ${at}`);
  await activate(page, button(page, t("bankStatement.chooseEntryLine", { line: 2 })));
  const dialog = page.getByRole("dialog");
  await checked(page, dialog.getByRole("radio", { name: `BM-${rentMemo(flow)} 2026-03-15` }));
  const confirm = button(dialog, t("bankStatement.match.confirm"));
  expect(await confirm.isDisabled()).toBe(true);
  const crossPeriod = t("bankStatement.match.confirmCrossPeriod");
  await checked(page, dialog.getByRole("checkbox", { name: crossPeriod }));
  await expectNoOverflow(page, `choose entry ${at}`);
  await activate(page, confirm);
  await dialog.waitFor({ state: "detached" });
  await expect.poll(() => matched.count()).toBe(2);
  const toBook = flow.language === "zh" ? "3、4" : "3, 4";
  await page.getByText(t("bankStatement.reconcile.toBookLines", { lines: toBook })).waitFor();
  await expectNoOverflow(page, `matched ${at}`);
}

/**
 * [Adjust] line 3 as a bank fee against expense 5000, or [Correct] line 4 by its one-cent voucher
 * against revenue 4000: preview the draft entry, then approve it. The line then offers only its reversal.
 */
async function postLine(page: Page, flow: Case, mode: "adjust" | "correct", at: string) {
  const t = bankText(flow.language);
  const line = mode === "adjust" ? 3 : 4;
  await activate(page, button(page, t(`bankStatement.${mode}Line`, { line })));
  const dialog = page.getByRole("dialog");
  if (mode === "correct")
    await checked(page, dialog.getByRole("radio", { name: `BM-${interestMemo(flow)} 2026-03-31` }));
  const counter = mode === "adjust" ? "5000" : "4000";
  await type(page, dialog.getByLabel(t("bankStatement.adjust.counterAccount")), counter);
  await activate(page, button(dialog, t("bankStatement.posting.preview")));
  await dialog.locator("#bank-draft").waitFor();
  await expectNoOverflow(page, `${mode} preview ${at}`);
  await activate(page, button(dialog, t("bankStatement.posting.approve")));
  await dialog.waitFor({ state: "detached" });
  await button(page, t("bankStatement.reverseLine", { line })).waitFor();
  await expectNoOverflow(page, `${mode} posted ${at}`);
}

/** Every line matched and the difference 0: [Complete reconciliation], then [Reopen] with a reason. */
async function completeAndReopen(page: Page, flow: Case, at: string) {
  const t = bankText(flow.language);
  await page.getByText(t("bankStatement.reconcile.completable")).waitFor();
  await activate(page, button(page, t("bankStatement.complete")));
  await activate(page, button(page, t("bankStatement.reopen")));
  await type(page, page.getByLabel(t("bankStatement.reopenReason")), "GUI reopen");
  await expectNoOverflow(page, `reopen ${at}`);
  await activate(page, button(page, t("bankStatement.reopenConfirm")));
  await button(page, t("bankStatement.complete")).waitFor();
}

/** ✦ on the statement sends its `bankStatement` scope and shows the demo answer; Esc closes it. */
async function interpret(page: Page, { language }: Case, at: string) {
  const labels = interpretLabels[language];
  await activate(page, button(page, `✦ ${bankText(language)("bankStatement.interpret")}`));
  const aside = page.getByRole("complementary", { name: labels.title, exact: true });
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    activate(page, button(aside, `✦ ${labels.demoSend}`)),
  ]);
  expect(sent.postDataJSON()).toMatchObject({ month: "2026-03", scope: { kind: "bankStatement" } });
  await aside.getByRole("article").waitFor();
  await expectNoOverflow(page, `interpret ${at}`);
  await page.keyboard.press("Escape");
  await aside.waitFor({ state: "hidden" });
}

test.each(cases)(
  "$language/$theme, teaching $teaching: register, import with one correction, match, adjust, correct, complete",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `bank-statements-${language}` }, async (page) => {
      const dialogs = watchDialogs(page);
      await dialogs.step("open", async () => {
        if (flow.teaching) await teachingOn(page, language, theme);
        await page.goto(`${address}/#/?company=DEFAULT`);
        await expectTheme(page, theme);
        await page.setViewportSize({ width: flow.width, height: 1000 });
      }, []);
      const at = `${language} ${flow.width}`;
      await dialogs.step("register", () => register(page, flow), []);
      await expectNoOverflow(page, `register ${at}`);
      await dialogs.step("import", () => importStatement(page, flow), []);
      await expectNoOverflow(page, `import ${at}`);
      await dialogs.step("detail", () => expectDetail(page, flow, `detail ${at}`), []);
      await dialogs.step("match", () => matchLines(page, flow, at), []);
      await dialogs.step("adjust", () => postLine(page, flow, "adjust", at), []);
      await dialogs.step("correct", () => postLine(page, flow, "correct", at), []);
      await dialogs.step("complete", () => completeAndReopen(page, flow, at), []);
      await dialogs.step("interpret", () => interpret(page, flow, at), []);
      await page.setViewportSize({ width: 390, height: 1000 });
      await dialogs.step("narrow", () => expectDetail(page, flow, `detail ${language} 390`), []);
      dialogs.close();
    });
  },
  60_000,
);
