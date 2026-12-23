import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// B30 (D1313): a calculator's results heading says "Results", never the page title again.
const results = { zh: "计算结果", en: "Results" } as const;
// Heading ids whose key is not `<id>.results`.
const keyExceptions: Record<string, string> = { cf: "cf.result", investment: "center.results" };
// Pages that keep their own results wording (D1313: the other 14 pages, minus eps, which already reads 计算结果).
const ownWording = new Set(
  "cf investment consolidation appropriation depreciation intangible cash eoq joint support transfer prov revenue".split(
    " ",
  ),
);

const src = resolve(import.meta.dirname, "../src");
// `id="<id>-results"`, then any other attributes, then the first label it reads, across line breaks (N2).
const headingPattern = /id="([a-z-]+)-results"[^>]*>\s*\{\s*(?:[\w.]+\.)?t\(\s*"([\w.]+)"/g;
// Backlog 45: a page on the shared results section names only its prefix; the section's heading
// is `id="<prefix>-results"` reading `<prefix>.results`.
const sharedSectionPattern = /<CalculatorResults\s+prefix="([a-z]+)"/g;
const headingsIn = (text: string) => [
  ...[...text.matchAll(headingPattern)].map(([, id, key]) => ({ id, key })),
  ...[...text.matchAll(sharedSectionPattern)].map(([, id]) => ({ id, key: `${id}.results` })),
];
const headings = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .flatMap((file) =>
    headingsIn(readFileSync(resolve(src, file), "utf8")).map((heading) => ({
      file: file.replaceAll("\\", "/"),
      ...heading,
    })),
  );
// D1313's R2 scope: one-word ids, the calculator pages.
const calculators = headings.filter(({ id }) => /^[a-z]+$/.test(id));

const labelModules = import.meta.glob<Record<string, unknown>>("../src/*/*-labels{,-en}.ts", {
  eager: true,
});

/** Every page's own text in one language, merged from its labels module's exported objects. */
function pageTexts(language: keyof typeof results): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const [file, exports] of Object.entries(labelModules)) {
    if (file.endsWith("-en.ts") !== (language === "en")) continue;
    for (const value of Object.values(exports)) {
      if (value && typeof value === "object") Object.assign(merged, value);
    }
  }
  return merged;
}

describe("calculator results headings (B30, D1313)", () => {
  it("never reuse the page title (R1 is 0 rows)", () => {
    const reusing = headings.filter(({ key }) => key.endsWith(".title"));
    expect(reusing.map(({ file, key }) => `${file}: ${key}`)).toEqual([]);
  });

  it("read `<id>.results` (D1313 ②)", () => {
    expect(calculators.length).toBeGreaterThan(0);
    for (const { id, key } of calculators) {
      expect(key, id).toBe(keyExceptions[id] ?? `${id}.results`);
    }
  });

  it("list only pages that still exist as keeping their own wording", () => {
    const ids = new Set(calculators.map(({ id }) => id));
    expect([...ownWording].filter((id) => !ids.has(id))).toEqual([]);
  });

  for (const language of ["zh", "en"] as const) {
    it(`read "${results[language]}" in ${language}`, () => {
      const text = pageTexts(language);
      for (const { id, key } of calculators.filter(({ id }) => !ownWording.has(id))) {
        expect(text[key], id).toBe(results[language]);
      }
    });
  }
});
