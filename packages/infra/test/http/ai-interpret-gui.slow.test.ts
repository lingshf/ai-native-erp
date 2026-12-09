// AI-04 AC5 (D836, D852): the report page's "✦ AI interpret" panel in real Chrome. Off: only the
// setup guide, question and send disabled, Esc returns focus to the button. Demo: badge, the data
// disclosure, and the fixed scripted answer sent for the page's company, month and stage. Pinned:
// a watermarked report never offers AI, since AI reads current balances (D852 ①).
// AI-25 (D1088): the ledger's ✦ sends its pinned snapshot, keeps every word whole at 390 px, and
// after a rename answers 409 until "refresh" pins the newer account revision (R3 screenshots).
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { ledgerInterpretWords } from "../../../web/src/ledger-reports/ledger-interpret.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { step } from "../support/ai-interpret.ts";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  expectWordsWhole,
  LEDGER,
  renameLedgerAccount,
  seedLedgerAccount,
  shoot,
} from "../support/ledger-interpret-gui.ts";
import { httpCall, postStep, trialReport } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-interpret", name, started);
const log = diagnostics("ai-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const text = interpretLabels.zh,
  status = aiStatusLabels.zh;
const REPORT = "/#/ledger-reports?company=DEFAULT&month=2026-01&stage=adjusted";
let off = "";
let demo = "";
/** The ledger account's own revision, for its rename; the snapshot's `accountRevision` is the page's. */
let ledgerRevision = 0;

async function serve(name: string) {
  const filename = join(harness.directory, `${name}.sqlite`);
  await seedIntentFile(filename);
  return await (await serveFile(harness.webRoot, servers, filename)).listen();
}

beforeAll(async () => {
  const started = performance.now();
  off = await serve("off");
  vi.stubEnv("AI_PROVIDER", "demo");
  demo = await serve("demo");
  ledgerRevision = await seedLedgerAccount(httpCall(demo));
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const panel = (page: Page) => page.getByRole("complementary", { name: text.title, exact: true });

/** Opens the January adjusted report, then the panel from the toolbar button. */
async function openPanel(page: Page, address: string) {
  await page.goto(`${address}${REPORT}`);
  const opener = button(page, "✦ AI 解读");
  await opener.click();
  await visible(panel(page));
  return opener;
}

test("off: the panel shows only the setup guide with the question disabled; Esc returns focus", async () => {
  await runCase(zhRed("ai-interpret-off"), async (page) => {
    const opener = await openPanel(page, off);
    await visible(panel(page).getByRole("link", { name: status.off, exact: true }));
    assert.equal(await panel(page).getByLabel(text.question).isDisabled(), true);
    assert.equal(await button(panel(page), `✦ ${text.send}`).isDisabled(), true);
    assert.equal(await panel(page).getByText(status.demo).count(), 0);
    await page.keyboard.press("Escape");
    await panel(page).waitFor({ state: "detached" });
    assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
  });
}, 60_000);

test("demo: the scripted answer for the page's scope, with the badge and the disclosure", async () => {
  await runCase(zhRed("ai-interpret-demo"), async (page) => {
    await openPanel(page, demo);
    await visible(panel(page).getByText(status.demo).first());
    await visible(panel(page).getByText(text.scopes.statements.summary));
    await panel(page).getByText(text.scopes.statements.summary).click();
    await visible(panel(page).getByText(/教学模式开关与界面语言/u));
    await panel(page).getByLabel(text.question).fill("  本月利润为什么是零？ ");
    const [sent] = await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
      button(panel(page), `✦ ${text.demoSend}`).click(),
    ]);
    assert.deepEqual(sent.postDataJSON(), {
      company: "DEFAULT",
      month: "2026-01",
      scope: { kind: "statements", stage: "adjusted" },
      question: "本月利润为什么是零？",
      teaching: false,
      language: "zh",
    });
    const answer = panel(page).getByRole("article");
    await visible(answer.getByText(/^演示解读：/u));
    await visible(answer.getByText(status.demo));
    await visible(answer.getByText(text.boundary));
    assert.equal(await answer.getByText(/会计原理/u).count(), 0);
  });
}, 60_000);

test("pinned: no AI on a watermarked report, even after a later posting; refresh brings it back", async () => {
  await runCase(zhRed("ai-interpret-pinned"), async (page) => {
    const call = httpCall(demo);
    const live = await trialReport(call, "DEFAULT", "2026-01", "adjusted");
    const pinned = `${REPORT}&watermark=${live.watermark}&accountRevision=${live.accountRevision}`;
    await page.goto(`${demo}${pinned}`);
    await visible(page.getByText(`账簿水位: ${live.watermark}`));
    assert.equal(await button(page, "✦ AI 解读").count(), 0);
    await postStep(call, "DEFAULT", step("PIN", "2026-01-20", "1000", "4000", "100.00"));
    await page.reload();
    await visible(button(page, "刷新为最新账簿"));
    assert.equal(await button(page, "✦ AI 解读").count(), 0);
    await button(page, "刷新为最新账簿").click();
    await visible(button(page, "✦ AI 解读"));
    assert.equal(new URL(page.url()).hash.includes("watermark"), false);
  });
}, 60_000);

// ---- AI-25 (D1088): the ledger's ✦ ----

const ledgerOpener = (page: Page, language: Language) =>
  button(page, `✦ ${ledgerInterpretWords[language]}`);

/** Sends from the open ledger panel; returns the request body and the panel. */
async function sendLedger(page: Page, language: Language) {
  const aside = page.getByRole("complementary", {
    name: interpretLabels[language].title,
    exact: true,
  });
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    button(aside, `✦ ${interpretLabels[language].demoSend}`).click(),
  ]);
  return { body: sent.postDataJSON(), aside };
}

