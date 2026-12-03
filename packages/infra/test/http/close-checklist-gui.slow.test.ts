// AI-09 ACs 5 and 7 (D867): the close checklist in real Chrome over a real demo-AI server. The
// close preview of DEFAULT 2026-02 lists the open January and two drafts with their links; the
// interpret button and the links are reachable by Tab, Enter opens the demo answer that orders the
// steps, and Enter on a link follows it. None of it writes (all-table hash and PRAGMA data_version
// from an independent connection, since the served file's connections live in SqliteExecutor
// workers); saving a journal draft right after is the positive control.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { closeDraft } from "../support/close-checklist.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { httpCall, type Call } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("close-checklist", name, started);
const log = diagnostics("close-checklist");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const ai = interpretLabels.zh;
let address = "";
let filename = "";
let call: Call;

const saveDraft = (date: string) =>
  call("POST", "/api/v1/journals/drafts", { company: "DEFAULT", draft: closeDraft(date) });

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "close-checklist.sqlite");
  await seedIntentFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await saveDraft("2026-02-05");
  await saveDraft("2026-02-06");
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

async function openChecklist(page: Page) {
  await page.goto(`${address}/#/period-close?company=DEFAULT&month=2026-02`);
  await button(page, "预览结账").click();
  const checklist = page.getByRole("region", { name: "结账清单" });
  await visible(checklist.getByRole("link", { name: "未过账的凭证草稿" }));
  return checklist;
}

/** Enter on the focused interpret button, the demo answer in order, then Esc back to the button. */
async function interpretByKeyboard(page: Page) {
  await page.keyboard.press("Enter");
  const panel = page.getByRole("complementary", { name: ai.title, exact: true });
  await visible(panel);
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    button(panel, `✦ ${ai.demoSend}`).click(),
  ]);
  assert.deepEqual(sent.postDataJSON().scope, { kind: "close" });
  await visible(panel.getByText("先结 2026-01，最后处理 2 张草稿。", { exact: false }));
  assert.equal(await panel.getByRole("link").count(), 0, "the answer has no links");
  await panel.getByLabel(ai.question).focus();
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
}

test("checklist and interpretation by keyboard write nothing; saving a draft then writes", async () => {
  await runCase(zhRed("close-checklist"), async (page) => {
    const commits = watchCommits(filename);
    onTestFinished(commits.close);
    const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
    const before = state();
    const checklist = await openChecklist(page);
    assert.deepEqual(
      await checklist
        .getByRole("link")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
      ["#/period-close?company=DEFAULT&month=2026-01", "#/journals?company=DEFAULT"],
    );
    await button(checklist, "✦ AI 解读").focus();
    await interpretByKeyboard(page);
    assert.equal(await focused(page), "✦ AI 解读");
    await page.keyboard.press("Tab");
    assert.equal(await focused(page), "未结账的前期");
    await page.keyboard.press("Tab");
    assert.equal(await focused(page), "未过账的凭证草稿");
    await page.keyboard.press("Enter");
    await page.waitForURL(/#\/journals\?company=DEFAULT$/u);
    assert.deepEqual(state(), before, "the checklist and its interpretation write nothing");
    await saveDraft("2026-02-07");
    const after = state();
    assert.ok(after.hash !== before.hash && after.commits !== before.commits, "saving writes");
  });
}, 90_000);
