// AI-31 rule 14 / AC7–AC8 (D1167 ④): the trade master page's row ✦ in real Chrome over a demo-AI
// server, on 150 parties. AC7: with row 3's panel open in the shared fixed drawer, the virtual list
// keeps its scroll height and lands on the same target as when closed; after scrolling to row 120
// and back, row 3's ✦ is inside the list and the same drawer, answer intact, is inside the page;
// at 1440 px the list ends left of the drawer (expectFrameClear). The numbers are kept in
// artifacts for the PR. AC8: at 390 px in zh red and en green, by keys only: Tab to ✦, Enter, send,
// read the answer; no code, button or answer word wraps, nothing overflows, Esc returns the focus
// to the row's ✦, and nothing is written.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { tradeInterpretWords } from "../../../web/src/trade-master/trade-interpret.tsx";
import type { Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
} from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import {
  boxWithin,
  rowTop,
  scrollHeight,
  scrollListTo,
} from "../support/dimension-interpret-gui.ts";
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
import {
  openParties,
  partyCode,
  partyRow,
  partyStar,
  seedParties,
} from "../support/trade-interpret-gui.ts";

const phase: Phase = (name, started) => guiPhase("trade-interpret", name, started);
const log = diagnostics("trade-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const WIDTH = 390;
/** AC7: the third row is opened, and both scrolls aim at the top of row 120. */
const OPENED = partyCode(2);
const TARGET_ROW = 120;
let address = "";
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "trade-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
    await seedParties(store);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

test("AC7: row 3's drawer survives scrolling the 150-party list; the list geometry is unchanged", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "trade-interpret-scroll",
      language: "zh",
      theme: "red",
    },
    async (page) => {
      const { list } = await openParties(page, address, "zh");
      const height = await scrollHeight(list);
      const target = await rowTop(list, TARGET_ROW);
      const closed = await scrollListTo(list, target);
      await scrollListTo(list, 0);
      await partyStar(page, "zh", OPENED).click();
      const panel = interpretPanel(page, "zh");
      await demoSend(panel, "zh").click();
      await expectAnswer(panel, "zh", [OPENED], false);
      await expectFrameClear(list, panel, { name: "party list", cells: "tbody td" });
      const answer = await panel.getByRole("article").textContent();
      const drawer = await panel.elementHandle();
      const opened = { height: await scrollHeight(list), at: await scrollListTo(list, target) };
      await scrollListTo(list, 0);
      const star = await partyStar(page, "zh", OPENED).boundingBox();
      const frame = await list.boundingBox();
      const drawerBox = await panel.boundingBox();
      const viewport = { x: 0, y: 0, ...(page.viewportSize() ?? { width: 0, height: 0 }) };
      const same = await drawer?.evaluate((element) => element.isConnected);
      const facts = { height, target, closed, opened, star, frame, drawerBox, viewport, same };
      writeFileSync(
        join(artifacts, "trade-interpret-geometry.json"),
        JSON.stringify(facts, null, 2),
      );
      const shown = JSON.stringify(facts);
      assert.equal(opened.height, height, `① scrollHeight: ${shown}`);
      assert.deepEqual(
        opened.at,
        closed,
        `② scrollTop and clientHeight at row ${TARGET_ROW}: ${shown}`,
      );
      assert.ok(star && frame && boxWithin(star, frame), `③ row 3's ✦ in the list: ${shown}`);
      assert.equal(same, true, `④ the same drawer element: ${shown}`);
      assert.equal(await panel.getByRole("article").textContent(), answer, "④ its answer stays");
      assert.ok(drawerBox && boxWithin(drawerBox, viewport), `④ the drawer in the page: ${shown}`);
    },
  );
}, 180_000);

/** ✦ by keys on row 3 at 390 px: the answer, the geometry, Esc and focus; nothing is written. */
async function interpretByKeys(page: Page, language: Language, teaching: boolean) {
  const guard = guardWrites(filename);
  try {
    const opener = partyStar(page, language, OPENED);
    await page.getByText(tradeInterpretWords[language].privacy, { exact: true }).waitFor();
    await guard.unchanged(`interpreting ${OPENED}`, async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, {
        ...{ kind: "tradeConfig", configKind: "tradeParty", code: OPENED, revision: 1 },
      });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, [OPENED], teaching);
      await expectOverlay(page, panel, WIDTH);
      await expectNoOverflow(page, `${OPENED} at ${WIDTH} px`);
      await expectWordsWhole(panel.getByRole("article"), `${OPENED} answer`);
      await page.screenshot({
        path: join(artifacts, `trade-interpret-${language}.png`),
        fullPage: true,
      });
      // 收起 precedes the send button in the panel; forward Tab would cross all 150 rows first.
      await tabTo(page, button(panel, interpretLabels[language].collapse), "Shift+Tab");
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    await expectWordsWhole(partyRow(page, language, OPENED).getByRole("cell"), `${OPENED} row`);
    assert.ok(await isFocused(opener), "focus returns to the row's ✦");
  } finally {
    guard.close();
  }
}

const cases = [
  { language: "zh", theme: "red", teaching: true },
  { language: "en", theme: "green", teaching: false },
] as const satisfies readonly { language: Language; theme: Theme; teaching: boolean }[];

test.each(cases)(
  "AC8: 390 px, $language $theme, teaching $teaching: a party row's ✦ by keys",
  async ({ language, theme, teaching }) => {
    const name = `trade-interpret-${language}`;
    await runCase(
      { launching: harness.launching, phase, log, name, language, theme },
      async (page) => {
        if (teaching) await teachingOn(page, language, theme);
        await page.setViewportSize({ width: WIDTH, height: 1000 });
        await openParties(page, address, language);
        await expectTheme(page, theme);
        await interpretByKeys(page, language, teaching);
      },
    );
  },
  120_000,
);
