// INV-18 AC 1, 2 and 4 (INV-AC-43, INV-AC-35): the stock count page by keyboard alone in real
// Chrome over a real ledger. BOLT, NUT and WASHER have 10 on hand from 2026-06-01; WASHER has no
// count accounts. The page clock is 2026-06-30, the count and accounting date. The tests share
// the ledger in order, so the counts are SC-000001 (AC 1), SC-000002 (AC 2) and SC-000003 (AC 4).
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { JournalService, TradeDocumentService, TradeMasterService } from "@erp/core/application";
import { label } from "../../../web/src/ui/index.ts";
import { inventoryText } from "../../../web/src/ui/inventory-labels.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { type Phase, runCase } from "../support/business-events-gui.ts";
import {
  invoiceOnDay,
  inventorySteps,
  seedInventoryTemplate,
  stockLine,
} from "../support/inventory-ledger.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, checked, choose, tabTo, type } from "../support/trade-gui/keyboard.ts";
import { diagnostics, guiPhase, timed } from "../support/trade-gui-scenario.ts";
import { configBase } from "../support/trade-ledger.ts";

const phase: Phase = (name, started) => guiPhase("inventory-counts", name, started);
const log = diagnostics("inventory-counts");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

/** The inventory template plus WASHER (no count accounts) and one purchase of all three. */
async function seedLedger(filename: string) {
  await seedInventoryTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const trade = new TradeMasterService(store);
    const bolt = await trade.get("DEFAULT", "tradeProduct", "BOLT");
    if (bolt.kind !== "tradeProduct") throw new Error("Missing BOLT");
    await trade.save({ ...configBase, kind: "tradeProduct", code: "WASHER", data: bolt.data });
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const { postFixed } = inventorySteps({ ledger: { filename, journals, service }, store });
    const lines = ["BOLT", "NUT", "WASHER"].map((product, index) =>
      stockLine(`L${index + 1}`, product, "10", "1.00"),
    );
    await postFixed(invoiceOnDay(1, "2026-06-01", lines));
  } finally {
    await store.close();
  }
  // A product saved before INV-16 (as in trade-master.test.ts): no count accounts.
  const raw = new Database(filename);
  try {
    raw.exec(
      "UPDATE trade_products SET shrinkage_account=NULL, overage_account=NULL WHERE code='WASHER'",
    );
  } finally {
    raw.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "inventory-counts.sqlite");
  await seedLedger(filename);
  phase("database", started);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
}, 60_000);
afterAll(async () => {
  await timed(log, "afterAll:closeAll", () => closeAll(undefined, servers));
});

type Language = "zh" | "en";
/** The page's labels and the keyboard steps every case shares. */
function countPage(page: Page, language: Language) {
  const t = inventoryText(language);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const counted = (product: string) => page.getByLabel(`${t("inv.count.counted")} ${product}`);
  const main = () => page.locator("main").textContent();
  const open = async (query = "") => {
    await page.clock.setFixedTime(new Date("2026-06-30T12:00:00Z"));
    await page.goto(`${address}/#/inventory?company=DEFAULT&view=counts${query}`);
  };
  /** New count from stock on hand, `changes` typed over the counted quantities, then submitted. */
  async function submit(changes: Record<string, string>, cost?: [string, string]) {
    await activate(page, button(t("inv.count.new")));
    await activate(page, button(t("inv.count.loadOnHand")));
    for (const [product, quantity] of Object.entries(changes))
      await type(page, counted(product), quantity);
    if (cost)
      await type(page, page.getByLabel(`${t("inv.count.surplusCost")} ${cost[0]}`), cost[1]);
    await activate(page, button(t("inv.count.submit")));
    await expect.poll(() => new URL(page.url()).hash).toContain("count=");
  }
  /** Approve with the acknowledgement; the confirm stays unavailable until it is ticked. */
  async function approve() {
    await activate(page, button(t("inv.count.approve")));
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: t("inv.count.confirmApprove") });
    expect(await confirm.getAttribute("aria-disabled")).toBe("true");
    await activate(page, confirm);
    expect(await dialog.count()).toBe(1);
    await checked(page, dialog.getByLabel(t("inv.count.acknowledge")));
    return { dialog, confirm };
  }
  async function confirmed({ dialog, confirm }: Awaited<ReturnType<typeof approve>>) {
    await expect.poll(() => confirm.getAttribute("aria-disabled")).toBe("false");
    await activate(page, confirm);
    await expect.poll(() => dialog.count()).toBe(0);
  }
  return { t, button, counted, main, open, submit, approve, confirmed };
}

