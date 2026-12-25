// FAMA-99 (D1365): the capital structure page's item column at 390 px, the values on one line,
// the bold enterprise value and weighted average cost rows, the three tables side by side when
// they fit, theme-only colours, the shared calculator helpers it takes instead of its own (rule
// 30, P6) and the English page with the same figures. As FAMA-97's
// unequal-life-projects-layout.test.tsx.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma46CapitalStructure } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capitalStructureEn as en } from "../src/capital-structure/capital-structure-labels-en.ts";
import {
  afterTaxEbit,
  explain,
  open,
  planTable,
  planTables,
  rowsOf,
  sampleButton,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/capital-structure";
const pageCss = () =>
  source(`${pageDir}/capital-structure.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-99 capital structure layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px keeps the item column at least 8rem, wrapping between words, and every value on one line", () => {
    const css = pageCss();
    expect(css).toMatch(/\.csd-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.csd-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("sets the enterprise value and the weighted average cost, rows 4 and 5, in bold", () => {
    expect(pageCss()).toMatch(
      /\.csd-table tbody tr:is\(:nth-child\(4\), :nth-child\(5\)\) :is\(th, td\) \{\s*font-weight: 600;\s*\}/u,
    );
  });

  it("puts the three tables side by side when they fit, each in its own scroll wrapper", async () => {
    expect(pageCss()).toMatch(
      /\.csd-tables \{\s*display: grid;\s*grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 20rem\), 1fr\)\);/u,
    );
    await open("?sample=MA-46");
    const wrappers = [...document.querySelectorAll(".csd-tables > .csd-plan")].map((plan) =>
      plan.querySelector(":scope > .grid-wrap.scroll-hint > table.csd-table"),
    );
    expect(wrappers).toHaveLength(3);
    for (const table of wrappers) expect(table).toBeTruthy();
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
    await open("?sample=MA-46");
    const classes = [...document.querySelectorAll(".csd-results-body [class]")].flatMap((node) => [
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
      expect(text, file).not.toContain("capitalStructureClaims(");
      return [...text.matchAll(/calculateCapitalStructure\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-46", [], en);
    expect(screen.getByRole("heading", { name: en["csd.results"], level: 3 })).toBeTruthy();
    expect(planTables(en)).toEqual(rowsOf(ma46CapitalStructure, en, "en"));
    expect(planTable("plan2", en)[3]).toEqual(["Enterprise value", "38,125,000.00"]);
    expect(afterTaxEbit()).toBe("After-tax EBIT: 3,750,000.00");
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the capital structure decision");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-46");
    expect(screen.getByText(en["csd.privacy"])).toBeTruthy();
    expect(screen.getByText(en["csd.rounding"])).toBeTruthy();
  });
});
