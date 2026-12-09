// AI-26 AC5/AC6 (D1092): the events page's "✦ 解读这笔事件" in real Chrome at 390 px over a
// demo-AI server, by keyboard only. A posted cash receipt and a 1.25-hour statistics event are
// seeded over HTTP; for each the student Tabs to the list row's "view", reads the privacy line beside
// ✦ (word for word the panel disclosure's opening), then Tabs to ✦, sends from the
// panel and reads the demo answer. The answer names what the stored preview decided (rule
// revision 1, account 1000, Dr/Cr 1000.00; quantity 1.250000 and no ledger entry), no word or
// amount of it or of the detail header wraps, the page does not overflow, Esc returns the focus to
// ✦, and nothing is written.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { eventInterpretWords } from "../../../web/src/business-events/event-interpret.tsx";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import {
  button,
  httpSend,
  type Phase,
  runCase,
  seedCashService,
  tableRow,
  type Theme,
} from "../support/business-events-gui.ts";
import { expectWordsWhole } from "../support/ledger-interpret-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  demoSend,
  expectAnswer,
  expectTheme,
  guardWrites,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { artifacts } from "../support/trade-gui/paths.ts";

const phase: Phase = (name, started) => guiPhase("event-interpret", name, started);
const log = diagnostics("event-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const WIDTH = 390;
let address = "";
let filename = "";
const ids = { receipt: "", hours: "" };

/** The two events and what the demo answer must quote for each. */
const events = {
  receipt: { sourceRef: "AI26-RECEIPT", quotes: ["1000.00", "1000", "4000"] },
  hours: { sourceRef: "AI26-HOURS", quotes: ["1.250000"] },
} as const;

/** Previews and confirms one event over HTTP, as the events page does; returns its id. */
async function accept(send: ReturnType<typeof httpSend>, event: Record<string, unknown>) {
  const body = { company: "DEFAULT", event: { id: randomUUID(), date: "2026-01-15", ...event } };
  const { fingerprint } = (await send("POST", "/api/v1/events/preview", body)) as {
    fingerprint: string;
  };
  const idempotencyKey = randomUUID();
  const confirm = { ...body, fingerprint, idempotencyKey, confirmation: "POST" };
  const confirmed = (await send("POST", "/api/v1/events/confirm", confirm)) as {
    event: { id: string };
  };
  return confirmed.event.id;
}

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "event-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  const send = httpSend(address);
  await seedCashService(send, "SVC-AI26");
  ids.receipt = await accept(send, {
    ...{ sourceRef: events.receipt.sourceRef, memo: "Fictional receipt" },
    ...{ operation: "cash_service", direction: "receive", service: "SVC-AI26", party: null },
    ...{ currency: "CNY", amount: "1000.00", dimensions: {} },
  });
  ids.hours = await accept(send, {
    ...{ sourceRef: events.hours.sourceRef, memo: "Fictional hours" },
    ...{ operation: "statistics", code: "HOURS", quantity: "1.25", unit: "hours", dimensions: {} },
  });
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** Tabs to the event's list "view" and Enter; returns the rendered detail. */
async function openEvent(page: Page, language: Language, sourceRef: string) {
  const row = tableRow(page, label(language, "business.title"), sourceRef);
  await tabTo(page, button(row, label(language, "journal.view")));
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { name: new RegExp(`^${sourceRef} · `) });
  return page.locator("section.jv-detail").filter({ has: heading });
}

type Walk = { language: Language; teaching: boolean; event: keyof typeof events };

/** ✦ by keys on one event: the answer, the 390 px geometry, Esc and focus; nothing is written. */
async function interpretEvent(page: Page, { language, teaching, event }: Walk) {
  const guard = guardWrites(filename);
  try {
    const { sourceRef, quotes } = events[event];
    const detail = await openEvent(page, language, sourceRef);
    const words = eventInterpretWords[language];
    const opener = button(detail, `✦ ${words.open}`);
    await detail.getByText(words.privacy, { exact: true }).waitFor();
    await guard.unchanged(`interpreting ${sourceRef}`, async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "businessEvent", eventId: ids[event] });
      const panel = interpretPanel(page, language);
      const disclosure = await panel.locator("details > summary").textContent();
      assert.ok(disclosure?.startsWith(words.privacy), "the page line opens the panel disclosure");
      await expectAnswer(panel, language, quotes, teaching);
      await expectOverlay(page, panel, WIDTH);
      await expectNoOverflow(page, `${sourceRef} at ${WIDTH} px`);
      await expectWordsWhole(panel.getByRole("article"), `${sourceRef} answer`);
      await page.screenshot({
        path: join(artifacts, `event-interpret-${language}-${event}.png`),
        fullPage: true,
      });
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    await expectWordsWhole(detail.locator("header"), `${sourceRef} header`);
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}

const cases = [
  { language: "zh", theme: "red", teaching: true },
  { language: "en", theme: "green", teaching: false },
] as const satisfies readonly { language: Language; theme: Theme; teaching: boolean }[];

test.each(cases)(
  "390 px, $language $theme, teaching $teaching: ✦ explains a receipt and a statistics event by keys",
  async ({ language, theme, teaching }) => {
    const name = `event-interpret-${language}`;
    await runCase(
      { launching: harness.launching, phase, log, name, language, theme },
      async (page) => {
        if (teaching) await teachingOn(page, language, theme);
        await page.setViewportSize({ width: WIDTH, height: 1000 });
        await page.goto(`${address}/#/events`);
        await expectTheme(page, theme);
        for (const event of ["receipt", "hours"] as const)
          await interpretEvent(page, { language, teaching, event });
      },
    );
  },
  120_000,
);