const caseOptions = (name: string, language: Language, theme: "red" | "green") => ({
  ...{ launching: harness.launching, phase, log, name, language, theme },
});

test("AC 1: load on hand, Enter between rows, submit, approve, movement link and cancel (zh/red)", async () => {
  await runCase(caseOptions("inventory-counts-approve", "zh", "red"), async (page) => {
    const { t, button, counted, main, open, approve, confirmed } = countPage(page, "zh");
    await open();
    await activate(page, button(t("inv.count.new")));
    await activate(page, button(t("inv.count.loadOnHand")));
    await tabTo(page, counted("BOLT"));
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText("9");
    await page.keyboard.press("Enter");
    await expect
      .poll(() => counted("NUT").evaluate((input) => input === document.activeElement))
      .toBe(true);
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText("12");
    await type(page, page.getByLabel(`${t("inv.count.surplusCost")} NUT`), "2.50");
    await type(page, counted("WASHER"), "10");
    await activate(page, button(t("inv.count.submit")));
    await expect.poll(main).toContain("SC-000001");

    await confirmed(await approve());
    await expect.poll(main).toContain(t("inv.count.status.posted"));

    await page.goto(`${address}/#/inventory?company=DEFAULT&product=BOLT`);
    const movements = page.getByRole("dialog");
    await expect.poll(() => movements.textContent()).toContain(t("inv.kind.count_shortage"));
    await activate(page, movements.getByRole("link", { name: "SC-000001" }));
    await activate(page, button(t("inv.count.cancel")));
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: t("inv.count.confirmCancel") });
    await expect.poll(() => confirm.getAttribute("aria-disabled")).toBe("false");
    await activate(page, confirm);
    await expect.poll(() => dialog.count()).toBe(0);
    await expect.poll(main).toContain(t("inv.count.status.cancelled"));
  });
}, 90_000);

test("AC 2: reject needs a reason, copy as a new draft, filter the list by status (en/green)", async () => {
  await runCase(caseOptions("inventory-counts-reject", "en", "green"), async (page) => {
    const { t, button, counted, main, open, submit } = countPage(page, "en");
    await open();
    await submit({ BOLT: "8", NUT: "10", WASHER: "10" });
    await activate(page, button(t("inv.count.reject")));
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: t("inv.count.confirmReject") });
    await activate(page, confirm);
    expect(await confirm.getAttribute("aria-disabled")).toBe("true");
    expect(await dialog.count()).toBe(1);
    await type(page, page.locator("#count-reason"), "Recount bin 4");
    await activate(page, confirm);
    await expect.poll(() => dialog.count()).toBe(0);
    await expect.poll(main).toContain("Recount bin 4");

    await activate(page, button(t("inv.count.copy")));
    await expect.poll(() => counted("BOLT").inputValue()).toBe("8");
    await activate(page, button(t("inv.count.back")));
    await choose(page, page.locator("#count-status"), "rejected");
    const rows = page.locator("tbody tr");
    await expect.poll(() => rows.allTextContents()).toEqual([expect.stringContaining("SC-000002")]);
    await choose(page, page.locator("#count-status"), "cancelled");
    await expect.poll(() => rows.allTextContents()).toEqual([expect.stringContaining("SC-000001")]);
  });
}, 90_000);

test("AC 4: a missing count account links to the product; after saving it, approve posts (zh/green)", async () => {
  await runCase(caseOptions("inventory-counts-account", "zh", "green"), async (page) => {
    const { t, main, open, submit, approve, confirmed } = countPage(page, "zh");
    await open();
    await submit({ BOLT: "10", NUT: "10", WASHER: "9" });
    const { dialog } = await approve();
    await expect.poll(() => dialog.textContent()).toContain(t("inv.kind.count_shortage"));
    await activate(page, dialog.getByRole("link", { name: t("inv.count.openProducts") }));

    const trade = (key: Parameters<typeof label>[1]) => label("zh", key);
    await choose(page, page.locator("#trade-kind"), "tradeProduct");
    await activate(page, page.getByRole("button", { name: `${trade("trade.edit")} WASHER` }));
    await choose(page, page.locator("#trade-shrinkageAccount"), "5000");
    await choose(page, page.locator("#trade-overageAccount"), "4000");
    await activate(page, page.getByRole("button", { name: trade("dim.save"), exact: true }));
    await page.locator("#trade-code").waitFor({ state: "detached" });

    await page.goBack();
    await expect.poll(main).toContain("SC-000003");
    await confirmed(await approve());
    await expect.poll(main).toContain(t("inv.count.status.posted"));
  });
}, 90_000);
