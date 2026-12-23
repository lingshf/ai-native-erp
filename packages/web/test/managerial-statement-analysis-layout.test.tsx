// FAMA-89 (D1337): the managerial statement analysis page's label column at 390 px, theme-only
// colours, the shared calculator helpers it takes instead of its own (rule 30, P6) and the English
// page with the same figures.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma41ManagerialStatementAnalysis } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import {
  dupont,
  dupontRowsOf,
  explain,
  open,
  sampleButton,
  substitution,
  substitutionRowsOf,
  summary,
  summaryRowsOf,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/managerial-statement-analysis";
const pageCss = () =>
  source(`${pageDir}/managerial-statement-analysis.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-89 managerial statement analysis layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words, keeps every value on one line and pads cells 4 px", () => {
    const css = source(`${pageDir}/managerial-statement-analysis.css`);
    expect(css).toMatch(/\.msa-table th,\s*\.msa-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.grid\.msa-table :is\(th, td\) \{\s*padding-inline: var\(--space-1\);\s*\}/u,
    );
    expect(css).toMatch(
      /\.msa-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
    expect(css).toMatch(/\.msa-unbroken \{\s*white-space: nowrap;\s*\}/u);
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

  it("marks negatives by sign only: the result has no class that colours a value", async () => {
    await open("?sample=MA-41");
    const classes = [...document.querySelectorAll(".msa-results-body [class]")].flatMap((node) => [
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
      expect(text, file).not.toContain("managerialStatementAnalysisClaims(");
      return [...text.matchAll(/calculateManagerialStatementAnalysis\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-41", [], en);
    expect(screen.getByRole("heading", { name: en["msa.results"], level: 3 })).toBeTruthy();
    const sample = ma41ManagerialStatementAnalysis;
    expect(summary(en)).toEqual(summaryRowsOf(sample, en, "en"));
    expect(dupont(en)).toEqual(dupontRowsOf(sample, en, "en"));
    expect(substitution(en)).toEqual(substitutionRowsOf(sample, en, "en"));
    const unbroken = [...document.querySelectorAll<HTMLElement>(".msa-table tbody th span")];
    expect(unbroken.map((span) => [span.textContent, span.className])).toContainEqual([
      "after-tax",
      "msa-unbroken",
    ]);
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the managerial statement analysis",
    );
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-41");
    expect(screen.getByText(en["msa.privacy"])).toBeTruthy();
    expect(screen.getByText(en["msa.rounding"])).toBeTruthy();
  });
});
