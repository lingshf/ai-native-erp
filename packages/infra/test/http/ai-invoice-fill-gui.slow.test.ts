// AI-03 AC1/AC2 (D853): an invoice candidate in the Ctrl+K command bar fills a new unsaved AP or
// AR invoice in real Chrome. The card has no editable field; "Fill an invoice (not saved)" goes to
// the invoice page of the asked company; the leave guard asks; a reload drops the "filled by AI"
// bar; posting goes through the normal preview and confirmation.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Dialog, Page } from "playwright";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import {
  ask,
  askTyped,
  bar,
  filledText,
  lockedText,
  openBar,
  status,
  text,
} from "../support/ai-command-gui.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { seedIntentFile, seedIntentUsd } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-invoice-fill", name, started);
const log = diagnostics("ai-invoice-fill");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const examples = aiIntentDemoExamples.zh;
let demo = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  const filename = join(harness.directory, "demo.sqlite");
  await seedIntentFile(filename);
  await seedIntentUsd(filename);
  demo = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** Records dialog types; accepts them while `seen.accept`, otherwise dismisses them. */
function recordDialogs(page: Page, accept = false) {
  const seen = { types: [] as string[], accept };
  page.on("dialog", (dialog: Dialog) => {
    seen.types.push(dialog.type());
    void (seen.accept ? dialog.accept() : dialog.dismiss());
  });
  return seen;
}

/** Previews and confirms the open invoice with its POST held; returns the release. */
async function postHeld(page: Page, t: T) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/api\/v1\/trade\/invoices$/u, async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await button(page, t("tinv.preview")).click();
  await visible(page.getByRole("region", { name: t("tinv.previewTitle") }));
  await Promise.all([
    page.waitForRequest(
      (request) => request.method() === "POST" && /invoices$/u.test(request.url()),
    ),
    button(page, t("tinv.confirm")).click(),
  ]);
  return release;
}

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });

