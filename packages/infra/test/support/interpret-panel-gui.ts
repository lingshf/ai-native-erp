// FAMA-93 (D1348): ✦'s panel opened by keyboard, for any calculator page's GUI test. The page
// passes its own ✦; new pages use this instead of copying a page's `withPanel`.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

/** `star` opened by keyboard without sending, `whileOpen` checked, then Esc with focus back. */
export async function withStarPanel(
  page: Page,
  writes: WriteGuard,
  star: Locator,
  { language, at }: { language: Language; at: string },
  whileOpen: (panel: Locator) => Promise<void>,
) {
  await writes.unchanged(at, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}
