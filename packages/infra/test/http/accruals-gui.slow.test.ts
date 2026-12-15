// FG32-B (D1208, D1209) AC10: in real Chrome by keyboard alone, from the sidebar's deferral
// schedules → the accruals tab → [New accrual] → [Preview] with no type picked (the `kind` issue
// beside it) → pick expense → [Preview] (A and R, 2026-02 open) → [Confirm] → detail. Then a
// December accrual (2027-01 not created yet): its R waits, the list says one awaits reversal, and
// its detail voids it by [Void] → [Confirm]. zh/red with teaching on at 1440 px, en/green with it
// off at 390 px; each step asserts no sideways overflow. No browser dialog may open (R3).
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { accrualText } from "../../../web/src/deferral/accruals/accrual-labels.ts";
import { deferralTabText } from "../../../web/src/deferral/accruals/deferral-tabs.tsx";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { accrualAccounts, addAccrualCompany } from "../support/accrual-seed.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { expectTheme, teachingOn } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, tabTo, type } from "../support/trade-gui/keyboard.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";

const phase: Phase = (name, started) => guiPhase("accruals", name, started);
const log = diagnostics("accruals");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

type Case = {
  language: Language;
  theme: Theme;
  teaching: boolean;
  company: "A" | "B";
  width: number;
};
/** Each case works in its own company, so its list starts empty. */
const cases: readonly Case[] = [
  { language: "zh", theme: "red", teaching: true, company: "A", width: 1440 },
  { language: "en", theme: "green", teaching: false, company: "B", width: 390 },
];

/** Both companies: twelve open months of 2026 (2027-01 not created), the accrual accounts. */
async function seed(filename: string) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  const nextId = idCounter(1);
  try {
    for (const company of ["A", "B"]) await addAccrualCompany(store, company, 2026, nextId);
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "accruals.sqlite");
  await seed(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  await closeAll(undefined, servers);
});

/** Sidebar → deferral schedules → the accruals tab. */
async function openAccruals(page: Page, { language }: Case) {
  const nav = page.getByRole("navigation", { name: label(language, "shell.navigation") });
  await activate(page, nav.getByRole("link", { name: label(language, "shell.deferralSchedules") }));
  const tabs = page.getByRole("navigation", { name: deferralTabText[language].nav });
  await activate(page, tabs.getByRole("link", { name: deferralTabText[language].accruals }));
  await page.getByRole("heading", { name: accrualText(language)("accrual.list") }).waitFor();
}

/** [New accrual] and every text field by keys; the type stays unpicked. */
async function fillForm(page: Page, flow: Case, name: string, period: string) {
  const t = accrualText(flow.language);
  await activate(page, page.getByRole("link", { name: t("accrual.new"), exact: true }));
  await type(page, page.locator("#accrual-name"), name);
  await type(page, page.locator("#accrual-basis"), "Meter reading");
  await type(page, page.locator("#accrual-amount"), "1200.00");
  await type(page, page.locator("#accrual-period"), period);
  await type(page, page.locator("#accrual-balanceAccount"), accrualAccounts.accruedExpenses);
  await type(page, page.locator("#accrual-plAccount"), accrualAccounts.electricity);
}

/** The type group has nothing checked, so arrive forward (its first radio, expense) and Space. */
async function pickExpense(page: Page, { language }: Case) {
  const expense = page.getByRole("radio", { name: accrualText(language)("accrual.kind.expense") });
  await tabTo(page, expense, "Tab");
  await page.keyboard.press("Space");
  expect(await expense.isChecked()).toBe(true);
}

/** January: [Preview] refuses the missing type, then A and R; teaching adds the two periods. */
async function createPaired(page: Page, flow: Case, at: string) {
  const t = accrualText(flow.language);
  await fillForm(page, flow, "Electricity January", "2026-01");
  await activate(page, button(page, t("accrual.preview")));
  await page.getByText(t("accrual.error.kind")).waitFor();
  await expectNoOverflow(page, `kind issue ${at}`);
  await pickExpense(page, flow);
  await activate(page, button(page, t("accrual.preview")));
  await page.getByRole("table", { name: t("accrual.reversalEntry") }).waitFor();
  const impact = page.getByRole("table", { name: t("accrual.impact.title") });
  expect(await impact.count()).toBe(flow.teaching ? 1 : 0);
  await expectNoOverflow(page, `preview ${at}`);
  await activate(page, button(page, t("accrual.confirm")));
  await page.getByRole("heading", { name: "Electricity January" }).waitFor();
  await activate(page, page.getByRole("link", { name: t("accrual.back") }));
}

/** December: R waits for 2027-01; the list counts it; its detail voids it. */
async function createPendingAndVoid(page: Page, flow: Case, at: string) {
  const t = accrualText(flow.language);
  await fillForm(page, flow, "Electricity December", "2026-12");
  await pickExpense(page, flow);
  await activate(page, button(page, t("accrual.preview")));
  await page.getByText(t("accrual.reversalLater", { date: "2027-01-01" })).waitFor();
  await activate(page, button(page, t("accrual.confirm")));
  await page.getByRole("heading", { name: "Electricity December" }).waitFor();
  await activate(page, page.getByRole("link", { name: t("accrual.back") }));
  await page.getByText(t("accrual.pendingCount", { count: 1 })).waitFor();
  const row = page.getByRole("row").filter({ hasText: "Electricity December" });
  await row.getByText(t("accrual.status.pending")).waitFor();
  await expectNoOverflow(page, `list ${at}`);
  await activate(page, row.getByRole("link", { name: "Electricity December" }));
  await activate(page, button(page, t("accrual.void")));
  await page.getByRole("table", { name: t("accrual.voidEntry") }).waitFor();
  await expectNoOverflow(page, `void ${at}`);
  await activate(page, button(page, t("accrual.confirm")));
  await page.getByText(t("accrual.status.voided")).waitFor();
}

test.each(cases)(
  "$language/$theme, teaching $teaching: create (type refused once), then a December one voided",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `accruals-${language}` }, async (page) => {
      const dialogs = watchDialogs(page);
      await dialogs.step("open", async () => {
        if (flow.teaching) await teachingOn(page, language, theme);
        await page.goto(`${address}/#/?company=${flow.company}`);
        await expectTheme(page, theme);
        await page.setViewportSize({ width: flow.width, height: 1000 });
        await openAccruals(page, flow);
      }, []);
      const at = `${language} ${flow.width}`;
      await dialogs.step("paired", () => createPaired(page, flow, at), []);
      await dialogs.step("pending", () => createPendingAndVoid(page, flow, at), []);
      dialogs.close();
    });
  },
  60_000,
);
