// AI-22 (D1067) AC8: the costing walkthroughs' last step — ✦ "explain this posting" on the run's
// detail, opened and closed by keys, answered by the demo AI with its badge, beside the run's lines.
import assert from "node:assert/strict";
import type { Frame, Locator, Page, Response } from "playwright";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { costingText } from "../../../web/src/costing-posting/costing-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectClear, expectOverlay } from "./ai-interpret-layout.ts";
import { button } from "./business-events-gui.ts";
import { interpretByKeys } from "./costing-posting-gui.ts";
import { activate } from "./trade-gui/keyboard.ts";

type Flow = { language: Language; teaching: boolean };
export const reversedQuote = { zh: "已冲销", en: "has been reversed" } as const;

const runDetailUrl = /#\/costing-postings\/[0-9a-f-]{36}\?/u;

type Stamped<T> = { value: T; at: number };

/** The first event `match` accepts, with `performance.now()` read when Playwright emits it. */
async function stampedEvent<T>(
  waitForEvent: (predicate: (value: T) => boolean) => Promise<T>,
  match: (value: T) => boolean,
): Promise<Stamped<T>> {
  let at = Number.NaN;
  const value = await waitForEvent((candidate) => {
    if (!match(candidate)) return false;
    at = performance.now();
    return true;
  });
  return { value, at };
}

/**
 * [Post] by keys, then the run's detail URL. FLAKY-08 (D1235): the route changes only after the
 * server writes the run, which can outlast expect.poll's 1 s default, so both waits are armed
 * before the key press and use Playwright's 30 s default. The log stamps the confirm response and
 * the main frame's navigation when each event fires, measured from `activate`'s return (the old
 * 1 s window's start); a negative value means the event fired before `activate` returned.
 */
export async function postRun(page: Page, post: Locator, scenario: string) {
  const responded = stampedEvent<Response>(
    (predicate) => page.waitForResponse(predicate),
    (response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname.endsWith("/costing-postings"),
  );
  const navigated = stampedEvent<Frame>(
    (predicate) => page.waitForEvent("framenavigated", { predicate }),
    (frame) => frame === page.mainFrame() && runDetailUrl.test(frame.url()),
  );
  // A failed key press or post leaves this wait pending; it is still awaited below on success.
  navigated.catch(() => undefined);
  const [response, activated] = await Promise.all([
    responded,
    activate(page, post).then(() => performance.now()),
  ]);
  const status = response.value.status();
  assert.ok(response.value.ok(), `the costing post answers 2xx, got ${status}`);
  const navigation = await navigated;
  assert.match(page.url(), runDetailUrl);
  const sinceActivated = (event: Stamped<unknown>) => Math.round(event.at - activated);
  const timing = {
    status,
    responseMs: sinceActivated(response),
    urlMs: sinceActivated(navigation),
  };
  console.info(JSON.stringify({ event: "costing-post-timing", scenario, ...timing }));
}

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
