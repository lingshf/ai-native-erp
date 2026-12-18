// UI-18 step 8 (D1277): the companies page's textbook table has one "✦ Explain this example" per
// row, so the shared blocked-✦ checks (which find the only ✦ on the page) look inside one row.
import { screen, within } from "@testing-library/react";
import { expect } from "vitest";
import type { companyEn, companyZh } from "../src/ui/company-labels.ts";
import { press } from "./bank-reconciliation-support.ts";

type Text = typeof companyZh | typeof companyEn;

/** The table row of textbook sample `id`, found by its row header "<id> · <title>…". */
export const sampleRow = (id: string) =>
  screen
    .getByRole("rowheader", { name: new RegExp(`^${id} · `, "u") })
    .closest("tr") as HTMLElement;

/**
 * Checks the row's ✦ is blocked yet focusable, its accessible description is `reason` — the same
 * sentence the row's disabled "Open" is described by — and Enter and click leave it closed.
 */
export function expectRowExplainBlocked(id: string, t: Text, reason: string) {
  const row = within(sampleRow(id));
  const button = row.getByRole("button", { name: `✦ ${t["tb.explain"]}`, description: reason });
  expect(button.getAttribute("aria-disabled")).toBe("true");
  const open = row.getByRole("button", { name: `${t["co.open"]} ${id}` });
  const openReason = document.getElementById(open.getAttribute("aria-describedby") ?? "");
  expect(openReason?.textContent).toBe(reason);
  button.focus();
  expect(document.activeElement).toBe(button);
  press("Enter");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  return button;
}
