// FAMA-90 (D1340): the variable-consideration page — FA-44's deep link, its two tables with every
// row label and column head word for word in zh/en, the outcome groups, the two claims, the
// rounding footnote then the scope notes last, the results heading, disclosure, layout, theme
// colours, shared helpers and the English keys. Other behaviour: variable-consideration-*.test.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { variableConsiderationNumberFields as fields } from "@erp/core/contracts/variable-consideration";
import { fa44Inputs, fa44VariableConsideration as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { variableConsiderationEn as en } from "../src/variable-consideration/variable-consideration-labels-en.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  explain,
  input,
  methodSelect,
  open,
  resetPage,
  sampleButton,
  type Text,
  tables,
  tablesOf,
} from "./variable-consideration-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/variable-consideration";
const pageCss = () =>
  source(`${pageDir}/variable-consideration.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("vc.scope.")) as (keyof Text)[];
const heads = () =>
  [...document.querySelectorAll(".vc-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((th) => th.textContent),
  );

/** The task book's "样例 FA-44" tables, word for word: [title, rows]. */
const sampleTables = {
  zh: [
    [
      "可能结果",
      [
        ["可能结果 1", "0.00", "20.00", "0.00"],
        ["可能结果 2", "100,000.00", "30.00", "30,000.00"],
        ["可能结果 3", "200,000.00", "50.00", "100,000.00"],
        ["合计：期望值", "", "", "130,000.00"],
      ],
    ],
    [
      "交易价格",
      [
        ["期望值", "130,000.00"],
        ["最可能发生金额", "200,000.00"],
        ["所选估计（期望值法）", "130,000.00"],
        ["限制上限", "100,000.00"],
        ["减：受限制未计入的金额", "30,000.00"],
        ["计入交易价格的可变对价", "100,000.00"],
        ["加：固定对价", "1,000,000.00"],
        ["交易价格", "1,100,000.00"],
      ],
    ],
  ],
  en: [
    [
      "Outcomes",
      [
        ["Outcome 1", "0.00", "20.00", "0.00"],
        ["Outcome 2", "100,000.00", "30.00", "30,000.00"],
        ["Outcome 3", "200,000.00", "50.00", "100,000.00"],
        ["Total: expected value", "", "", "130,000.00"],
      ],
    ],
    [
      "Transaction price",
      [
        ["Expected value", "130,000.00"],
        ["Most likely amount", "200,000.00"],
        ["Chosen estimate (expected value)", "130,000.00"],
        ["Constraint limit", "100,000.00"],
        ["Less: constrained amount", "30,000.00"],
        ["Variable consideration included", "100,000.00"],
        ["Add: fixed consideration", "1,000,000.00"],
        ["Transaction price", "1,100,000.00"],
      ],
    ],
  ],
};

describe("FAMA-90 variable-consideration page", () => {
  it("opens FA-44 from ?sample=FA-44: both tables of the sample, then drops the sample", async () => {
    await open("?sample=FA-44");
    for (const name of fields) expect(input(name).value).toBe(fa44Inputs[name]);
    expect(methodSelect().value).toBe("expectedValue");
    expect(tables()).toEqual(tablesOf(sample));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/variable-consideration"));
  });

  it("starts with 期望值法 and every value empty; 载入教学样例 FA-44 fills the sample", async () => {
    await open();
    expect(methodSelect().value).toBe("expectedValue");
    for (const name of fields) expect(input(name).value).toBe("");
    expect(tables()).toEqual([]);
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa44Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("shows the sample's tables as the task book prints them, in %s", async (_l, t) => {
    await open("?sample=FA-44", [], t as Text);
    expect(tables()).toEqual(sampleTables[t === zh ? "zh" : "en"]);
  });

  it.each([
    [
      "Chinese",
      zh,
      [
        ["结果", "金额", "概率（%）", "金额 × 概率"],
        ["项目", "金额"],
      ],
    ],
    [
      "English",
      en,
      [
        ["Outcome", "Amount", "Prob. (%)", "Weighted"],
        ["Item", "Amount"],
      ],
    ],
  ] as const)("heads the two tables in %s; 4 and 8 rows", async (_l, t, expected) => {
    await open("?sample=FA-44", [], t as Text);
    expect(heads()).toEqual(expected);
    expect(tables().map(([, rows]) => rows.length)).toEqual([4, 8]);
  });

  it("groups each outcome's amount and probability under 可能结果 1, 2 and 3", async () => {
    await open();
    const groups = [...document.querySelectorAll(".vc-inputs fieldset.vc-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "可能结果 1",
      "可能结果 2",
      "可能结果 3",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([
      ["amount1", "probability1"],
      ["amount2", "probability2"],
      ["amount3", "probability3"],
    ]);
  });

  it("says the two claims below the tables, then the rounding footnote, then the six scope notes last", async () => {
    await open("?sample=FA-44");
    const result = [...(document.querySelector(".vc-results-body")?.children ?? [])];
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("vc-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 4, result.length - 3]);
    expect(result.slice(0, -4).some((element) => element.querySelector(".vc-table"))).toBe(true);
    expect(result.at(-2)?.textContent).toBe(zh["vc.rounding"]);
    expect(zh["vc.rounding"]).toBe(
      "各值由精确值分别舍入，结果表各行相加可能与显示的期望值相差 0.01。",
    );
    const notes = [...(result.at(-1)?.querySelectorAll(".vc-scope > li") ?? [])];
    expect(noteKeys).toHaveLength(6);
    expect(notes.map((li) => li.textContent)).toEqual(noteKeys.map((key) => zh[key]));
  });

  it("heads the results 计算结果 (id vc-results) with ✦ beside it", async () => {
    await open("?sample=FA-44");
    const heading = screen.getByRole("heading", { name: zh["vc.results"], level: 3 });
    expect(heading.id).toBe("vc-results");
    expect(heading.closest("section")?.getAttribute("aria-labelledby")).toBe("vc-results");
    expect(heading.parentElement?.classList.contains("vc-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读可变对价");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-44", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.variableConsideration;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["vc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["vc.privacy"])).toBeTruthy();
  });
});

describe("FAMA-90 variable-consideration layout, sources and English", () => {
  it("at 390 px wraps a row's label only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/variable-consideration.css`);
    expect(css).toMatch(/\.vc-table th,\s*\.vc-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.vc-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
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

  it("takes the reason and the deep link only from the shared calculator page and calculates once (rule 30)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function (?:firstFieldReason|thisMonth|gcd)\b/u);
      expect(text, file).not.toContain("variableConsiderationClaims(");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateVariableConsideration\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-44", [], en);
    expect(screen.getByRole("heading", { name: en["vc.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the variable consideration");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-44");
    screen.getByRole("heading", { level: 2, name: "Variable consideration" });
  });

  it("names the same vc.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("vc."))).toBe(true);
  });
});
