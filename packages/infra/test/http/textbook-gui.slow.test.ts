// FAMA-01 (D848, acceptance item 4): FA-1's AI touchpoint in real Chrome with AI_PROVIDER=demo.
// Every other step is posted over HTTP; on the journals page the demo AI drafts step 5 from the
// sample's prompt, the candidate is adopted (fill only) and the test saves and confirms it. The
// trials, statements and close then equal the sample's hand-calculated constants, as in
// scenarios/textbook/fa1-service-cycle.test.ts.
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import {
  button,
  clickAndAwaitPost,
  type Phase,
  runCase,
  type T,
  visible,
} from "../support/business-events-gui.ts";
import { expectCycleResults } from "../support/textbook-expect.ts";
import {
  type Call,
  createSampleCompany,
  httpCall,
  migrateFile,
  postStep,
} from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA1";
const phase: Phase = (name, started) => guiPhase("textbook", name, started);
const log = diagnostics("textbook");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const touchpoint = sample.steps.find(({ id }) => id === sample.aiTouchpoint.step);
let address = "";
let call: Call;

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  const filename = join(harness.directory, "textbook.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await createSampleCompany(call, COMPANY, sample);
  for (const step of sample.steps) if (step !== touchpoint) await postStep(call, COMPANY, step);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** New journal dated on the step's day, then the demo AI drafts it from the sample's prompt. */
async function draftWithAi(page: Page, t: T) {
  await page.goto(`${address}/#/journals?company=${COMPANY}`);
  await button(page, t("journal.new")).click();
  await page.getByLabel(t("journal.date"), { exact: true }).fill(touchpoint?.date ?? "");
  const panel = page.getByRole("region", { name: t("ai.title"), exact: true });
  await panel.getByLabel(t("ai.prompt"), { exact: true }).fill(sample.aiTouchpoint.prompt);
  await button(panel, aiStatusLabels.zh.send).click();
  const adopt = button(panel, t("ai.adopt"));
  await visible(adopt);
  await adopt.click();
}

test("FA-1 step 5 drafted by the demo AI on the journals page; the month still matches (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "textbook-fa1-ai",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      await draftWithAi(page, t);
      await button(page, t("journal.save")).click();
      await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
      await button(page, t("journal.preview")).click();
      const dialog = page.getByRole("dialog", { name: t("journal.previewTitle") });
      await visible(dialog);
      await clickAndAwaitPost(
        button(dialog, t("journal.confirm")),
        /^\/api\/v1\/journals\/confirm$/,
      );
    },
  );
  await expectCycleResults(call, COMPANY, sample);
}, 60_000);
