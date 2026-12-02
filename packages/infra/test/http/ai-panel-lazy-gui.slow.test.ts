// AI-LAZY AC3–AC6 (D855): the journal page's AI panel loads lazily in a production build in real
// Chrome. While its chunk is held the frame keeps its place (nothing moves when it arrives); a failed
// chunk shows [Retry], which requests it again without leaving the page or losing unsaved input; the
// command bar fills a journal without waiting for the panel.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page, Route } from "playwright";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { ask, bar, filledText, openBar, status, text } from "../support/ai-command-gui.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-panel-lazy", name, started);
const log = diagnostics("ai-panel-lazy");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const panelChunk = /\/assets\/AiPanel-[^/?]+\.js(\?.*)?$/u;
const failedText = "AI 面板加载失败";
let demo = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  const filename = join(harness.directory, "demo.sqlite");
  await seedIntentFile(filename);
  demo = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const panel = (page: Page, t: T) => page.getByRole("region", { name: t("ai.title"), exact: true });
const loaded = (page: Page, t: T) => visible(page.getByLabel(t("ai.prompt"), { exact: true }));

/** Opens a new journal on the journals page; its panel mounts (and its chunk is asked for) at once. */
async function openNewJournal(page: Page, t: T) {
  await page.goto(`${demo}/#/journals?company=DEFAULT`);
  await button(page, t("journal.new")).click();
  await visible(page.locator(".jv-editor"));
}

/** Tops of the editor and the list, and the panel frame's height. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
    return {
      editor: box(".jv-editor")?.top,
      list: box(".jv-list")?.top,
      panel: box(".journals .ai-panel")?.height,
    };
  });

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const)
  test(`AC4 ${width}×${height}: the placeholder holds the panel's place; nothing moves`, async () => {
    await runCase(zhRed(`ai-panel-lazy-shift-${width}`), async (page, t) => {
      await page.setViewportSize({ width, height });
      await page.route(panelChunk, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        await route.continue();
      });
      await openNewJournal(page, t);
      await visible(panel(page, t).getByRole("status").getByText(t("master.loading")));
      const before = await layout(page);
      await loaded(page, t);
      await visible(panel(page, t).getByText(status.demo));
      const after = await layout(page);
      for (const key of ["editor", "list", "panel"] as const) {
        assert.ok(before[key] !== undefined && after[key] !== undefined, key);
        assert.ok(
          Math.abs(before[key] - after[key]) <= 1,
          `${key}: ${before[key]} → ${after[key]}`,
        );
      }
    });
  }, 60_000);

/** Fails the first request for the panel chunk and lets the later ones through; counts them. */
async function failFirstPanelRequest(page: Page) {
  const requests: string[] = [];
  await page.route(panelChunk, (route: Route) => {
    requests.push(route.request().url());
    return requests.length === 1 ? route.abort() : route.continue();
  });
  return requests;
}

/** The memo and both lines' account, debit and credit as the editor shows them. */
async function journalInput(page: Page, t: T) {
  const fields = [t("journal.memo")];
  for (const line of [1, 2])
    for (const key of ["journal.account", "journal.debit", "journal.credit"] as const)
      fields.push(`${t("journal.line")} ${line} ${t(key)}`);
  return Promise.all(
    fields.map(async (name) => [name, await page.getByLabel(name, { exact: true }).inputValue()]),
  );
}

async function typeJournal(page: Page, t: T) {
  const line = (n: number, key: "journal.account" | "journal.debit" | "journal.credit") =>
    page.getByLabel(`${t("journal.line")} ${n} ${t(key)}`, { exact: true });
  await page.getByLabel(t("journal.memo"), { exact: true }).fill("Unsaved before retry");
  await line(1, "journal.account").fill("1000");
  await line(1, "journal.debit").fill("12.50");
  await line(2, "journal.account").fill("4000");
  await line(2, "journal.credit").fill("12.50");
}

test("AC5/AC6: a failed panel chunk is requested again by [Retry]; input and page stay", async () => {
  await runCase(zhRed("ai-panel-lazy-retry"), async (page, t) => {
    const requests = await failFirstPanelRequest(page);
    await openNewJournal(page, t);
    const failure = panel(page, t).getByRole("alert");
    await visible(failure.getByText(failedText));
    assert.equal(requests.length, 1);
    await typeJournal(page, t);
    const typed = await journalInput(page, t);
    await page.evaluate(() => Object.assign(window, { aiLazyMarker: "kept" }));
    const address = page.url();
    await button(failure, t("master.retry")).focus();
    const [response] = await Promise.all([
      page.waitForResponse(panelChunk),
      page.keyboard.press("Enter"),
    ]);
    assert.equal(response.ok(), true);
    await loaded(page, t);
    assert.equal(requests.length, 2);
    assert.deepEqual(await journalInput(page, t), typed);
    assert.equal(await page.evaluate(() => Reflect.get(window, "aiLazyMarker")), "kept");
    assert.equal(page.url(), address);
    // AC6: the loaded panel's controls are reached by Tab in document order.
    await panel(page, t).getByRole("combobox").focus();
    await page.keyboard.press("Tab");
    const focused = page.getByLabel(t("ai.prompt"), { exact: true });
    assert.equal(await focused.evaluate((element) => element === document.activeElement), true);
  });
}, 60_000);

test("AC3/AC6: the command bar fills a journal while the panel chunk is still held", async () => {
  await runCase(zhRed("ai-panel-lazy-fill"), async (page, t) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(panelChunk, async (route) => {
      await held;
      await route.continue();
    });
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.type());
      void dialog.dismiss();
    });
    await openBar(page, demo, t);
    await button(await ask(page, aiIntentDemoExamples.zh[0], text.journal), text.fill).click();
    await bar(page).waitFor({ state: "detached" });
    await visible(page.getByText(filledText));
    await visible(panel(page, t).getByRole("status").getByText(t("master.loading")));
    assert.equal(
      await page.getByLabel(t("journal.date"), { exact: true }).inputValue(),
      "2026-01-01",
    );
    await page
      .getByRole("link", { name: t("master.title") })
      .first()
      .click();
    assert.deepEqual(dialogs, ["confirm"]);
    await visible(page.getByText(filledText));
    release();
    await loaded(page, t);
  });
}, 60_000);
