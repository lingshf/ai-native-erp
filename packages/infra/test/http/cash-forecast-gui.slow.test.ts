// FG27-A (D1185 AC10): the cash forecast page in real Chrome at 390 px, zh/red and en/green. The
// forecast read is answered by the test with 13 weeks of the widest amounts the domain allows
// (±999,999,999,999.99, below zero throughout), echoing the page's own assumptions. The fields are
// reached by Tab in the task book's order, no amount wraps and nothing scrolls the page sideways.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import type { CashForecastResultDto } from "@erp/core/contracts/cash-forecast";
import { cashForecastZh as zh } from "../../../web/src/cash-forecast/cash-forecast-labels.ts";
import { cashForecastEn as en } from "../../../web/src/cash-forecast/cash-forecast-labels-en.ts";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { expectWordsWhole } from "../support/ledger-interpret-gui.ts";
import { createSampleCompany, httpCall, migrateFile } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "CF1";
const MAX = 99_999_999_999_999;
const phase: Phase = (name, started) => guiPhase("cash-forecast", name, started);
const log = diagnostics("cash-forecast");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "cash-forecast.sqlite");
  await migrateFile(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await createSampleCompany(httpCall(address), COMPANY, sample);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const day = (offset: number) => new Date(Date.UTC(2026, 2, 1 + offset)).toISOString().slice(0, 10);

/** 13 weeks at the edge of the amount domain, for the assumptions the page asked for. */
function widest(query: URLSearchParams): CashForecastResultDto {
  const edge = { inflow: MAX, outflow: MAX };
  const weeks = Array.from({ length: Number(query.get("weeks")) }, (_, i) => ({
    week: i + 1,
    from: day(i * 7),
    to: day(i * 7 + 6),
    ...edge,
    net: -MAX,
    balance: -MAX,
  }));
  const month = query.get("month") ?? "";
  return {
    company: COMPANY,
    month,
    cutoff: "2026-02-28",
    generatedAt: new Date().toISOString(),
    snapshot: "f".repeat(64),
    assumptions: {
      month,
      weeks: weeks.length,
      arDelay: Number(query.get("arDelay")),
      apDelay: Number(query.get("apDelay")),
      overdue: query.get("overdue") === "exclude" ? "exclude" : "firstWeek",
    },
    opening: -MAX,
    weeks,
    unscheduled: edge,
    excluded: edge,
    beyond: edge,
    claims: {
      gap: { kind: "some", firstWeek: 1, balance: -MAX, weeks: weeks.length },
      lowest: { week: 1, balance: -MAX },
      omitted: "some",
    },
  };
}

type Text = typeof zh | typeof en;

/** Start month, weeks (set to 13 by keyboard), both delays, overdue, Refresh, then ✦. */
async function tabThrough(page: Page, t: Text, name: string) {
  await page.getByLabel(t["cf.month"], { exact: true }).focus();
  const focused = () =>
    page.evaluate(() => {
      const element = document.activeElement;
      return element?.id || element?.getAttribute("aria-label") || element?.textContent;
    });
  await page.keyboard.press("Tab");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("13");
  const order = ["cf-weeks"];
  for (let step = 0; step < 5; step += 1) {
    await page.keyboard.press("Tab");
    order.push((await focused()) ?? "");
  }
  assert.deepEqual(
    order,
    ["cf-weeks", "cf-arDelay", "cf-apDelay", "cf-overdue", t["cf.refresh"], t["cf.explain"]],
    `${name}: tab order`,
  );
}

async function expectWidest(page: Page, t: Text, name: string) {
  await page.route("**/api/v1/cash-forecast?**", (route) =>
    route.fulfill({ json: widest(new URL(route.request().url()).searchParams) }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${address}/#/cash-forecast?company=${COMPANY}`);
  await visible(page.getByRole("heading", { name: t["cf.title"], exact: true, level: 2 }));
  await tabThrough(page, t, name);
  const table = page.getByRole("table", { name: t["cf.weeksTable"], exact: true });
  await visible(table.getByRole("rowheader", { name: t["cf.week"].replace("{n}", "13") }));
  const text = (await table.textContent()) ?? "";
  assert.ok(text.includes("-999,999,999,999.99"), `${name}: the widest amount`);
  assert.ok(text.includes(t["cf.belowZero"]), `${name}: below zero in words`);
  await expectWordsWhole(page.locator(".cf-table"), name);
  await expectNoOverflow(page, name);
}

test("zh/red 390: 13 weeks of the widest amounts, whole and no overflow", async () => {
  await runCase(
    { launching: harness.launching, phase, log, name: "cf-zh", language: "zh", theme: "red" },
    (page) => expectWidest(page, zh, "FG27 cash forecast zh"),
  );
}, 60_000);

test("en/green 390: 13 weeks of the widest amounts, whole and no overflow", async () => {
  await runCase(
    { launching: harness.launching, phase, log, name: "cf-en", language: "en", theme: "green" },
    (page) => expectWidest(page, en, "FG27 cash forecast en"),
  );
}, 60_000);