const ledgerCases = [
  { language: "zh", theme: "red" },
  { language: "en", theme: "green" },
] as const;

test.each(ledgerCases)(
  "ledger ($language, $theme): ✦ sends the pinned snapshot and shows the answer",
  async ({ language, theme }) => {
    const name = `ledger-${language}-${theme}`;
    await runCase({ ...zhRed(name), language, theme }, async (page) => {
      await page.goto(`${demo}${LEDGER}`);
      await ledgerOpener(page, language).click();
      await shoot(page, `${name}-opener`);
      const { body, aside } = await sendLedger(page, language);
      const hash = new URLSearchParams(new URL(page.url()).hash.split("?")[1]);
      assert.equal(body.scope.kind, "ledgerAccount");
      assert.equal(String(body.scope.watermark), hash.get("watermark"));
      assert.equal(String(body.scope.accountRevision), hash.get("accountRevision"));
      await visible(aside.getByRole("article"));
      await shoot(page, `${name}-answer`);
    });
  },
  60_000,
);

test("ledger at 390 px: no word or amount of the answer or the filters splits; no overflow", async () => {
  await runCase(zhRed("ledger-390"), async (page) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${demo}${LEDGER}`);
    await ledgerOpener(page, "zh").click();
    const { aside } = await sendLedger(page, "zh");
    await visible(aside.getByRole("article"));
    await expectWordsWhole(aside.getByRole("article"), "answer at 390 px");
    await expectWordsWhole(page.locator(".filter-bar"), "filters at 390 px");
    await expectNoOverflow(page, "ledger at 390 px");
    await shoot(page, "390");
  });
}, 60_000);

test("ledger rename: the send fails with the error bar; refresh pins the newer revision", async () => {
  await runCase(zhRed("ledger-409"), async (page) => {
    await page.goto(`${demo}${LEDGER}`);
    await ledgerOpener(page, "zh").click();
    ledgerRevision = await renameLedgerAccount(httpCall(demo), ledgerRevision);
    const first = await sendLedger(page, "zh");
    await visible(first.aside.getByText(label("zh", "ai.error")));
    await shoot(page, "409");
    await button(page, label("zh", "ledger.refresh")).click();
    await ledgerOpener(page, "zh").click();
    const second = await sendLedger(page, "zh");
    await visible(second.aside.getByRole("article"));
    assert.equal(second.body.scope.watermark, first.body.scope.watermark);
    assert.ok(second.body.scope.accountRevision > first.body.scope.accountRevision);
  });
}, 60_000);
