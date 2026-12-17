// UI-18 (D1226 ②): shared checks for an asset page's ✦ when the inputs block it. The ✦ stays in
// the Tab order, its accessible description is the visible reason, Enter and click do nothing, and
// an open panel closes once the inputs stop being valid.
import { fireEvent, screen } from "@testing-library/react";
import { expect } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { press, tabTo } from "./bank-reconciliation-support.ts";

export type Language = "zh" | "en";

export interface BlockedExplain {
  language: Language;
  /** The ✦ button's label, without the ✦. */
  label: string;
  /** The id of the visible reason beside the ✦. */
  reasonId: string;
  /** The reason the page shows while the ✦ is blocked. */
  reason: string;
}

const panel = (language: Language) =>
  screen.queryByRole("complementary", { name: interpretLabels[language].title });

/** The ✦ labelled `label`, found by its accessible description too; throws unless that is `reason`. */
export const explainDescribedBy = (label: string, reason: string) =>
  screen.getByRole("button", { name: `✦ ${label}`, description: reason });

/** Tabs to the blocked ✦ and checks its description is the reason the page shows. */
export function expectBlockedAndDescribed(page: BlockedExplain) {
  const button = tabTo(`✦ ${page.label}`);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(document.getElementById(page.reasonId)?.textContent).toBe(page.reason);
  expect(explainDescribedBy(page.label, page.reason)).toBe(button);
  return button;
}

/**
 * Enter on the focused ✦ and a click both leave the panel closed. The panel is lazy, so its absence
 * alone proves little; `aria-expanded` is checked after each action, or a click that opened it and
 * a second that closed it would pass.
 */
export function expectActivationIgnored(page: BlockedExplain, button: HTMLElement) {
  press("Enter");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(panel(page.language)).toBeNull();
}

/** Opens the panel from the ✦, breaks the inputs, and checks the panel closes. */
export async function expectPanelClosesWhenBlocked(page: BlockedExplain, invalidate: () => void) {
  fireEvent.click(screen.getByRole("button", { name: `✦ ${page.label}` }));
  expect(
    await screen.findByRole("complementary", { name: interpretLabels[page.language].title }),
  ).toBeTruthy();
  invalidate();
  expect(panel(page.language)).toBeNull();
  expect(document.getElementById(page.reasonId)?.textContent).toBe(page.reason);
}
