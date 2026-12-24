// FAMA-96 (D1361): the contract costs page's layout at 390 px, theme colours, shared helpers, the
// one calculation and the English keys. Split from contract-costs.test to keep each file short;
// the page's tables, claims, notes and disclosure are there.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fa47ContractCosts as sample } from "@erp/core/textbook";
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contractCostsEn as en } from "../src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import {
  claims,
  explain,
  open,
  resetPage,
  sampleButton,
  tables,
  tablesOf,
} from "./contract-costs-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/contract-costs";
const pageCss = () => source(`${pageDir}/contract-costs.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-96 contract costs layout, sources and English", () => {
  it("at 390 px wraps labels and heads only between words, keeps figures on one line", () => {
    const css = pageCss();
    expect(css).toMatch(/\.ccs-table th,\s*\.ccs-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      new RegExp(
        String.raw`\.ccs-table tbody th,\s*\.ccs-table thead th \{\s*white-space: normal;` +
          String.raw`\s*overflow-wrap: normal;\s*\}`,
        "u",
      ),
    );
    expect(css).toMatch(/\.ccs-table tbody th \{\s*min-inline-size: 8rem;\s*\}/u);
    expect(css).toMatch(/\.ccs-strong :is\(th, td\) \{\s*font-weight: 700;\s*\}/u);
    // D1359's narrower cell padding was FA-46's own exception; FA-47 keeps the shared padding.
    expect(css).not.toMatch(/padding-inline: var\(--space-1\)/u);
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
      expect(text, file).not.toContain("contractCostsClaims(");
      expect(text, file).not.toContain("InterpretButton");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateContractCosts\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-47", [], en);
    expect(screen.getByRole("heading", { name: en["ccs.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(claims()).toHaveLength(2);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the contract costs");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-47");
    screen.getByRole("heading", { level: 2, name: "Costs of obtaining and fulfilling a contract" });
  });

  it("names the same ccs.* keys in Chinese and English (code readability)", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
    expect(Object.keys(zh).every((key) => key.startsWith("ccs."))).toBe(true);
  });
});
