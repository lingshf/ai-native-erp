// GL-COST-03: keyboard steps for the cost posting GUI slow tests — a radio by arrow keys, the
// sidebar link, and one ✦ round trip (open, demo answer, Esc, focus back). The GL-COST-01/02 tests
// keep their own copies unchanged (D1060 AC10).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow } from "./ai-interpret-layout.ts";
import { button } from "./business-events-gui.ts";
import { demoSend, expectAnswer, interpretPanel } from "./textbook-walkthrough.ts";
import { isFocused } from "./textbook-walkthrough-keys.ts";
import { activate, tabTo } from "./trade-gui/keyboard.ts";

/** Tab into the radio group (its checked radio, else its first), then arrow keys until `value` is checked. */
export async function pickRadio(page: Page, name: string, value: string) {
  const group = page.locator(`input[type=radio][name="${name}"]`);
  const target = page.locator(`input[type=radio][name="${name}"][value="${value}"]`);
  const current = page.locator(`input[type=radio][name="${name}"]:checked`);
  await tabTo(page, (await current.count()) ? current : group.first());
  for (let step = 0; step < (await group.count()) && !(await target.isChecked()); step++)
    await page.keyboard.press("ArrowDown");
  assert.ok(await target.isChecked(), `${name} = ${value} by arrow keys`);
}

export async function openCostingPostings(page: Page, language: Language) {
  const nav = page.getByRole("navigation", { name: label(language, "shell.navigation") });
  await activate(page, nav.getByRole("link", { name: label(language, "shell.costingPostings") }));
}

/** Tab to the opener, Enter, run the demo by keys and check the answer; Esc closes the panel. */
export async function interpretByKeys(
  page: Page,
  opener: Locator,
  { language, teaching }: { language: Language; teaching: boolean },
  expected: {
    scope: string;
    quotes: readonly string[];
    beside?: (panel: Locator) => Promise<void>;
  },
) {
  await tabTo(page, opener);
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    (async () => {
      await page.keyboard.press("Enter");
      await activate(page, demoSend(interpretPanel(page, language), language));
    })(),
  ]);
  assert.equal(sent.postDataJSON().scope.kind, expected.scope);
  const panel = interpretPanel(page, language);
  await expectAnswer(panel, language, expected.quotes, teaching);
  await expected.beside?.(panel);
  await expectNoOverflow(page, expected.scope);
  await tabTo(page, button(panel, interpretLabels[language].collapse));
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  assert.ok(await isFocused(opener), "focus returns to ✦");
}
