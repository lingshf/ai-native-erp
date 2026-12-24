// FAMA-95 (D1353): the gradual supply page's item column at 390 px, the values on one line, the
// bold total row, theme-only colours, the shared calculator helpers it takes instead of its own
// (rule 30, P6) and the English page with the same figures. As FAMA-93's
// safety-stock-layout.test.tsx.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma44GradualSupply } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gradualSupplyEn as en } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import { explain, open, resultTable, rowsOf, sampleButton } from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/gradual-supply";
const pageCss = () => source(`${pageDir}/gradual-supply.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-95 gradual supply layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px keeps the item column at least 8rem, wrapping between words, and every value on one line", () => {
    const css = pageCss();
    expect(css).toMatch(/\.gs-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.gs-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("sets the total cost, the table's last row, in bold", () => {
    expect(pageCss()).toMatch(
      /\.gs-table tbody tr:last-child :is\(th, td\) \{\s*font-weight: 600;\s*\}/u,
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
    await open("?sample=MA-44");
    const classes = [...document.querySelectorAll(".gs-results-body [class]")].flatMap((node) => [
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
      expect(text, file).not.toContain("gradualSupplyClaims(");
      return [...text.matchAll(/calculateGradualSupply\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-44", [], en);
    expect(screen.getByRole("heading", { name: en["gs.results"], level: 3 })).toBeTruthy();
    expect(resultTable(en)).toEqual(rowsOf(ma44GradualSupply, en, "en"));
    expect(resultTable(en)[2]).toEqual(["Delivery days per lot", "60.00", "—"]);
    expect(resultTable(en)[7]?.[0]).toBe("Add: acquisition cost");
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret gradual supply and make-or-buy");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-44");
    expect(screen.getByText(en["gs.privacy"])).toBeTruthy();
    expect(screen.getByText(en["gs.rounding"])).toBeTruthy();
  });
});
