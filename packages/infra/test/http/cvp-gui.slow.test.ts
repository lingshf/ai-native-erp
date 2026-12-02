// FAMA-03 (D857): the cost-volume-profit page in real Chrome over a real demo-AI server. Loading
// teaching sample MA-1 shows the textbook's hand-calculated numbers; "✦ 让 AI 解读这个结果" sends
// exactly the five inputs. A price below the unit variable cost names the missing break-even point.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import { MasterDataService } from "@erp/core/application";
import { ma1Cvp } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { cvpZh } from "../../../web/src/management/cvp-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("cvp", name, started);
const log = diagnostics("cvp");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const text = interpretLabels.zh;
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "cvp.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;

test("MA-1 shows the textbook's numbers and AI interprets exactly the five inputs", async () => {
  await runCase(zhRed("cvp-ma1"), async (page) => {
    await page.goto(`${address}/#/management/cvp?company=DEFAULT`);
    await button(page, cvpZh["cvp.sample"]).click();
    const table = page.getByRole("table", { name: cvpZh["cvp.result"] });
    const value = (name: string) =>
      table.getByRole("row", { name: new RegExp(`^${name}`, "u") }).getByRole("cell");
    await visible(table);
    assert.equal(await value(cvpZh["cvp.unitContribution"]).textContent(), "24.00");
    assert.equal(await value(cvpZh["cvp.breakEvenVolume"]).textContent(), "500.00");
    assert.equal(await value(cvpZh["cvp.breakEvenSales"]).textContent(), "30,000.00");
    assert.equal(await value(cvpZh["cvp.targetVolume"]).textContent(), "750.00");
    assert.equal(await value(cvpZh["cvp.actualProfit"]).textContent(), "7,200.00");
    assert.equal(await value(cvpZh["cvp.marginRatio"]).textContent(), "37.50");
    assert.equal(await value(cvpZh["cvp.operatingLeverage"]).textContent(), "2.67");
    const sensitivity = page.getByRole("table", { name: cvpZh["cvp.sensitivity"] });
    assert.deepEqual(await sensitivity.locator("tbody td").allTextContents(), [
      "12,000.00",
      "6.67",
      "4,320.00",
      "−4.00",
      "6,000.00",
      "−1.67",
      "9,120.00",
      "2.67",
    ]);
    await button(page, `✦ ${cvpZh["cvp.explain"]}`).click();
    const panel = page.getByRole("complementary", { name: text.title, exact: true });
    await visible(panel.getByText(text.scopes.cvp.summary));
    const [sent] = await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
      button(panel, `✦ ${text.demoSend}`).click(),
    ]);
    assert.deepEqual(sent.postDataJSON().scope, { kind: "cvp", inputs: ma1Cvp.inputs });
    const answer = panel.getByRole("article");
    await visible(answer.getByText(/^演示解读/u));
    await visible(answer.getByText(text.boundary));
  });
}, 60_000);

test("a price below the unit variable cost has no break-even point", async () => {
  await runCase(zhRed("cvp-no-break-even"), async (page) => {
    await page.goto(`${address}/#/management/cvp?company=DEFAULT`);
    await page.getByLabel(cvpZh["cvp.price"], { exact: true }).fill("30");
    await button(page, cvpZh["cvp.calculate"]).click();
    const alert = page.getByRole("alert");
    await visible(alert.getByText(cvpZh["cvp.noBreakEven"]));
    await visible(alert.getByText(cvpZh["cvp.issue.contribution_not_positive"]));
    assert.equal(await page.getByRole("table").count(), 0);
  });
}, 60_000);
