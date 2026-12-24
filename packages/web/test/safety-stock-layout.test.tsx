// FAMA-93 (D1348): the safety stock page's label column at 390 px, theme-only colours, the shared
// calculator helpers it takes instead of its own (rule 30, P6) and the English page with the same
// figures. As FAMA-91's working-capital-financing-layout.test.tsx.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma43SafetyStock } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import {
  explain,
  lowestRowsOf,
  lowestTable,
  open,
  optionRowsOf,
  optionsTable,
  sampleButton,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/safety-stock";
const pageCss = () => source(`${pageDir}/safety-stock.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-93 safety stock layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words, keeps every value on one line and pads cells 4 px", () => {
    const css = source(`${pageDir}/safety-stock.css`);
    expect(css).toMatch(
      /\.ss-table :is\(th, td\),\s*\.ss-unbroken \{\s*white-space: nowrap;\s*\}/u,
    );
    expect(css).toMatch(
      /\.grid\.ss-table :is\(th, td\) \{\s*padding-inline: var\(--space-1\);\s*\}/u,
    );
    expect(css).toMatch(
      /\.ss-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("keeps each demand level beside its probability at 390 px", () => {
    expect(pageCss()).toMatch(
      /\.ss-levels \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);\s*\}/u,
    );
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])color\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, value] of colours) expect(value).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
    for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
      expect(tokens, variable).toContain(`${variable}:`);
  });

  it("colours no value: the result has no class that marks a sign", async () => {
    await open("?sample=MA-43");
    const classes = [...document.querySelectorAll(".ss-results-body [class]")].flatMap((node) => [
      ...node.classList,
    ]);
    expect(classes.filter((name) => /neg|pos|danger|success|red|green/iu.test(name))).toEqual([]);
  });

  it("takes the reason and the deep link only from the shared calculator page and calculates once (rule 30, P6)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("safetyStockClaims(");
      return [...text.matchAll(/calculateSafetyStock\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-43", [], en);
    expect(screen.getByRole("heading", { name: en["ss.results"], level: 3 })).toBeTruthy();
    expect(optionsTable(en)).toEqual(optionRowsOf(ma43SafetyStock, en, "en"));
    expect(lowestTable(en)).toEqual(lowestRowsOf(ma43SafetyStock, en, "en"));
    expect(optionsTable(en)[1]?.[0]).toBe("10.00 (lowest)");
    const unbroken = [...document.querySelectorAll<HTMLElement>(".ss-table tbody th span")];
    expect(unbroken.map((span) => [span.textContent, span.className])).toEqual([
      ["lead-time", "ss-unbroken"],
    ]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the safety stock");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-43");
    expect(screen.getByText(en["ss.privacy"])).toBeTruthy();
    expect(screen.getByText(en["ss.rounding"])).toBeTruthy();
  });

  it("keeps the Chinese lowest marker with its figure on one line (D1253 ①)", async () => {
    await open("?sample=MA-43");
    const unbroken = [...document.querySelectorAll<HTMLElement>(".ss-table tbody th span")];
    expect(unbroken.map((span) => [span.textContent, span.className])).toEqual([
      ["10.00（最低）", "ss-unbroken"],
    ]);
  });
});
