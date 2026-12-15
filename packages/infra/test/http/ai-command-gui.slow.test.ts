// AI-02 AC11/AC12 (D851): the Ctrl+K command bar in real Chrome. Off: the setup guide, and the
// prompt still opens pages by name (NAV-01e, D1218 e7/e8). Demo: badge and examples; a candidate is bound to the company and
// month it was asked for (FAMA-02c, D842: the bar shows the workspace company read-only, and a
// switch under an open bar says "候选属于另一家公司"); the journal example fills a new unsaved
// journal (leave guard asks, a reload drops the hand-off); saving goes through the normal save and
// preview with the dimensions left empty. AI-03 invoice fills: ai-invoice-fill-gui.slow.test.ts.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Dialog } from "playwright";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { aiCommandLabels } from "../../../web/src/ai-command/ai-command-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { ask, bar, filledText, openBar, prompt, status, text } from "../support/ai-command-gui.ts";
import {
  accountsLink,
  button,
  type Phase,
  runCase,
  visible,
} from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-command", name, started);
const log = diagnostics("ai-command");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const examples = aiIntentDemoExamples.zh;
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

test("off: Ctrl+K, a page name, ↓ and Enter open the page; the setup guide stays (NAV-01e e8)", async () => {
  await runCase(zhRed("ai-command-off"), async (page, t) => {
    await openBar(page, off, t);
    await visible(bar(page).getByRole("link", { name: status.off, exact: true }));
    assert.equal(await bar(page).getByText(status.demo).count(), 0);
    assert.equal(await bar(page).getByText(`${text.examples}:`).count(), 0);
    await prompt(page).fill("银行");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await bar(page).waitFor({ state: "detached" });
    await page.waitForURL(/#\/bank-statements\?company=DEFAULT$/u);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "workspace-main");
  });
}, 60_000);

test("off, en, green, 390 px: the hint, the guide and long page names fit the bar (NAV-01e e7)", async () => {
  const options = { ...zhRed("ai-command-off-narrow"), language: "en", theme: "green" } as const;
  await runCase(options, async (page) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${off}/#/journals?company=DEFAULT`);
    await page.keyboard.press("Control+K");
    const dialog = page.getByRole("dialog", { name: aiCommandLabels.en.title, exact: true });
    await visible(dialog.getByText(aiCommandLabels.en.offJump));
    await visible(dialog.getByRole("link", { name: aiStatusLabels.en.off, exact: true }));
    await dialog.getByLabel(aiCommandLabels.en.prompt, { exact: true }).fill("report");
    await visible(dialog.getByRole("region", { name: aiCommandLabels.en.pages, exact: true }));
    const box = await dialog.evaluate((element) => ({
      right: element.getBoundingClientRect().right,
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    assert.ok(box.right <= 390 && box.scroll <= box.client, JSON.stringify(box));
  });
}, 60_000);

test("demo: a candidate stays with its company; switching company or month discards it", async () => {
  await runCase(zhRed("ai-command-scope"), async (page, t) => {
    await openBar(page, demo, t);
    // The company follows the address (as Back or Forward would change it) and is not a choice here.
    assert.equal(await bar(page).getByRole("combobox").count(), 0);
    await visible(bar(page).getByText(`${text.company}DEFAULT`));
    const goTo = (code: string) =>
      page.evaluate((value) => {
        location.hash = `#/journals?company=${value}`;
      }, code);
    const month = bar(page).getByLabel(text.month, { exact: true });
    const fill = () => button(bar(page), text.fill);
    const switches = [
      { change: () => goTo("B"), restore: () => goTo("DEFAULT"), notice: true },
      { change: () => month.fill("2026-02"), restore: () => month.fill("2026-01"), notice: false },
    ];
    for (const { change, restore, notice } of switches) {
      await ask(page, examples[0], text.journal);
      await change();
      await fill().waitFor({ state: "detached" });
      if (notice) await visible(bar(page).getByText(text.foreign));
      await restore();
      assert.equal(await fill().count(), 0);
    }
    await button(await ask(page, examples[0], text.journal), text.fill).click();
    await bar(page).waitFor({ state: "detached" });
    await visible(page.getByText(filledText));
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
    const filled = page.getByText(filledText);
    await visible(filled);
    assert.equal(
      await page.getByLabel(t("journal.date"), { exact: true }).inputValue(),
      "2026-01-01",
    );
    // The guard asks before an in-app link leaves the unsaved AI draft; dismissing stays.
    await (await accountsLink(page, t)).click();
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
