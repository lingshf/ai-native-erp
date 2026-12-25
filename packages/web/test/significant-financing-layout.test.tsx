// FAMA-98 (D1364): the significant financing page's layout at 390 px, theme colours, shared
// helpers, the one calculation and the English keys. Split from significant-financing.test to
// keep each file short; the page's tables, claims, notes and disclosure are there.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fa48SignificantFinancing as sample } from "@erp/core/textbook";
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { significantFinancingEn as en } from "../src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import {
  claims,
  explain,
  open,
  resetPage,
  sampleButton,
  tables,
  tablesOf,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/significant-financing";
const pageCss = () =>
  source(`${pageDir}/significant-financing.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-98 significant financing layout, sources and English", () => {
  it("at 390 px wraps labels and heads only between words, keeps figures on one line, pads table 2 4 px", () => {
    const css = pageCss();
    expect(css).toMatch(/\.sfc-table th,\s*\.sfc-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      new RegExp(
        String.raw`\.sfc-table tbody th,\s*\.sfc-table thead th \{\s*white-space: normal;` +
          String.raw`\s*overflow-wrap: normal;\s*\}`,
        "u",
      ),
    );
    // Only table 1's item column keeps 8rem; table 2's year column takes its content's width.
    expect(css).toMatch(/\.sfc-table-price tbody th \{\s*min-inline-size: 8rem;\s*\}/u);
    expect(css).not.toMatch(/\.sfc-table(?:-schedule)? tbody th \{\s*min-inline-size/u);
    expect(css).toMatch(/\.sfc-strong :is\(th, td\) \{\s*font-weight: 700;\s*\}/u);
    // D1367: only table 2's cells narrow their inline padding, to --space-1.
    const narrowed =
      /\.grid\.sfc-table-schedule :is\(th, td\) \{\s*padding-inline: var\(--space-1\);\s*\}/u;
    expect(css).toMatch(narrowed);
    expect(css.replace(narrowed, "")).not.toMatch(/padding-inline:/u);
  });

  it("tells the two tables apart by class: price, then schedule", async () => {
    await open("?sample=FA-48");
    const classes = [...document.querySelectorAll(".sfc-table")].map((shown) => shown.className);
    expect(classes).toEqual([
      "grid sfc-table sfc-table-price",
      "grid sfc-table sfc-table-schedule",
    ]);
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])(?:color|background)\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, value] of colours) expect(value).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
    for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
      expect(tokens, variable).toContain(`${variable}:`);
  });

  it("takes skeleton, reason and deep link from shared helpers; calculates once (rule 30)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(
        /function (?:firstFieldReason|thisMonth|gcd|blockedReason|answeredKey)\b/u,
      );
      expect(text, file).not.toContain("Workspace");
      expect(text, file).not.toContain("significantFinancingClaims(");
      expect(text, file).not.toContain("InterpretButton");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateSignificantFinancing\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-48", [], en);
    expect(screen.getByRole("heading", { name: en["sfc.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(claims()).toHaveLength(2);
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the significant financing component",
    );
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-48");
    screen.getByRole("heading", { level: 2, name: "Significant financing component" });
  });

  it("names the same sfc.* keys in Chinese and English (code readability)", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
    expect(Object.keys(zh).every((key) => key.startsWith("sfc."))).toBe(true);
  });
});
