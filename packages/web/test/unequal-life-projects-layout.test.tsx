// FAMA-97 (D1362): the unequal-life projects page's item column at 390 px, the values on one
// line, the bold annuity and common-period rows, theme-only colours, the shared calculator helpers
// it takes instead of its own (rule 30, P6) and the English page with the same figures. As
// FAMA-95's gradual-supply-layout.test.tsx.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma45UnequalLifeProjects } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unequalLifeProjectsEn as en } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import {
  commonLife,
  explain,
  open,
  resultTable,
  rowsOf,
  sampleButton,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/unequal-life-projects";
const pageCss = () =>
  source(`${pageDir}/unequal-life-projects.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-97 unequal-life projects layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px keeps the item column at least 8rem, wrapping between words, and every value on one line", () => {
    const css = pageCss();
    expect(css).toMatch(/\.ulp-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.ulp-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("sets the equivalent annuity and the common-period value, rows 3 and 5, in bold", () => {
    expect(pageCss()).toMatch(
      /\.ulp-table tbody tr:is\(:nth-child\(3\), :nth-child\(5\)\) :is\(th, td\) \{\s*font-weight: 600;\s*\}/u,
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
    await open("?sample=MA-45");
    const classes = [...document.querySelectorAll(".ulp-results-body [class]")].flatMap((node) => [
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
      expect(text, file).not.toContain("unequalLifeProjectsClaims(");
      return [...text.matchAll(/calculateUnequalLifeProjects\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-45", [], en);
    expect(screen.getByRole("heading", { name: en["ulp.results"], level: 3 })).toBeTruthy();
    expect(resultTable(en)).toEqual(rowsOf(ma45UnequalLifeProjects, en, "en"));
    expect(resultTable(en)[2]).toEqual(["Equivalent annuity", "4,788.52", "3,262.82"]);
    expect(commonLife()).toBe("Common period: 6 years");
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret unequal-life projects");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-45");
    expect(screen.getByText(en["ulp.privacy"])).toBeTruthy();
    expect(screen.getByText(en["ulp.rounding"])).toBeTruthy();
  });
});
