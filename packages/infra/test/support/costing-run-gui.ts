// AI-22 (D1067) AC8: the costing walkthroughs' last step — ✦ "explain this posting" on the run's
// detail, opened and closed by keys, answered by the demo AI with its badge, beside the run's lines.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { costingText } from "../../../web/src/costing-posting/costing-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectClear, expectOverlay } from "./ai-interpret-layout.ts";
import { button } from "./business-events-gui.ts";
import { interpretByKeys } from "./costing-posting-gui.ts";

type Flow = { language: Language; teaching: boolean };
export const reversedQuote = { zh: "已冲销", en: "has been reversed" } as const;

/** The demo badge on the answer; the run's lines clear of the panel, or at 390 px under it. */
async function expectBeside(page: Page, panel: Locator, run: Locator, language: Language) {
  const badge = panel.getByRole("article").getByText(aiStatusLabels[language].demo);
  assert.equal(await badge.count(), 1, "the answer carries the Demo AI badge");
  const width = page.viewportSize()?.width ?? 0;
  if (width <= 390) return expectOverlay(page, panel, width);
  const lines = run.getByRole("table", { name: costingText(language)("costing.lines") });
  await expectClear(lines, panel, "costingRun lines");
}

/** On the open run's detail: ✦ by keys sends the costingRun scope; the answer quotes `quotes`. */
export async function interpretRun(page: Page, flow: Flow, quotes: readonly string[]) {
  const run = page.locator("section[aria-labelledby='costing-run']");
  const opener = button(run, `✦ ${costingText(flow.language)("costing.explainRun")}`);
  await interpretByKeys(page, opener, flow, {
    scope: "costingRun",
    quotes,
    beside: (panel) => expectBeside(page, panel, run, flow.language),
  });
}
