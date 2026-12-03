// AI-07 (D865) AC5/AC9: on the production server (executorAiReads over the Worker), an order or quote
// candidate in the Ctrl+K command bar fills a new unsaved order or quote: party, product, quantity,
// unit price and tax code come from the candidate's previewCommand, the number stays empty (the
// preview-only id is dropped) and the leave guard asks. Nothing is written until the user saves:
// the all-table hash and PRAGMA data_version on a separately held connection stay equal through the
// fill, then a manual order save changes both (positive control).
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Dialog, Page } from "playwright";
import { askTyped, bar, filledText, openBar, text } from "../support/ai-command-gui.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { orderLabel } from "../../../web/src/ui/trade-order-labels.ts";
import { quoteLabel } from "../../../web/src/ui/trade-quote-labels.ts";

const phase: Phase = (name, started) => guiPhase("ai-order-fill", name, started);
const log = diagnostics("ai-order-fill");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let demo = "";
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "demo.sqlite");
  await seedIntentFile(filename);
  demo = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Line = { product: string; taxCode: string; quantity: string; unitPrice: string };
type Candidate = {
  kind: string;
  previewOnly: string[];
  previewCommand: { party: string; lines: Line[] } & Record<string, unknown>;
};

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
/** The order and quote pages' own labels (zh), which the shell's `t` does not carry. */
const q = (key: Parameters<typeof quoteLabel>[1]) => quoteLabel("zh", key);
const o = (key: Parameters<typeof orderLabel>[1]) => orderLabel("zh", key);

function recordDialogs(page: Page) {
  const seen = { types: [] as string[], accept: false };
  page.on("dialog", (dialog: Dialog) => {
    seen.types.push(dialog.type());
    void (seen.accept ? dialog.accept() : dialog.dismiss());
  });
  return seen;
}

/** All-table hash plus data_version from a held, independent connection. */
function fileState() {
  const commits = watchCommits(filename);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  return { state, close: commits.close };
}

/** Asks `prompt`, captures the candidate the server answered and fills it with `fill`. */
async function fillFrom(page: Page, prompt: string, title: string, fill: string, path: RegExp) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => /\/api\/v1\/ai\/intent$/u.test(r.url())),
    askTyped(page, prompt, title),
  ]);
  const candidate = (await response.json()) as Candidate;
  await button(bar(page), fill).click();
  await bar(page).waitFor({ state: "detached" });
  await visible(page.getByText(filledText));
  assert.match(page.url(), path);
  return candidate;
}

async function expectLines(page: Page, lines: Line[]) {
  for (const [index, line] of lines.entries())
    for (const key of ["product", "taxCode", "quantity", "unitPrice"] as const)
      assert.equal(
        await field(page, `${q(`tord.${key}`)} L${index + 1}`).inputValue(),
        line[key],
        key,
      );
}

/** The in-app link asks the guard; dismissing stays on the filled, unsaved form. */
async function expectGuard(page: Page, seen: { types: string[] }, link: string) {
  const asked = seen.types.length;
  await page.getByRole("link", { name: link }).first().click();
  assert.deepEqual(seen.types.slice(asked), ["confirm"]);
  await visible(page.getByText(filledText));
}

test("demo: a purchase order fills an unsaved order, number empty; no write until saved", async () => {
  await runCase(zhRed("ai-order-fill"), async (page, t) => {
    const seen = recordDialogs(page);
    const file = fileState();
    try {
      const before = file.state();
      await openBar(page, demo, t);
      const candidate = await fillFrom(
        page,
        "下一张采购订单",
        text.orderAP,
        text.fillOrder,
        /#\/trade-orders\?company=DEFAULT/u,
      );
      const command = candidate.previewCommand;
      assert.equal(candidate.kind, "order");
      assert.deepEqual(candidate.previewOnly, ["orderId"]);
      assert.notEqual(command.orderId, "");
      assert.equal(await page.locator("#tord-orderId").inputValue(), "");
      assert.equal(await page.locator("#tord-side").inputValue(), "AP");
      assert.equal(await page.locator("#tord-party").inputValue(), command.party);
      assert.equal(await page.locator("#tord-orderDate").inputValue(), command.orderDate);
      await expectLines(page, command.lines);
      await expectGuard(page, seen, t("master.title"));
      assert.deepEqual(file.state(), before);
      // Positive control: the user numbers and saves the order; both witnesses move.
      await page.locator("#tord-orderId").fill("PO-AI-1");
      await button(page, o("tord.save")).click();
      await visible(page.getByText(/订单 PO-AI-1 已保存/u));
      await visible(page.getByText(o("tord.savedTitle"), { exact: true }));
      assert.equal(await page.getByText(filledText).count(), 0);
      const after = file.state();
      assert.ok(after.hash !== before.hash && after.commits !== before.commits, "Save writes");
    } finally {
      file.close();
    }
  });
}, 90_000);

test("demo: a quotation fills an unsaved quote, number empty and valid for 30 days; no write", async () => {
  await runCase(zhRed("ai-quote-fill"), async (page, t) => {
    const seen = recordDialogs(page);
    const file = fileState();
    try {
      const before = file.state();
      await openBar(page, demo, t);
      const candidate = await fillFrom(
        page,
        "给客户报价 5 件",
        text.quote,
        text.fillQuote,
        /#\/trade-quotes\?company=DEFAULT/u,
      );
      const command = candidate.previewCommand;
      assert.equal(candidate.kind, "quote");
      assert.deepEqual(candidate.previewOnly, ["quoteId"]);
      assert.equal(await field(page, q("tquo.quoteId")).inputValue(), "");
      assert.equal(await field(page, q("tquo.customer")).inputValue(), command.party);
      assert.equal(await field(page, q("tquo.quoteDate")).inputValue(), command.quoteDate);
      assert.equal(await field(page, q("tquo.validUntil")).inputValue(), command.validUntil);
      await expectLines(page, command.lines);
      await expectGuard(page, seen, t("master.title"));
      assert.deepEqual(file.state(), before);
    } finally {
      file.close();
    }
  });
}, 90_000);
