// FAMA-69 (D1271) AC #16 readability ②: at 1440 × 900 and 1440 × 1000, with ✦ open, the panel
// title, ✦ and the effect table's first row sit inside the viewport, and the row's figures end
// inside their frame and left of the panel (`expectInView`); once on the sample, once on w2.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type AccountingPolicyChangeSampleInputs,
  fa36AccountingPolicyChange,
  fa36Contrasts,
} from "@erp/core/textbook";
import { accountingPolicyChangeZh as zh } from "../../../web/src/accounting-policy-change/accounting-policy-change-labels.ts";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { expectInView } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

const WIDTH = 1440;
const HEIGHTS = [900, 1000] as const;
const cases = [
  { name: "sample", inputs: fa36AccountingPolicyChange.inputs },
  { name: "w2", inputs: fa36Contrasts.w2.inputs },
] as const;

/** `target`'s box lies wholly inside the viewport, below the sticky app bar (`--appbar-h`). */
export async function expectInViewport(target: Locator, name: string) {
  const box = await target.evaluate((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(document.documentElement);
    const appBar = Number.parseFloat(style.getPropertyValue("--appbar-h"));
    return { top, bottom, left, right, appBar, width: innerWidth, height: innerHeight };
  });
  const inside =
    box.top >= box.appBar && box.left >= 0 && box.bottom <= box.height && box.right <= box.width;
  assert.ok(inside, `${name}: outside the viewport ${JSON.stringify(box)}`);
}

/** ✦ opened by keyboard; title, ✦ and first row in view; then collapsed again by Esc. */
async function expectOpenInView(page: Page, writes: WriteGuard, at: string) {
  const opener = button(page, zh["apc.explain"]);
  const firstRow = page.locator(".apc-table tbody tr").first();
  await writes.unchanged(at, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, "zh");
    await visible(panel);
    await firstRow.scrollIntoViewIfNeeded();
    await expectInViewport(panel.locator("#ai-interpret-title"), `${at} panel title`);
    await expectInViewport(opener, `${at} ✦`);
    await expectInViewport(firstRow, `${at} first row`);
    await expectInView(firstRow, panel, `${at} first row`);
    await tabTo(page, button(panel, interpretLabels.zh.collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
}

/** Both heights × {sample, w2}, each filled by `fill`; the viewport is restored afterwards. */
export async function expectFa36InView(
  page: Page,
  writes: WriteGuard,
  fill: (inputs: AccountingPolicyChangeSampleInputs) => Promise<void>,
) {
  const viewport = page.viewportSize();
  try {
    for (const height of HEIGHTS) {
      await page.setViewportSize({ width: WIDTH, height });
      for (const { name, inputs } of cases) {
        await fill(inputs);
        await expectOpenInView(page, writes, `FA-36 ${name} ${WIDTH}×${height}`);
      }
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}
