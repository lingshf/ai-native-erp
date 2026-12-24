// FAMA-94 (D1352): the right-of-return page — FA-46's deep link, its two tables with every row
// label and column head word for word in zh/en, the two field groups, the two claims, the
// rounding footnote then the scope notes last, the results heading, disclosure, layout, theme
// colours, shared helpers and the English keys. Other behaviour: sales-with-right-of-return-*.test.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { salesWithRightOfReturnFields as fields } from "@erp/core/contracts/sales-with-right-of-return";
import { fa46Inputs, fa46SalesWithRightOfReturn as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { salesWithRightOfReturnEn as en } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels-en.ts";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
import {
  explain,
  heads,
  input,
  open,
  resetPage,
  sampleButton,
  strongRows,
  type Text,
  tables,
  tablesOf,
  wrappers,
} from "./sales-with-right-of-return-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/sales-with-right-of-return";
const pageCss = () =>
  source(`${pageDir}/sales-with-right-of-return.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("swr.scope.")) as (keyof Text)[];

/** The task book's "样例 FA-46" tables, word for word: [title, rows]. */
const sampleTables = {
  zh: [
    [
      "应付退货款与应收退货成本",
      [
        ["销售时确认", "500,000.00", "400,000.00"],
        ["资产负债表日调整", "−125,000.00", "−100,000.00"],
        ["资产负债表日余额", "375,000.00", "300,000.00"],
        ["减：实际退货", "300,000.00", "240,000.00"],
        ["退货期满差额", "75,000.00", "60,000.00"],
      ],
    ],
    [
      "收入与成本",
      [
        ["销售时确认", "2,000,000.00", "1,600,000.00"],
        ["资产负债表日调整", "125,000.00", "100,000.00"],
        ["退货期满调整", "75,000.00", "60,000.00"],
        ["累计确认", "2,200,000.00", "1,760,000.00"],
      ],
    ],
  ],
  en: [
    [
      "Refund liability and return asset",
      [
        ["Recognised at sale", "500,000.00", "400,000.00"],
        ["Balance sheet date adjustment", "−125,000.00", "−100,000.00"],
        ["Balance at balance sheet date", "375,000.00", "300,000.00"],
        ["Less: actual returns", "300,000.00", "240,000.00"],
        ["Left when returns end", "75,000.00", "60,000.00"],
      ],
    ],
    [
      "Revenue and cost",
      [
        ["Recognised at sale", "2,000,000.00", "1,600,000.00"],
        ["Balance sheet date adjustment", "125,000.00", "100,000.00"],
        ["Adjustment when returns end", "75,000.00", "60,000.00"],
        ["Total recognised", "2,200,000.00", "1,760,000.00"],
      ],
    ],
  ],
};

describe("FAMA-94 right-of-return page", () => {
  it("opens FA-46 from ?sample=FA-46: both tables of the sample, each in its own scroll-hint wrapper, then drops the sample", async () => {
    await open("?sample=FA-46");
    for (const name of fields) expect(input(name).value).toBe(fa46Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(wrappers()).toEqual(Array(2).fill("card grid-wrap scroll-hint (1)"));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/sales-with-right-of-return"));
  });

  it("starts with every value empty; 载入教学样例 FA-46 fills the sample", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(tables()).toEqual([]);
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa46Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("shows the sample's tables as the task book prints them, in %s", async (_l, t) => {
    await open("?sample=FA-46", [], t as Text);
    expect(tables()).toEqual(sampleTables[t === zh ? "zh" : "en"]);
  });

  it.each([
    [
      "Chinese",
      zh,
      [
        ["项目", "应付退货款", "应收退货成本"],
        ["项目", "收入", "成本"],
      ],
      [["资产负债表日余额", "退货期满差额"], ["累计确认"]],
    ],
    [
      "English",
      en,
      [
        ["Item", "Refund liability", "Return asset"],
        ["Item", "Revenue", "Cost"],
      ],
      [["Balance at balance sheet date", "Left when returns end"], ["Total recognised"]],
    ],
  ] as const)(
    "heads the two tables in %s; 5 and 4 rows, rows 3 and 5 then row 4 bold",
    async (_l, t, expected, bold) => {
      await open("?sample=FA-46", [], t as Text);
      expect(heads()).toEqual(expected);
      expect(tables().map(([, rows]) => rows.length)).toEqual([5, 4]);
      expect(strongRows()).toEqual(bold);
    },
  );

  it("groups n, p, c and r0 under 销售时, and r1 and k under 资产负债表日与退货期满", async () => {
    await open();
    const groups = [...document.querySelectorAll(".swr-inputs fieldset.swr-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "销售时",
      "资产负债表日与退货期满",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([
      ["quantitySold", "unitPrice", "unitCost", "expectedReturnRate"],
      ["revisedReturnRate", "unitsReturned"],
    ]);
  });

  it("says the two claims below table 2, then the rounding footnote, then the six scope notes last", async () => {
    await open("?sample=FA-46");
    const result = [...(document.querySelector(".swr-results-body")?.children ?? [])];
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("swr-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 4, result.length - 3]);
    expect(result.slice(0, -4).some((element) => element.querySelector(".swr-table"))).toBe(true);
    expect(result.at(-2)?.textContent).toBe(zh["swr.rounding"]);
    const notes = [...(result.at(-1)?.querySelectorAll(".swr-scope > li") ?? [])];
    expect(noteKeys).toHaveLength(6);
    expect(notes.map((li) => li.textContent)).toEqual(noteKeys.map((key) => zh[key]));
  });

  it("heads the results 计算结果 (id swr-results) with ✦ beside it", async () => {
    await open("?sample=FA-46");
    const heading = screen.getByRole("heading", { name: zh["swr.results"], level: 3 });
    expect(heading.id).toBe("swr-results");
    expect(heading.closest("section")?.getAttribute("aria-labelledby")).toBe("swr-results");
    expect(heading.parentElement?.classList.contains("swr-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读附退货条款的销售");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-46", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.salesWithRightOfReturn;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["swr.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["swr.privacy"])).toBeTruthy();
  });
});

describe("FAMA-94 right-of-return layout, sources and English", () => {
  it("at 390 px wraps labels and heads only between words, keeps figures on one line; D1359 padding", () => {
    const css = source(`${pageDir}/sales-with-right-of-return.css`);
    expect(css).toMatch(/\.swr-table th,\s*\.swr-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.swr-table tbody th,\s*\.swr-table thead th \{\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
    expect(css).toMatch(/\.swr-table tbody th \{\s*min-inline-size: 8rem;\s*\}/u);
    expect(css).toMatch(
      /\.grid\.swr-table :is\(th, td\) \{\s*padding-inline: var\(--space-1\);\s*\}/u,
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

  it("takes the skeleton, reason and deep link only from the shared helpers and calculates once (rule 30)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(
        /function (?:firstFieldReason|thisMonth|gcd|blockedReason|answeredKey)\b/u,
      );
      expect(text, file).not.toContain("Workspace");
      expect(text, file).not.toContain("salesWithRightOfReturnClaims(");
      expect(text, file).not.toContain("InterpretButton");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateSalesWithRightOfReturn\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-46", [], en);
    expect(screen.getByRole("heading", { name: en["swr.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the sale with right of return");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-46");
    screen.getByRole("heading", { level: 2, name: "Sales with right of return" });
  });

  it("names the same swr.* keys in Chinese and English (code readability)", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
    expect(Object.keys(zh).every((key) => key.startsWith("swr."))).toBe(true);
  });
});
