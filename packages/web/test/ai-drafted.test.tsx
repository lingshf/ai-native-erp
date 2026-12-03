import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  type OpenPage,
  openInvoice,
  openJournal,
  openOrder,
  openQuote,
} from "./support/ai-drafted-pages.tsx";
import { setLanguage } from "./support/ai-origin.ts";
import { setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";

// AI-10 AC9 (D870): the "AI drafted" label on lists (✦ beside the document number) and detail
// views (a badge whose tip a keyboard user reaches), for all four document types.
setUpInvoicePageTests();
afterEach(() => window.history.replaceState(null, "", "/"));

const words = {
  zh: { name: "AI 起草", tip: "由 AI 候选填入，经你核对后保存" },
  en: { name: "AI drafted", tip: "Filled from an AI candidate and saved after your review" },
} as const;
const pages: [string, OpenPage][] = [
  ["journal", openJournal],
  ["order", openOrder],
  ["quote", openQuote],
  ["invoice", openInvoice],
];

function expectFocusableWithTip(badge: HTMLElement, tip: string) {
  expect(badge.tabIndex).toBe(0);
  badge.focus();
  expect(document.activeElement).toBe(badge);
  const describedBy = badge.getAttribute("aria-describedby") ?? "";
  const tooltip = document.getElementById(describedBy);
  expect(tooltip?.getAttribute("role")).toBe("tooltip");
  expect(tooltip?.textContent).toBe(tip);
}

describe.each(["zh", "en"] as const)("AI drafted label in %s (AC9)", (language) => {
  const { name, tip } = words[language];

  it.each(pages)("%s: the list ✦ and the detail badge show when aiFilled", async (_, open) => {
    setLanguage(language);
    const page = await open(language, true);
    const mark = await within(page.table).findByRole("img", { name });
    expect(mark.textContent).toBe("✦");
    expect(mark.closest("td")?.textContent).toContain(page.number);
    const detail = await page.openDetail();
    const badge = await within(detail).findByRole("img", { name });
    expect(badge.textContent).toBe(`✦ ${name}`);
    expectFocusableWithTip(badge, tip);
  });
});

it.each(pages)("%s: no mark and no badge when aiFilled is false", async (_, open) => {
  setLanguage("zh");
  const page = await open("zh", false);
  const detail = await page.openDetail();
  expect(within(page.table).queryByRole("img", { name: words.zh.name })).toBeNull();
  expect(within(detail).queryByRole("img", { name: words.zh.name })).toBeNull();
  expect(document.querySelector(".ai-drafted, .ai-drafted-mark")).toBeNull();
});

it("styles the badge and mark with theme variables only", () => {
  const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
  const css = source("../src/ai-drafted.css").replace(/\/\*[\s\S]*?\*\//gu, "");
  const tokens = source("../src/theme/tokens.css");
  expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
  expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
  const colours = [
    ...css.matchAll(/(?:^|[;{\s])(color|background|border(?:-color)?)\s*:([^;]+);/gu),
  ];
  expect(colours.length).toBeGreaterThan(0);
  for (const [, property, value] of colours)
    expect(`${property}:${value}`).toMatch(/var\(--color-[a-z-]+\)/u);
  for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
    expect(tokens, variable).toContain(`${variable}:`);
});
