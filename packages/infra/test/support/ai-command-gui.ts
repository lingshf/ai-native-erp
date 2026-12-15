import assert from "node:assert/strict";
import type { Page } from "playwright";
import { aiCommandLabels } from "../../../web/src/ai-command/ai-command-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { button, type T, visible } from "./business-events-gui.ts";

// AI-02 / AI-03 (D851, D853): the Ctrl+K command bar in real Chrome, shared by its GUI tests.
export const text = aiCommandLabels.zh,
  status = aiStatusLabels.zh;
/** The "filled by AI" bar on a target page (ai-fill.tsx). */
export const filledText = "✦ 这些内容由 AI 填写，请核对后保存";
/** The notice of a hand-off refused while a document is being submitted (ai-fill.tsx). */
export const lockedText = "AI 内容未填入：当前单据正在提交，完成后请重新填入。";

export const bar = (page: Page) => page.getByRole("dialog", { name: text.title, exact: true });
export const prompt = (page: Page) => bar(page).getByLabel(text.prompt, { exact: true });

/**
 * Opens the journals page with "New journal" focused, then the bar with Ctrl+K: a Ctrl+K before the
 * workspace is up opens nothing. `title` is the bar's title in the case's language.
 */
export async function openBar(page: Page, address: string, t: T, title: string = text.title) {
  await page.goto(`${address}/#/journals?company=DEFAULT`);
  const opener = button(page, t("journal.new"));
  await opener.focus();
  await page.keyboard.press("Control+K");
  await visible(page.getByRole("dialog", { name: title, exact: true }));
  return opener;
}

/** Sends `example` for January 2026 and waits for the result section titled `title`. */
export async function ask(page: Page, example: string, title: string) {
  await bar(page).getByLabel(text.month, { exact: true }).fill("2026-01");
  await button(bar(page), example).click();
  assert.equal(await prompt(page).inputValue(), example);
  return send(page, title);
}

/** Types `request` (not one of the examples) for January 2026; waits like `ask`. */
export async function askTyped(page: Page, request: string, title: string) {
  await bar(page).getByLabel(text.month, { exact: true }).fill("2026-01");
  await prompt(page).fill(request);
  return send(page, title);
}

async function send(page: Page, title: string) {
  await button(bar(page), `✦ ${status.send}`).click();
  const result = bar(page).getByRole("region", { name: title, exact: true });
  await visible(result);
  return result;
}
