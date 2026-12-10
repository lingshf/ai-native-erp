// AI-27 AC6 (D1104): the accounts page's row ✦ in real Chrome at 390 px over a demo-AI server, by
// keyboard only. An AR control account and a contra child of fixed assets are seeded over HTTP; for
// each the student reads the privacy line above the table (word for word the panel disclosure's
// opening), Tabs to the row's ✦, Enters, Tabs to Send and reads the demo answer. The answer names
// the module or the contra parent, no word of the answer or of the row (code, category, buttons)
// wraps, the page does not overflow, Esc returns the focus to the row's ✦, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { accountInterpretWords } from "../../../web/src/accounts/account-interpret.tsx";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import {
  button,
  httpSend,
  type Phase,
  runCase,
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

const phase: Phase = (name, started) => guiPhase("account-interpret", name, started);
const log = diagnostics("account-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const WIDTH = 390;
let address = "";
let filename = "";

const general = {
  ...{ company: "DEFAULT", category: "ASSET", normalSide: "DEBIT", purpose: "general" },
  ...{ controlModule: null, contraOf: null, manualAllowed: true, active: true, revision: 0 },
};
/** An AR control account, and fixed assets with a contra child on the credit side. */
const seeded = [
  {
    ...{ ...general, code: "1400", name: "Receivables", reportGroup: "receivables" },
    ...{ purpose: "control", controlModule: "AR", manualAllowed: false },
  },
  { ...general, code: "1600", name: "Equipment", reportGroup: "fixedAssets" },
  {
    ...{ ...general, code: "1602", name: "Depreciation", reportGroup: "fixedAssets" },
    ...{ normalSide: "CREDIT", contraOf: "1600" },
  },
];

/** The two rows walked and what the demo answer must quote for each. */
const walks = {
  control: { code: "1400", quotes: ["1400", "AR"] },
  contra: { code: "1602", quotes: ["1602", "1600"] },
} as const;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "account-interpret.sqlite");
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
  for (const account of seeded) await send("POST", "/api/v1/accounts", account);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Walk = { language: Language; teaching: boolean; walk: keyof typeof walks };

/** ✦ by keys on one row: the answer, the 390 px geometry, Esc and focus; nothing is written. */
async function interpretRow(page: Page, { language, teaching, walk }: Walk) {
  const guard = guardWrites(filename);
  try {
    const { code, quotes } = walks[walk];
    const words = accountInterpretWords[language];
    const row = tableRow(page, label(language, "master.title"), code);
    const opener = button(row, words.name(code));
    await page.getByText(words.privacy, { exact: true }).waitFor();
    await guard.unchanged(`interpreting ${code}`, async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "chartAccount", code, revision: 1 });
      const panel = interpretPanel(page, language);
      const disclosure = await panel.locator("details > summary").textContent();
      assert.ok(disclosure?.startsWith(words.privacy), "the page line opens the panel disclosure");
      await expectAnswer(panel, language, quotes, teaching);
      await expectOverlay(page, panel, WIDTH);
      await expectNoOverflow(page, `${code} at ${WIDTH} px`);
      await expectWordsWhole(panel.getByRole("article"), `${code} answer`);
      await page.screenshot({
        path: join(artifacts, `account-interpret-${language}-${walk}.png`),
        fullPage: true,
      });
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    await expectWordsWhole(row.getByRole("cell"), `${code} row`);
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
  "390 px, $language $theme, teaching $teaching: row ✦ explains a control and a contra account by keys",
  async ({ language, theme, teaching }) => {
    const name = `account-interpret-${language}`;
    await runCase(
      { launching: harness.launching, phase, log, name, language, theme },
      async (page) => {
        if (teaching) await teachingOn(page, language, theme);
        await page.setViewportSize({ width: WIDTH, height: 1000 });
        await page.goto(`${address}/#/accounts?company=DEFAULT`);
        await expectTheme(page, theme);
        for (const walk of ["control", "contra"] as const)
          await interpretRow(page, { language, teaching, walk });
      },
    );
  },
  120_000,
);
