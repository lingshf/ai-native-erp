// Backlog 24 (D1298): the calculator pages' two shared helpers have one source each, and the
// build copies the module into each page's chunk (CHUNK-01).
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigationType } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { firstFieldReason, useSampleDeepLink } from "../src/management/calculator-page.ts";
import type { PageText } from "../src/management/page-text.ts";

const src = resolve(import.meta.dirname, "../src");
const sources = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => ({
    file: file.replaceAll("\\", "/"),
    text: readFileSync(resolve(src, file), "utf8"),
  }));
const textOf = (file: string) => sources.find((source) => source.file === file)?.text ?? "";

const pages = [
  "accounting-policy-change/AccountingPolicyChange.tsx",
  "fx-statement-translation/FxStatementTranslation.tsx",
  "bond-valuation/BondValuation.tsx",
  "stock-valuation/StockValuation.tsx",
];
const hooks = [
  "accounting-policy-change/use-accounting-policy-change.ts",
  "fx-statement-translation/use-fx-statement-translation.ts",
  "bond-valuation/use-bond-valuation.ts",
  "stock-valuation/use-stock-valuation.ts",
];

describe("the calculator page helpers have one source (D1298)", () => {
  it("defines each helper only in management/calculator-page.ts", () => {
    for (const helper of ["firstFieldReason", "useSampleDeepLink"]) {
      const defining = sources.filter(({ text }) =>
        new RegExp(`\\b(function|const|let)\\s+${helper}\\b`).test(text),
      );
      expect(
        defining.map(({ file }) => file),
        helper,
      ).toEqual(["management/calculator-page.ts"]);
    }
  });

  it("is used by the four migrated pages and their hooks", () => {
    for (const page of pages) {
      expect(textOf(page), page).toContain(
        'import { firstFieldReason } from "../management/calculator-page.ts";',
      );
    }
    for (const hook of hooks) {
      expect(textOf(hook), hook).toContain(
        'import { useSampleDeepLink } from "../management/calculator-page.ts";',
      );
      expect(textOf(hook), hook).not.toContain('params.delete("sample")');
    }
  });

  it("is copied into each importing chunk", () => {
    const config = readFileSync(resolve(import.meta.dirname, "../vite.config.ts"), "utf8");
    expect(config).toMatch(/copyPerImporter\(\[[^\]]*"src\/management\/calculator-page\.ts"/);
  });
});

// Backlog 45: the ✦ results section and its blocked reason, and the claims' grouping.
describe("the calculator results section has one source (Backlog 45)", () => {
  it("defines its helpers only in management/calculator-results.tsx", () => {
    for (const helper of ["calculatorBlockedReason", "CalculatorResults"]) {
      const defining = sources.filter(({ text }) =>
        new RegExp(`\\b(function|const|let)\\s+${helper}\\b`).test(text),
      );
      expect(
        defining.map(({ file }) => file),
        helper,
      ).toEqual(["management/calculator-results.tsx"]);
    }
  });

  it("is copied into each importing chunk, as is the claims' grouping", () => {
    const config = readFileSync(resolve(import.meta.dirname, "../vite.config.ts"), "utf8");
    expect(config).toMatch(/copyPerImporter\(\[[^\]]*"src\/management\/calculator-results\.tsx"/);
    expect(config).toMatch(/copyPerImporter\(\[[^\]]*"core\/src\/contracts\/grouped-decimal\.ts"/);
  });
});

type Key = "p.first" | "p.second" | "p.fixField" | "p.missingField";
const t: PageText<Key> = (key, params = {}) => (params.field ? `${key}(${params.field})` : key);
const fields = (...names: ("first" | "second")[]) => new Map(names.map((name) => [name, "x"]));

describe("firstFieldReason (D1280 ②)", () => {
  it("names the first marked field, even when an earlier field is only empty", () => {
    const state = { codes: fields("first", "second"), issues: fields("second") };
    expect(firstFieldReason(state, t, "p")).toBe("p.fixField(p.second)");
  });

  it("names the first empty field when none is marked", () => {
    const state = { codes: fields("second", "first"), issues: fields() };
    expect(firstFieldReason(state, t, "p")).toBe("p.missingField(p.second)");
  });
});

const emptyForm = { amount: "" };
const sampleForm = { amount: "100" };

function deepLink(entry: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
  );
  const hook = renderHook(
    () => ({
      form: useSampleDeepLink("MA-99", sampleForm, emptyForm)[0],
      search: useLocation().search,
      action: useNavigationType(),
    }),
    { wrapper },
  );
  return hook.result;
}

describe("useSampleDeepLink (FAMA-09, FLAKE-15)", () => {
  it("starts from the sample and replaces the URL without its parameter", () => {
    const result = deepLink("/page?sample=MA-99&x=1");
    expect(result.current).toEqual({ form: sampleForm, search: "?x=1", action: "REPLACE" });
  });

  it("starts empty and keeps another page's sample parameter", () => {
    const result = deepLink("/page?sample=MA-98");
    expect(result.current).toEqual({ form: emptyForm, search: "?sample=MA-98", action: "POP" });
  });

  it("starts empty without a parameter", () => {
    const result = deepLink("/page");
    expect(result.current).toEqual({ form: emptyForm, search: "", action: "POP" });
  });
});

// Backlog 42 (FLAKE-16): the address is cleaned by an effect that can run a task after the page
// shows, so a page test waits for the clean hash instead of reading it at once. The check is a
// line-by-line heuristic: it misses a hash written as a template string, an assertion in a `.ts`
// file or a helper, and an address a helper builds; and it flags a block-bodied
// `waitFor(() => { …; })`. An arrow split over two lines, ending in `),`, does not match.
const instantCleanHashCheck = /^\s*expect\(window\.location\.hash\)\.toBe\("#\/[^"?]*"\);/m;

describe("page tests opened by ?sample= (Backlog 42)", () => {
  it("wait for the clean address instead of reading it at once", () => {
    const tests = import.meta.dirname;
    const readingAtOnce = readdirSync(tests)
      .filter((file) => file.endsWith(".test.tsx"))
      .filter((file) => {
        const text = readFileSync(resolve(tests, file), "utf8");
        return text.includes("?sample=") && instantCleanHashCheck.test(text);
      });
    expect(readingAtOnce).toEqual([]);
  });
});