/** Asks for `example` (or types `typed`) and fills the invoice from its read-only card. */
async function fillInvoice(page: Page, example: string, title: string, typed = false) {
  const result = await (typed ? askTyped : ask)(page, example, title);
  assert.equal(await result.getByRole("textbox").count(), 0);
  assert.equal(await button(result, text.fill).count(), 0);
  await button(result, text.fillInvoice).click();
  await bar(page).waitFor({ state: "detached" });
  await visible(page.getByText(filledText));
  assert.match(page.url(), /#\/trade-invoices\?company=DEFAULT/u);
}

/** Previews and posts the filled invoice; returns the posted command and pinned rate. */
async function post(page: Page, t: T, previewed = async () => {}) {
  await button(page, t("tinv.preview")).click();
  await visible(page.getByRole("region", { name: t("tinv.previewTitle") }));
  await previewed();
  const [posted] = await Promise.all([
    page.waitForRequest(
      (request) =>
        request.method() === "POST" && /\/api\/v1\/trade\/invoices$/u.test(request.url()),
    ),
    button(page, t("tinv.confirm")).click(),
  ]);
  await visible(page.getByText(t("tinv.posted"), { exact: false }));
  assert.equal(await page.getByText(filledText).count(), 0);
  type Posted = { command: { side: string; currency: string }; rate?: unknown };
  return posted.postDataJSON() as Posted;
}

test("demo: the AP example fills an unsaved invoice; leave guard, reload and post", async () => {
  await runCase(zhRed("ai-invoice-ap"), async (page, t) => {
    const seen = recordDialogs(page),
      dialogs = seen.types;
    await openBar(page, demo, t);
    await visible(bar(page).getByText(status.demo).first());
    await fillInvoice(page, examples[1], text.AP);
    assert.equal(await field(page, t("tinv.side")).inputValue(), "AP");
    assert.equal(await field(page, t("tinv.currency")).inputValue(), "CNY");
    // The guard asks before an in-app link leaves the unsaved AI invoice; dismissing stays.
    await page
      .getByRole("link", { name: t("master.title") })
      .first()
      .click();
    assert.deepEqual(dialogs, ["confirm"]);
    await visible(page.getByText(filledText));
    // A reload (accepted at beforeunload) drops the hand-off and its bar.
    seen.accept = true;
    await page.reload();
    assert.ok(dialogs.includes("beforeunload"));
    await visible(button(page, t("tinv.preview")));
    assert.equal(await page.getByText(filledText).count(), 0);
    // Fill again (replacing the restored draft asks first), then post.
    const asked = dialogs.length;
    await page.keyboard.press("Control+K");
    await fillInvoice(page, examples[1], text.AP);
    assert.deepEqual(dialogs.slice(asked), ["confirm"]);
    assert.equal((await post(page, t)).command.side, "AP");
  });
}, 90_000);

test("demo: the AR example fills an AR invoice in the base currency and posts it", async () => {
  await runCase(zhRed("ai-invoice-ar"), async (page, t) => {
    await openBar(page, demo, t);
    await fillInvoice(page, examples[2], text.AR);
    assert.equal(await field(page, t("tinv.side")).inputValue(), "AR");
    const { command } = await post(page, t);
    assert.equal(command.side, "AR");
    assert.equal(command.currency, "CNY");
  });
}, 90_000);

test("demo: a typed USD purchase fills a USD invoice; preview pins the rate and posts it", async () => {
  await runCase(zhRed("ai-invoice-usd"), async (page, t) => {
    await openBar(page, demo, t);
    await fillInvoice(page, "向供应商赊购 10 件，单价 20 美元", text.AP, true);
    assert.equal(await field(page, t("tinv.currency")).inputValue(), "USD");
    const { command, rate } = await post(page, t, () =>
      visible(page.getByText(/2026-01-01 v1/u).first()),
    );
    assert.equal(command.currency, "USD");
    assert.deepEqual(rate, { validFrom: "2026-01-01", version: 1 });
  });
}, 90_000);

// Review of #602: "Fill an invoice" is a router push, so the command bar asks the current page's
// guard before it writes a hand-off or navigates (D853).
test("demo: filling an invoice from a dirty AI journal asks first; decline stays, accept fills", async () => {
  await runCase(zhRed("ai-invoice-leave"), async (page, t) => {
    const seen = recordDialogs(page),
      dialogs = seen.types;
    await openBar(page, demo, t);
    await button(await ask(page, examples[0], text.journal), text.fill).click();
    await visible(page.getByText(filledText));
    const date = page.getByLabel(t("journal.date"), { exact: true });
    await date.fill("2026-01-05");
    await page.keyboard.press("Control+K");
    await button(await ask(page, examples[1], text.AP), text.fillInvoice).click();
    await bar(page).waitFor({ state: "detached" });
    assert.deepEqual(dialogs, ["confirm"]);
    assert.match(page.url(), /#\/journals\?company=DEFAULT$/u);
    await visible(page.getByText(filledText));
    assert.equal(await date.inputValue(), "2026-01-05");
    seen.accept = true;
    await page.keyboard.press("Control+K");
    await fillInvoice(page, examples[1], text.AP);
    assert.deepEqual(dialogs, ["confirm", "confirm"]);
    assert.equal(await field(page, t("tinv.side")).inputValue(), "AP");
  });
}, 90_000);

test("demo: while an invoice posts, filling a journal neither asks, leaves nor hands off", async () => {
  await runCase(zhRed("ai-invoice-busy"), async (page, t) => {
    const seen = recordDialogs(page, true),
      dialogs = seen.types;
    await openBar(page, demo, t);
    await fillInvoice(page, examples[1], text.AP);
    const release = await postHeld(page, t);
    await page.keyboard.press("Control+K");
    await button(await ask(page, examples[0], text.journal), text.fill).click();
    await bar(page).waitFor({ state: "detached" });
    assert.deepEqual(dialogs, []);
    assert.match(page.url(), /#\/trade-invoices\?company=DEFAULT/u);
    release();
    await visible(page.getByText(t("tinv.posted"), { exact: false }));
    // No journal hand-off was left behind: the journals page opens without the AI bar.
    await page
      .getByRole("link", { name: t("journal.title"), exact: true })
      .first()
      .click();
    await visible(button(page, t("journal.new")));
    assert.equal(await page.getByText(filledText).count(), 0);
  });
}, 90_000);

// Review of #602 @ 77cc016: the open editor of the same page and company takes the hand-off in
// place, so the address (filters included) and history stay; decline and busy change nothing.
test("demo: on a filtered invoice page, filling stays in place; decline and busy keep it", async () => {
  await runCase(zhRed("ai-invoice-in-place"), async (page, t) => {
    const seen = recordDialogs(page, true);
    const address = `${demo}/#/trade-invoices?company=DEFAULT&side=AP`;
    await page.goto(address);
    const depth = await page.evaluate(() => history.length);
    const fillHere = async () => {
      await page.keyboard.press("Control+K");
      await button(await ask(page, examples[1], text.AP), text.fillInvoice).click();
      await bar(page).waitFor({ state: "detached" });
      assert.equal(page.url(), address);
      assert.equal(await page.evaluate(() => history.length), depth);
    };
    await fillHere();
    await visible(page.getByText(filledText));
    const external = field(page, t("tinv.externalInvoice"));
    await external.fill("KEEP-1");
    const asked = seen.types.length;
    seen.accept = false;
    await fillHere();
    assert.deepEqual(seen.types.slice(asked), ["confirm"]);
    assert.equal(await external.inputValue(), "KEEP-1");
    seen.accept = true;
    await fillHere();
    assert.deepEqual(seen.types.slice(asked), ["confirm", "confirm"]);
    assert.notEqual(await external.inputValue(), "KEEP-1");
    const release = await postHeld(page, t);
    await fillHere();
    await visible(page.getByText(lockedText));
    assert.deepEqual(seen.types.slice(asked), ["confirm", "confirm"]);
    release();
    await visible(page.getByText(t("tinv.posted"), { exact: false }));
  });
}, 90_000);
