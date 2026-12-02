// AI-02 AC11/AC12 (D851): the Ctrl+K command bar in real Chrome. Off: only the setup guide, input
// disabled, Esc returns focus. Demo: badge and examples; a candidate is bound to the company and
// month it was asked for; the journal example fills a new unsaved
// journal (leave guard asks, a reload drops the hand-off); invoice candidates stay read-only; saving
// goes through the normal save and preview with the dimensions left empty.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Dialog, Page } from "playwright";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { aiCommandLabels } from "../../../web/src/ai-command/ai-command-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-command", name, started);
const log = diagnostics("ai-command");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const text = aiCommandLabels.zh,
  status = aiStatusLabels.zh,
  examples = aiIntentDemoExamples.zh;
let off = "";
let demo = "";

async function serve(name: string) {
  const filename = join(harness.directory, `${name}.sqlite`);
  await seedIntentFile(filename);
  return await (await serveFile(harness.webRoot, servers, filename)).listen();
}

beforeAll(async () => {
  const started = performance.now();
  off = await serve("off");
  vi.stubEnv("AI_PROVIDER", "demo");
  demo = await serve("demo");
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const bar = (page: Page) => page.getByRole("dialog", { name: text.title, exact: true });
const prompt = (page: Page) => bar(page).getByLabel(text.prompt, { exact: true });

/** Opens the journals page with "New journal" focused, then the bar with Ctrl+K. */
async function openBar(page: Page, address: string, t: T) {
  await page.goto(`${address}/#/journals?company=DEFAULT`);
  const opener = button(page, t("journal.new"));
  await opener.focus();
  await page.keyboard.press("Control+K");
  await visible(bar(page));
  return opener;
}

/** Sends `example` for January 2026 and waits for the result section titled `title`. */
async function ask(page: Page, example: string, title: string) {
  await bar(page).getByLabel(text.month, { exact: true }).fill("2026-01");
  await button(bar(page), example).click();
  assert.equal(await prompt(page).inputValue(), example);
  await button(bar(page), `✦ ${status.send}`).click();
  const result = bar(page).getByRole("region", { name: title, exact: true });
  await visible(result);
  return result;
}

test("off: Ctrl+K shows only the setup guide with the input disabled; Esc returns focus", async () => {
  await runCase(zhRed("ai-command-off"), async (page, t) => {
    const opener = await openBar(page, off, t);
    await visible(bar(page).getByRole("link", { name: status.off, exact: true }));
    assert.equal(await prompt(page).isDisabled(), true);
    assert.equal(await bar(page).getByText(status.demo).count(), 0);
    assert.equal(await bar(page).getByText(`${text.examples}:`).count(), 0);
    await page.keyboard.press("Escape");
    await bar(page).waitFor({ state: "detached" });
    assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
  });
}, 60_000);

test("demo: invoice candidates are read-only and have no fill action", async () => {
  await runCase(zhRed("ai-command-invoices"), async (page, t) => {
    await openBar(page, demo, t);
    await visible(bar(page).getByText(status.demo).first());
    for (const [example, title] of [
      [examples[1], text.AP],
      [examples[2], text.AR],
    ] as const) {
      const result = await ask(page, example, title);
      await visible(result.getByText(text.invoiceLater));
      assert.equal(await result.getByRole("textbox").count(), 0);
      assert.equal(await button(result, text.fill).count(), 0);
    }
  });
}, 60_000);

test("demo: a candidate stays with its company; switching company or month discards it", async () => {
  await runCase(zhRed("ai-command-scope"), async (page, t) => {
    await openBar(page, demo, t);
    const select = bar(page).getByRole("combobox", { name: text.company });
    const month = bar(page).getByLabel(text.month, { exact: true });
    const fill = () => button(bar(page), text.fill);
    for (const [change, restore] of [
      [() => select.selectOption("B"), () => select.selectOption("DEFAULT")],
      [() => month.fill("2026-02"), () => month.fill("2026-01")],
    ] as const) {
      await ask(page, examples[0], text.journal);
      await change();
      assert.equal(await fill().count(), 0);
      await restore();
      assert.equal(await fill().count(), 0);
    }
    await button(await ask(page, examples[0], text.journal), text.fill).click();
    await bar(page).waitFor({ state: "detached" });
    await visible(page.getByText("✦ 这些内容由 AI 填写，请核对后保存"));
    assert.match(page.url(), /company=DEFAULT/u);
  });
}, 60_000);

test("demo: the journal example fills an unsaved journal; leave guard, reload and save", async () => {
  await runCase(zhRed("ai-command-journal"), async (page, t) => {
    const dialogs: string[] = [];
    let leave = (dialog: Dialog) => dialog.dismiss();
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.type());
      void leave(dialog);
    });
    await openBar(page, demo, t);
    const result = await ask(page, examples[0], text.journal);
    await button(result, text.fill).click();
    await bar(page).waitFor({ state: "detached" });
    const filled = page.getByText("✦ 这些内容由 AI 填写，请核对后保存");
    await visible(filled);
    assert.equal(
      await page.getByLabel(t("journal.date"), { exact: true }).inputValue(),
      "2026-01-01",
    );
    // The guard asks before an in-app link leaves the unsaved AI draft; dismissing stays.
    await page
      .getByRole("link", { name: t("master.title") })
      .first()
      .click();
    assert.deepEqual(dialogs, ["confirm"]);
    await visible(filled);
    // A reload (accepted at beforeunload) drops the in-memory hand-off.
    leave = (dialog) => dialog.accept();
    await page.reload();
    assert.ok(dialogs.includes("beforeunload"));
    await visible(button(page, t("journal.new")));
    assert.equal(await filled.count(), 0);
    // Fill again, then save through the normal save and preview.
    leave = (dialog) => dialog.dismiss();
    await page.keyboard.press("Control+K");
    await button(await ask(page, examples[0], text.journal), text.fill).click();
    await visible(filled);
    const [saved] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" && /\/api\/v1\/journals\/drafts$/u.test(request.url()),
      ),
      button(page, t("journal.save")).click(),
    ]);
    const { draft: body } = saved.postDataJSON() as {
      draft: { lines: { dimensions: object }[]; headerDimensions?: object };
    };
    assert.deepEqual(body.headerDimensions ?? {}, {});
    for (const line of body.lines) assert.deepEqual(line.dimensions, {});
    await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
    assert.equal(await filled.count(), 0);
    await button(page, t("journal.preview")).click();
    await visible(page.getByRole("dialog", { name: t("journal.previewTitle") }));
  });
}, 90_000);
