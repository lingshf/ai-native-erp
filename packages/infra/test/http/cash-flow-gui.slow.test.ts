// FAMA-04 (D843, D854): the cash flow statement in real Chrome. FA-1's January ties (check passes,
// three classes, no unclassified voucher); a February voucher that mixes investing and operating
// with cash on one side only is listed, and the failing check on the reconciliation page links to it.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { ledgerT } from "../../../web/src/ledger-reports/types.ts";
import { type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { step } from "../support/ai-interpret.ts";
import { createSampleCompany, httpCall, migrateFile, postStep } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA1";
const phase: Phase = (name, started) => guiPhase("cash-flow", name, started);
const log = diagnostics("cash-flow");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "cash-flow.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  const call = httpCall(address);
  await createSampleCompany(call, COMPANY, sample);
  for (const item of sample.steps) await postStep(call, COMPANY, item);
  const mixed = step("MIX", "2026-02-10", "1000", "4000", "400.00");
  mixed.lines = [
    { account: "1000", debit: "100.00", credit: "0" },
    { account: "1600", debit: "300.00", credit: "0" },
    { account: "4000", debit: "0", credit: "400.00" },
  ];
  await postStep(call, COMPANY, mixed);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  await closeAll(undefined, servers);
});

const report = (month: string, view: string) =>
  `${address}/#/ledger-reports?company=${COMPANY}&month=${month}&stage=adjusted&view=${view}`;
const classRow = (page: Page, table: string, name: string) =>
  page
    .getByRole("table", { name: table, exact: true })
    .getByRole("row", { name: new RegExp(name) });

test("zh/red 1440: FA-1 January ties by class and lists no voucher", async () => {
  const t = ledgerT("zh");
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "cash-flow-zh",
      language: "zh",
      theme: "red",
    },
    async (page) => {
      await page.goto(report("2026-01", "cash-flow"));
      const table = t("ledger.cash-flow");
      await visible(classRow(page, table, t("cashFlow.operating")));
      for (const [name, cells] of [
        ["cashFlow.operating", ["11,000.00", "11,500.00", "-500.00"]],
        ["cashFlow.investing", ["0.00", "12,000.00", "-12,000.00"]],
        ["cashFlow.financing", ["50,000.00", "0.00", "50,000.00"]],
      ] as const) {
        const text = (await classRow(page, table, t(name)).textContent()) ?? "";
        for (const cell of cells) assert.match(text, new RegExp(cell.replace(/[.,]/g, "\\$&")));
      }
      await visible(page.getByText(`${t("ledger.check.cashFlow")}: ${t("ledger.pass")}`));
      await visible(page.getByText(t("cashFlow.unclassifiedNone")));
    },
  );
}, 60_000);

test("en/green 390: February's failing check links to the unclassified voucher", async () => {
  const t = ledgerT("en");
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "cash-flow-en",
      language: "en",
      theme: "green",
    },
    async (page) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(report("2026-02", "reconciliation"));
      const link = page.getByRole("link", { name: t("cashFlow.unclassified") });
      await visible(link);
      await link.click();
      await page.waitForURL((url) => url.hash.includes("view=cash-flow"));
      const list = page.getByRole("table", { name: t("cashFlow.unclassified"), exact: true });
      const row = list.getByRole("row", { name: /TEXTBOOK:MIX/ });
      await visible(row);
      assert.match((await row.textContent()) ?? "", /2026-02-10[\s\S]*100\.00/);
      await visible(page.getByText(`${t("ledger.check.cashFlow")}: ${t("ledger.fail")}`));
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.equal(overflow, 0);
    },
  );
}, 60_000);
