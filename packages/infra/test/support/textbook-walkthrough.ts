// FAMA-10 (D891): shared steps of textbook-walkthrough-{fa,ma}-gui.slow.test.ts — generating the sample
// companies once, the zero-write guard, independent number formatting and the ✦ panel checks.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import type { TextbookFigure } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, type CaseOptions, runCase, type Theme, visible } from "./business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "./company-db-snapshot.ts";

export type SampleId = "FA-1" | "FA-2" | "FA-3" | "MA-3" | "MA-4" | "FA-37";
/** The company generated for each sample, read from the success notice. */
export type Hosts = Readonly<Record<SampleId, string>>;
export type WriteGuard = ReturnType<typeof guardWrites>;

const decimal = /^(-?)(\d+)(?:\.(\d+))?$/u;
const grouping = new Intl.NumberFormat("en-US");

/**
 * `value` as the pages show money: rounded half away from zero to cents, thousands separators and
 * a true minus sign (D886 ②), computed independently. D1228: exact on the decimal string, since
 * `Number` loses cents beyond 2^53 (FA-30 w1); anything but a plain decimal throws.
 */
export function money(value: string): string {
  const match = decimal.exec(value);
  if (!match) throw new Error(`money: not a decimal: ${JSON.stringify(value)}`);
  const [, sign = "", integer = "", fraction = ""] = match;
  const digits = fraction.padEnd(3, "0");
  const roundsUp = (digits[2] ?? "0") >= "5";
  const cents = BigInt(`${integer}${digits.slice(0, 2)}`) + (roundsUp ? 1n : 0n);
  const units = grouping.format(cents / 100n);
  const hundredths = String(cents % 100n).padStart(2, "0");
  return `${sign ? "\u2212" : ""}${units}.${hundredths}`;
}

/** The value of `key` among a sample's hand-calculated figures. */
export function figure(figures: readonly TextbookFigure[], key: string): string {
  const found = figures.find((item) => item.key === key);
  if (!found) throw new Error(`no figure ${key}`);
  return found.value;
}

/** All-table hash plus PRAGMA data_version read on a connection of its own (D859). */
export function guardWrites(filename: string) {
  const commits = watchCommits(filename);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  return {
    state,
    /** Runs `work` and fails unless the database is exactly as before. */
    async unchanged<R>(name: string, work: () => Promise<R>): Promise<R> {
      const before = state();
      const result = await work();
      assert.deepEqual(state(), before, `${name} must not write`);
      return result;
    },
    close: () => commits.close(),
  };
}

/** Clicks "generate" once; the database must change (the positive control) and the hosts parse. */
export async function generateSamples(options: CaseOptions, address: string, filename: string) {
  const guard = guardWrites(filename);
  let hosts: Hosts | undefined;
  try {
    await runCase(options, async (page) => {
      await page.goto(`${address}/#/companies`);
      const before = guard.state();
      await button(page, companyZh["tb.generate"]).click();
      const [prefix = ""] = companyZh["tb.generated"].split("{list}");
      const notice = page.getByRole("status").filter({ hasText: prefix });
      await visible(notice);
      hosts = parseHosts((await notice.textContent()) ?? "");
      const after = guard.state();
      assert.notEqual(after.hash, before.hash, "generation changes the tables");
      assert.notEqual(after.commits, before.commits, "generation commits");
    });
  } finally {
    guard.close();
  }
  if (!hosts) throw new Error("generation did not finish");
  return hosts;
}

/** "TB01（FA-1、FA-3、MA-4、FA-4）、TB02（FA-2）…" → { "FA-1": "TB01", … }. */
export function parseHosts(notice: string): Hosts {
  const hosts: Partial<Record<string, string>> = {};
  for (const [, code = "", samples = ""] of notice.matchAll(/([A-Z0-9]+)（([^）]+)）/gu))
    for (const id of samples.split("、")) hosts[id] = code;
  for (const id of ["FA-1", "FA-2", "FA-3", "MA-3", "MA-4", "FA-4", "FA-37"])
    assert.ok(hosts[id], `the notice names the company of ${id}: ${notice}`);
  return hosts as Hosts;
}

/** Overrides runCase's preferences (teaching off) before the first page load. */
export async function teachingOn(page: Page, language: Language, theme: Theme) {
  await page.addInitScript(
    (preferences) =>
      localStorage.setItem("erp.workspace.preferences.v1", JSON.stringify(preferences)),
    { language, theme, teaching: true },
  );
}

export async function expectTheme(page: Page, theme: Theme) {
  assert.equal(await page.locator(".workspace").getAttribute("data-theme"), theme);
}

export const interpretPanel = (page: Page, language: Language) =>
  page.getByRole("complementary", { name: interpretLabels[language].title, exact: true });
export const demoSend = (panel: Locator, language: Language) =>
  button(panel, `✦ ${interpretLabels[language].demoSend}`);

const answerStart = { zh: /^演示解读/u, en: /^Demo interpretation/u };
const principles = { zh: /会计原理/u, en: /accounting principles/iu };

/**
 * Waits for the demo answer in the open panel, then checks it quotes every one of `quotes` and
 * has the "accounting principles" part exactly when teaching is on.
 */
export async function expectAnswer(
  panel: Locator,
  language: Language,
  quotes: readonly string[],
  teaching: boolean,
) {
  const answer = panel.getByRole("article");
  await visible(answer.getByText(answerStart[language]).first());
  const text = (await answer.textContent()) ?? "";
  for (const quote of quotes)
    assert.ok(text.includes(quote), `the answer quotes ${quote}: ${text}`);
  const shown = principles[language].test((await panel.textContent()) ?? "");
  assert.equal(shown, teaching, `accounting principles shown: ${shown}`);
}

/** Opens the ✦ panel with the mouse, runs the demo and checks the answer; nothing is written. */
export async function interpretByMouse(
  page: Page,
  guard: WriteGuard,
  opener: Locator,
  expected: { language: Language; quotes: readonly string[]; teaching: boolean },
) {
  await guard.unchanged(`interpreting ${expected.quotes.join(" ")}`, async () => {
    await opener.click();
    const panel = interpretPanel(page, expected.language);
    await demoSend(panel, expected.language).click();
    await expectAnswer(panel, expected.language, expected.quotes, expected.teaching);
  });
}
