import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// B30 (D1313): a calculator's results heading says "Results", never the page title again.
const results = { zh: "计算结果", en: "Results" } as const;
// The 26 pages of D1313's R1.
const prefixes =
  "apc agi bv bc coc cp dr dvp eva ev erc flv fnf fst gg hfs hl ip ll ne ocb pp sm sbp sv sev".split(
    " ",
  );

const src = resolve(import.meta.dirname, "../src");
const pages = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => ({
    file: file.replaceAll("\\", "/"),
    text: readFileSync(resolve(src, file), "utf8"),
  }));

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
    const reusing = pages.filter(({ text }) =>
      /id="[a-z]+-results">\{t\("[a-z]+\.title"/.test(text),
    );
    expect(reusing.map(({ file }) => file)).toEqual([]);
  });

  for (const language of ["zh", "en"] as const) {
    it(`read "${results[language]}" on the 26 pages in ${language}`, () => {
      const text = pageTexts(language);
      for (const prefix of prefixes) {
        expect(text[`${prefix}.results`], prefix).toBe(results[language]);
        expect(text[`${prefix}.title`], prefix).not.toBe(results[language]);
      }
    });
  }
});
