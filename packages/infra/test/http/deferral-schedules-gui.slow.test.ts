// FG32-A (D1197 AC10): in real Chrome by keyboard alone, from the sidebar: [New schedule] →
// [Preview] with no method picked (the `method` issue beside it) → pick monthly-even → [Preview] →
// [Confirm] → post 2026-01 and 2026-02 through the entry layer → reverse 2026-02 → post it again →
// ✦ on the schedule (demo). zh/red with teaching on at 1440 px (detail read again at 390 px),
// en/green with it off and every step at 390 px; each step asserts no sideways overflow. No browser
// dialog may open (R3).
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { deferralText } from "../../../web/src/deferral/deferral-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import {
  type DeferralSourceIds,
  deferralAccounts,
  seedDeferralSchedules,
} from "../support/deferral-schedule-seed.ts";
import { expectTheme, teachingOn } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, tabTo, type, typeDate } from "../support/trade-gui/keyboard.ts";

const phase: Phase = (name, started) => guiPhase("deferral-schedules", name, started);
const log = diagnostics("deferral-schedules");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
let sources: DeferralSourceIds | null = null;

type Case = {
  language: Language;
  theme: Theme;
  teaching: boolean;
  company: "A" | "B";
  width: number;
};
/** Each case works in its own company, so both start from an untouched prepaid source. */
const cases: readonly Case[] = [
  { language: "zh", theme: "red", teaching: true, company: "A", width: 1440 },
  { language: "en", theme: "green", teaching: false, company: "B", width: 390 },
];
const name = ({ language }: Case) => `GUI rent ${language}`;

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "deferral-schedules.sqlite");
  vi.stubEnv("AI_PROVIDER", "demo");
  let id = 0;
  const nextId = () => `00000000-0000-4000-8000-${String(++id).padStart(12, "0")}`;
  sources = await seedDeferralSchedules(filename, { today: "2026-01-05", nextId });
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/**
 * Picks the first radio of a group with nothing checked (OQ-08: no default). Shift+Tab into such a
 * group stops on its last radio, so arrive forward, where the first one takes focus, and press Space.
 */
async function pickFirst(page: Page, radio: Locator) {
  await tabTo(page, radio, "Tab");
  await page.keyboard.press("Space");
  expect(await radio.isChecked()).toBe(true);
}

/** The fields by keys; the method is left unpicked for the first preview. */
async function fillForm(page: Page, flow: Case) {
  const t = deferralText(flow.language);
  const nav = page.getByRole("navigation", { name: label(flow.language, "shell.navigation") });
  await activate(
    page,
    nav.getByRole("link", { name: label(flow.language, "shell.deferralSchedules") }),
  );
  await activate(page, page.getByRole("link", { name: t("deferral.new"), exact: true }));
  await pickFirst(page, page.getByRole("radio", { name: t("deferral.kind.prepaid") }));
  await type(page, page.locator("#deferral-name"), name(flow));
  await type(page, page.locator("#deferral-amount"), "1200.00");
  await typeDate(page, page.locator("#deferral-startDate"), "2026-01-01");
  await typeDate(page, page.locator("#deferral-endDate"), "2026-03-31");
  await type(page, page.locator("#deferral-balanceAccount"), deferralAccounts.prepaid);
  await type(page, page.locator("#deferral-plAccount"), deferralAccounts.expense);
  const source = sources?.[flow.company].prepaid ?? "";
  await type(page, page.locator("#deferral-sourceJournalId"), source);
}

