// FX-08b x2 (FX-AC-19): one USD purchase invoice entered by keyboard alone in real Chrome —
// choose USD, preview with its rate line, confirm with that rate. zh/red, teaching off.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Page } from "playwright";
import { type LabelKey, label } from "../../../../web/src/ui/index.ts";
import { runCase } from "../business-events-gui.ts";
import { diagnostics, guiPhase, timed } from "./diagnostics.ts";
import { type Server, closeAll, guiHarness, provisionServer } from "./harness.ts";
import { activate, choose, type } from "./keyboard.ts";
import { freshIds, httpSend, seedPartOne } from "./seed.ts";

const t = (key: LabelKey) => label("zh", key);
const lineField = (page: Page, key: LabelKey) =>
  page.getByRole("textbox", { name: `${t(key)} L1`, exact: true });

/** Seeds part 1 (open January, PARTY, EXPENSE, VAT) plus USD at 7.1 from 2026-01-01. */
async function seedUsd(address: string) {
  const send = httpSend(address);
  await seedPartOne(send, freshIds());
  await send("POST", "/api/v1/companies/DEFAULT/currencies", { code: "USD", scale: 2 });
  await send("POST", "/api/v1/companies/DEFAULT/fx-rates", {
    type: "spot",
    currency: "USD",
    validFrom: "2026-01-01",
    rate: "7.1",
    factor: 1,
  });
}

/** Activates `name` and returns the parsed body of the successful POST to `path`. */
async function post(page: Page, name: string, path: string) {
  const pending = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === path && response.request().method() === "POST",
  );
  await activate(page, page.getByRole("button", { name, exact: true }));
  const response = await pending;
  const body = await response.json();
  expect(response.status(), JSON.stringify(body)).toBeLessThan(300);
  return { body, request: response.request().postDataJSON() };
}

export function fxInvoiceKeyboard() {
  describe("FX-08b foreign-currency invoice by keyboard", foreignInvoiceCase);
}

function foreignInvoiceCase() {
  const phase = (name: string, started: number) => guiPhase("fx-invoice", name, started);
  const log = diagnostics("fx-invoice");
  const harness = guiHarness(phase, log);
  const servers: Server[] = [];
  let address = "";
  beforeAll(async () => {
    address = await provisionServer(harness, servers, phase, "fx-invoice", "");
    await seedUsd(address);
  }, 60_000);
  afterAll(async () => {
    await timed(log, "afterAll:closeAll", () => closeAll(undefined, servers));
  });

  test("FX-08b x2: a USD invoice by keyboard only — choose USD, preview, confirm (zh/red)", async () => {
    const options = { launching: harness.launching, phase, log, name: "fx-invoice" };
    await runCase({ ...options, language: "zh", theme: "red" }, async (page) => {
      const failures: string[] = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.clock.setFixedTime(new Date("2026-01-20T12:00:00Z"));
      await page.goto(`${address}/#/trade-invoices`);
      await choose(page, page.locator("#tinv-side"), "AP");
      await choose(page, page.locator("#tinv-currency"), "USD");
      await type(page, page.locator("#tinv-party"), "PARTY");
      await type(page, page.locator("#tinv-externalInvoice"), "AP-USD-1");
      await type(page, lineField(page, "tinv.product"), "EXPENSE");
      await type(page, lineField(page, "tinv.taxCode"), "VAT");
      await type(page, lineField(page, "tinv.quantity"), "10");
      await type(page, lineField(page, "tinv.unitPrice"), "10");

      const preview = await post(page, t("tinv.preview"), "/api/v1/trade/invoices/preview");
      expect(preview.request.currency).toBe("USD");
      expect(preview.body.fx.rate).toMatchObject({ validFrom: "2026-01-01", version: 1 });
      await page
        .getByText(/2026-01-01 v1/)
        .first()
        .waitFor();

      const confirmed = await post(page, t("tinv.confirm"), "/api/v1/trade/invoices");
      expect(confirmed.request.rate).toEqual({ validFrom: "2026-01-01", version: 1 });
      expect(confirmed.request.command.currency).toBe("USD");
      expect(failures).toEqual([]);
    });
  }, 90_000);
}
