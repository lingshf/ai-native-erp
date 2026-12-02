// FAMA-02c AC2 (D842): an invoice draft does not follow a company switch in real Chrome. In
// DEFAULT the draft gets a vendor, a product and two lines; switching to B in the app bar asks the
// page's leave guard first. A cancel stays in DEFAULT with the draft as it was; a confirm opens B's
// entry empty, with none of DEFAULT's party or product codes in the form or in what B submits.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import { errorSchema, journalPageSchema, tradeInvoicePageSchema } from "@erp/core/contracts";
import type { Dialog, Page } from "playwright";
import { type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { invoice } from "../support/trade-ledger.ts";

const phase: Phase = (name, started) => guiPhase("company-switch", name, started);
const log = diagnostics("company-switch");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
// DEFAULT's codes (support/trade-ledger.ts); B has no trade masters at all.
const foreignCodes = /\b(V1|RENT|WAGE)\b/u;

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "switch.sqlite");
  await seedIntentFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  await closeAll(undefined, servers);
});

const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
const lineField = (page: Page, t: T, key: "tinv.product" | "tinv.quantity", line: string) =>
  page.getByRole("textbox", { name: `${t(key)} ${line}`, exact: true });

/** DEFAULT's draft: vendor V1, RENT on L1 and WAGE on L2. */
async function fillDraft(page: Page, t: T) {
  await field(page, t("tinv.party")).fill("V1");
  await lineField(page, t, "tinv.product", "L1").fill("RENT");
  await lineField(page, t, "tinv.quantity", "L1").fill("1");
  await page.getByRole("button", { name: t("tinv.addLine"), exact: true }).click();
  await lineField(page, t, "tinv.product", "L2").fill("WAGE");
}

/** Every form value and the visible text of the page. */
const pageState = (page: Page) =>
  page.evaluate(() => ({
    values: [...document.querySelectorAll("input, textarea")].map(
      (element) => (element as HTMLInputElement).value,
    ),
    text: document.body.innerText,
  }));

test("an invoice draft stays in its company: the guard asks; cancel keeps it; B starts empty", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "company-switch",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      const dialogs: string[] = [];
      let accept = false;
      page.on("dialog", (dialog: Dialog) => {
        dialogs.push(dialog.type());
        void (accept ? dialog.accept() : dialog.dismiss());
      });
      await page.goto(`${address}/#/trade-invoices?company=DEFAULT`);
      const switcher = page.getByLabel("当前公司", { exact: true });
      await visible(field(page, t("tinv.party")));
      await fillDraft(page, t);

      await switcher.selectOption("B");
      assert.deepEqual(dialogs, ["confirm"]);
      assert.match(page.url(), /#\/trade-invoices\?company=DEFAULT$/u);
      assert.equal(await switcher.inputValue(), "DEFAULT");
      assert.equal(await field(page, t("tinv.party")).inputValue(), "V1");
      assert.equal(await lineField(page, t, "tinv.product", "L2").inputValue(), "WAGE");

      accept = true;
      await switcher.selectOption("B");
      assert.deepEqual(dialogs, ["confirm", "confirm"]);
      await page.waitForURL(/#\/trade-invoices\?company=B$/u);
      await visible(field(page, t("tinv.party")));
      // The address changes a moment before the routes remount for B.
      await vi.waitFor(async () =>
        assert.equal(await field(page, t("tinv.party")).inputValue(), ""),
      );
      assert.equal(await lineField(page, t, "tinv.product", "L1").inputValue(), "");
      assert.equal(await lineField(page, t, "tinv.product", "L2").count(), 0);
      const state = await pageState(page);
      assert.equal(state.values.filter((value) => foreignCodes.test(value)).length, 0);
      assert.doesNotMatch(state.text, foreignCodes);

      // What B submits carries only what was entered in B.
      await field(page, t("tinv.party")).fill("NOBODY");
      await lineField(page, t, "tinv.product", "L1").fill("NOTHING");
      await lineField(page, t, "tinv.quantity", "L1").fill("1");
      const [preview] = await Promise.all([
        page.waitForRequest(
          (request) => request.method() === "POST" && /\/invoices\/preview$/u.test(request.url()),
        ),
        page.getByRole("button", { name: t("tinv.preview"), exact: true }).click(),
      ]);
      const body = preview.postData() ?? "";
      assert.match(body, /"company":"B"/u);
      assert.match(body, /"NOBODY"/u);
      assert.doesNotMatch(body, foreignCodes);
    },
  );
}, 90_000);

/** The JSON reply of `method path` on the test server. */
async function call(method: "GET" | "POST", path: string, body?: unknown) {
  const response = await fetch(new URL(path, address), {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
  return { status: response.status, body: (await response.json()) as unknown };
}
const errorOf = (reply: { status: number; body: unknown }) => {
  const { code, params, fieldErrors } = errorSchema.parse(reply.body);
  return { status: reply.status, code, params, fieldErrors };
};

test("server backstop (AC4): B refuses an invoice naming DEFAULT's vendor and writes nothing", async () => {
  const command = invoice();
  const own = await call("POST", "/api/v1/trade/invoices/preview", command);
  assert.equal(own.status, 200, JSON.stringify(own.body));
  const { fingerprint } = own.body as { fingerprint: string };
  const inB = { ...command, company: "B" };
  // The existing answer for a party B does not have.
  const unknown = errorOf(
    await call("POST", "/api/v1/trade/invoices/preview", { ...inB, party: "NOBODY" }),
  );
  assert.ok(unknown.status >= 400 && unknown.status < 500, JSON.stringify(unknown));
  const preview = await call("POST", "/api/v1/trade/invoices/preview", inB);
  assert.deepEqual(errorOf(preview), unknown);
  const save = await call("POST", "/api/v1/trade/invoices", {
    command: inB,
    fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  assert.deepEqual(errorOf(save), unknown);
  const invoices = await call("GET", "/api/v1/trade/invoices?company=B&limit=50");
  assert.deepEqual(tradeInvoicePageSchema.parse(invoices.body).items, []);
  const journals = await call("GET", "/api/v1/journals?company=B&limit=50");
  assert.deepEqual(journalPageSchema.parse(journals.body).items, []);
}, 30_000);