/** [Preview] refuses the missing method beside it; monthly-even previews three periods; [Confirm]. */
async function createSchedule(page: Page, flow: Case, at: string) {
  const t = deferralText(flow.language);
  await fillForm(page, flow);
  await activate(page, button(page, t("deferral.preview")));
  await page.getByText(t("deferral.error.method")).waitFor();
  await expectNoOverflow(page, `method issue ${at}`);
  await pickFirst(page, page.getByRole("radio", { name: t("deferral.method.monthly") }));
  await activate(page, button(page, t("deferral.preview")));
  const periods = page.getByRole("table", { name: t("deferral.periods"), exact: true });
  await expect.poll(() => periods.locator("tbody tr").count()).toBe(3);
  const comparison = page.getByRole("table", { name: t("deferral.comparison.title") });
  expect(await comparison.count()).toBe(flow.teaching ? 1 : 0);
  await expectNoOverflow(page, `preview ${at}`);
  await activate(page, button(page, t("deferral.confirm")));
  await page.getByRole("heading", { name: name(flow) }).waitFor();
}

/** [Post] or [Reverse] on `period`: the entry layer shows its two lines, then confirms. */
async function entry(page: Page, flow: Case, action: "post" | "reverse", period: string) {
  const t = deferralText(flow.language);
  const periods = page.getByRole("table", { name: t("deferral.periods"), exact: true });
  const row = periods.getByRole("row").filter({ hasText: period });
  await activate(page, button(row, t(`deferral.${action}`)));
  const dialog = page.getByRole("dialog");
  const lines = dialog.getByRole("table", { name: t("deferral.entry.lines") });
  await expect.poll(() => lines.locator("tbody tr").count()).toBe(2);
  await expectNoOverflow(page, `${action} ${period} ${flow.language} ${flow.width}`);
  const confirm =
    action === "post" ? "deferral.entry.confirmPost" : "deferral.entry.confirmReverse";
  await activate(page, button(dialog, t(confirm)));
  await dialog.waitFor({ state: "detached" });
  const state = action === "post" ? "deferral.state.posted" : "deferral.state.reversedToPost";
  await row.getByText(t(state)).waitFor();
}

/** Two periods posted, the latest reversed and posted again: 2026-03 is next. */
async function postPeriods(page: Page, flow: Case, at: string) {
  const t = deferralText(flow.language);
  await entry(page, flow, "post", "2026-01");
  await entry(page, flow, "post", "2026-02");
  await entry(page, flow, "reverse", "2026-02");
  await entry(page, flow, "post", "2026-02");
  await page.getByText(t("deferral.progress.next", { period: "2026-03" })).waitFor();
  await tabTo(page, button(page, t("deferral.post")));
  await expectNoOverflow(page, `posted ${at}`);
}

/** ✦ on the schedule sends its `deferralSchedule` scope and shows the demo answer; Esc closes it. */
async function interpret(page: Page, { language }: Case, at: string) {
  const labels = interpretLabels[language];
  await activate(page, button(page, `✦ ${deferralText(language)("deferral.interpret")}`));
  const aside = page.getByRole("complementary", { name: labels.title, exact: true });
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    activate(page, button(aside, `✦ ${labels.demoSend}`)),
  ]);
  expect(sent.postDataJSON()).toMatchObject({ scope: { kind: "deferralSchedule" } });
  await aside.getByRole("article").waitFor();
  await expectNoOverflow(page, `interpret ${at}`);
  await page.keyboard.press("Escape");
  await aside.waitFor({ state: "hidden" });
}

test.each(cases)(
  "$language/$theme, teaching $teaching: create (method refused once), post two, reverse, post again",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `deferral-schedules-${language}` }, async (page) => {
      const dialogs = watchDialogs(page);
      await dialogs.step("open", async () => {
        if (flow.teaching) await teachingOn(page, language, theme);
        await page.goto(`${address}/#/?company=${flow.company}`);
        await expectTheme(page, theme);
        await page.setViewportSize({ width: flow.width, height: 1000 });
      }, []);
      const at = `${language} ${flow.width}`;
      await dialogs.step("create", () => createSchedule(page, flow, at), []);
      await dialogs.step("post", () => postPeriods(page, flow, at), []);
      await dialogs.step("interpret", () => interpret(page, flow, at), []);
      await page.setViewportSize({ width: 390, height: 1000 });
      await expectNoOverflow(page, `detail ${language} 390`);
      dialogs.close();
    });
  },
  60_000,
);
