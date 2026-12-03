// AI-10 AC1/AC9 (D870): in real Chrome over a demo-AI server, the command bar's journal candidate
// is filled, an amount is edited and the draft is saved and posted; the save request carries
// `aiFilled`, the posted detail shows the "✦ AI 起草" badge (Tab shows its tip) and the posted list
// marks the row's source reference with ✦. A journal entered by hand shows neither.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { ask, bar, filledText, openBar, text } from "../support/ai-command-gui.ts";
import {
  button,
  clickAndAwaitPost,
  draftJournal,
  type Phase,
  runCase,
  type T,
  visible,
} from "../support/business-events-gui.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("ai-journal-origin", name, started);
const log = diagnostics("ai-journal-origin");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  const filename = join(harness.directory, "origin.sqlite");
  await seedIntentFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const drafted = { name: "AI 起草", exact: true } as const;
const marks = (page: Page) => page.getByRole("table").getByRole("img", drafted);

/** Presses Tab until `target` has focus (AC9: the badge is reachable by keyboard). */
async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 80; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  assert.fail("the badge is not reachable by Tab");
}

/** Previews the open draft and confirms it; the posted list is shown. */
async function post(page: Page, t: T) {
  await button(page, t("journal.preview")).click();
  const dialog = page.getByRole("dialog", { name: t("journal.previewTitle") });
  await visible(dialog);
  await clickAndAwaitPost(button(dialog, t("journal.confirm")), /^\/api\/v1\/journals\/confirm$/u);
  await dialog.waitFor({ state: "detached" });
}

test("an AI-filled, edited journal is saved and posted with the badge and the list ✦", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "ai-journal-origin",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      await openBar(page, address, t);
      await button(await ask(page, aiIntentDemoExamples.zh[0], text.journal), text.fill).click();
      await bar(page).waitFor({ state: "detached" });
      await visible(page.getByText(filledText));
      const amount = (index: number, column: "journal.debit" | "journal.credit") =>
        page.getByLabel(`${t("journal.line")} ${index} ${t(column)}`, { exact: true });
      await amount(1, "journal.debit").fill("88.00");
      await amount(2, "journal.credit").fill("88.00");
      const [saved] = await Promise.all([
        page.waitForRequest(
          (request) =>
            request.method() === "POST" && /\/api\/v1\/journals\/drafts$/u.test(request.url()),
        ),
        button(page, t("journal.save")).click(),
      ]);
      assert.equal(saved.postDataJSON().aiFilled, true);
      await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
      await post(page, t);

      await visible(marks(page));
      assert.equal(await marks(page).count(), 1);
      await page
        .getByRole("button", { name: new RegExp(`^${t("journal.view")} AI-`, "u") })
        .click();
      const badge = page.locator(".jv-detail").getByRole("img", drafted);
      await tabTo(page, badge);
      await visible(page.getByRole("tooltip").getByText("由 AI 候选填入，经你核对后保存"));

      const manual = await draftJournal(page, address, t, { sourceRef: "MANUAL-1", memo: "手工" });
      await clickAndAwaitPost(
        button(manual, t("journal.confirm")),
        /^\/api\/v1\/journals\/confirm$/u,
      );
      await manual.waitFor({ state: "detached" });
      await button(page, t("journal.refresh")).click();
      await visible(page.getByRole("cell", { name: "MANUAL-1", exact: true }));
      assert.equal(await marks(page).count(), 0, "a hand-entered journal has no ✦");
    },
  );
}, 90_000);
