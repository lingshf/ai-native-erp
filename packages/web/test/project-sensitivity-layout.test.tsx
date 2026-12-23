// FAMA-87 (D1332): the project sensitivity page's label column at 390 px, theme-only colours, the
// shared calculator helpers it takes instead of its own (rule 30, P6) and the English page with the
// same figures.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma40ProjectSensitivity } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectSensitivityEn as en } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import {
  breakEven,
  breakEvenRowsOf,
  explain,
  npv,
  npvRowsOf,
  npvValuesOf,
  open,
  sampleButton,
  sensitivity,
  sensitivityRowsOf,
} from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/project-sensitivity";
const pageCss = () =>
  source(`${pageDir}/project-sensitivity.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-87 project sensitivity layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words, keeps every value on one line and pads cells 8 px", () => {
    const css = source(`${pageDir}/project-sensitivity.css`);
    expect(css).toMatch(/\.pjs-table th,\s*\.pjs-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.grid\.pjs-table :is\(th, td\) \{\s*padding-inline: var\(--space-2\);\s*\}/u,
    );
    expect(css).toMatch(
      /\.pjs-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("takes the reason and the deep link only from the shared calculator page and calculates once (rule 30, P6)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("projectSensitivityClaims(");
      return [...text.matchAll(/calculateProjectSensitivity\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-40", [], en);
    expect(screen.getByRole("heading", { name: en["pjs.results"], level: 3 })).toBeTruthy();
    expect(npv(en)).toEqual(npvRowsOf(en, npvValuesOf(ma40ProjectSensitivity, "en")));
    expect(breakEven(en)).toEqual(breakEvenRowsOf(ma40ProjectSensitivity, en, "en"));
    expect(sensitivity(en)).toEqual(sensitivityRowsOf(ma40ProjectSensitivity, en, "en"));
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the project sensitivity analysis",
    );
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-40");
    expect(screen.getByText(en["pjs.privacy"])).toBeTruthy();
  });
});
