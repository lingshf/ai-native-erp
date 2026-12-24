// FAMA-92 (D1347): the loyalty-points page — FA-45's deep link, its two tables with every row
// label and column head word for word in zh/en, the two field groups, the two claims, the
// rounding footnote then the scope notes last, the results heading, disclosure, layout, theme
// colours, shared helpers and the English keys. Other behaviour: customer-loyalty-points-*.test.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { customerLoyaltyPointsFields as fields } from "@erp/core/contracts/customer-loyalty-points";
import { fa45CustomerLoyaltyPoints as sample, fa45Inputs } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { customerLoyaltyPointsEn as en } from "../src/customer-loyalty-points/customer-loyalty-points-labels-en.ts";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
import {
  explain,
  input,
  open,
  resetPage,
  sampleButton,
  type Text,
  tables,
  tablesOf,
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/customer-loyalty-points";
const pageCss = () =>
  source(`${pageDir}/customer-loyalty-points.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("clp.scope.")) as (keyof Text)[];
const heads = () =>
  [...document.querySelectorAll(".clp-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((th) => th.textContent),
  );
const strongRows = () =>
  [...document.querySelectorAll(".clp-table tr.clp-strong th")].map((th) => th.textContent);

/** The task book's "样例 FA-45" tables, word for word: [title, rows]. */
const sampleTables = {
  zh: [
    [
      "交易价格分摊",
      [
        ["商品", "100,000.00", "91.32", "91,324.20"],
        ["奖励积分", "9,500.00", "8.68", "8,675.80"],
        ["合计", "109,500.00", "100.00", "100,000.00"],
      ],
    ],
    [
      "积分收入与合同负债",
      [
        ["累计应确认的积分收入", "4,109.59"],
        ["减：以前期间已确认的积分收入", "0.00"],
        ["本期确认的积分收入", "4,109.59"],
        ["分摊至积分的交易价格", "8,675.80"],
        ["减：累计应确认的积分收入", "4,109.59"],
        ["合同负债期末余额", "4,566.21"],
      ],
    ],
  ],
  en: [
    [
      "Price allocation",
      [
        ["Goods", "100,000.00", "91.32", "91,324.20"],
        ["Loyalty points", "9,500.00", "8.68", "8,675.80"],
        ["Total", "109,500.00", "100.00", "100,000.00"],
      ],
    ],
    [
      "Points revenue and contract liability",
      [
        ["Cumulative points revenue", "4,109.59"],
        ["Less: points revenue recognised before", "0.00"],
        ["Points revenue this period", "4,109.59"],
        ["Price allocated to points", "8,675.80"],
        ["Less: cumulative points revenue", "4,109.59"],
        ["Contract liability at period end", "4,566.21"],
      ],
    ],
  ],
};

describe("FAMA-92 loyalty-points page", () => {
  it("opens FA-45 from ?sample=FA-45: both tables of the sample, then drops the sample", async () => {
    await open("?sample=FA-45");
    for (const name of fields) expect(input(name).value).toBe(fa45Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/customer-loyalty-points"));
  });

  it("starts with every value empty; 载入教学样例 FA-45 fills the sample", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(tables()).toEqual([]);
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa45Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("shows the sample's tables as the task book prints them, in %s", async (_l, t) => {
    await open("?sample=FA-45", [], t as Text);
    expect(tables()).toEqual(sampleTables[t === zh ? "zh" : "en"]);
  });

  it.each([
    [
      "Chinese",
      zh,
      [
        ["项目", "单独售价", "分摊比例（%）", "分摊的交易价格"],
        ["项目", "金额"],
      ],
      ["本期确认的积分收入", "合同负债期末余额"],
    ],
    [
      "English",
      en,
      [
        ["Item", "Stand-alone price", "Ratio (%)", "Allocated price"],
        ["Item", "Amount"],
      ],
      ["Points revenue this period", "Contract liability at period end"],
    ],
  ] as const)(
    "heads the two tables in %s; 3 and 6 rows, two subtotals bold",
    async (_l, t, expected, bold) => {
      await open("?sample=FA-45", [], t as Text);
      expect(heads()).toEqual(expected);
      expect(tables().map(([, rows]) => rows.length)).toEqual([3, 6]);
      expect(strongRows()).toEqual(bold);
    },
  );

  it("groups P, Sg, N, u and r under 合同与分摊, and R, E and Q under 期末兑换", async () => {
    await open();
    const groups = [...document.querySelectorAll(".clp-inputs fieldset.clp-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "合同与分摊",
      "期末兑换",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([
      [
        "contractPrice",
        "goodsStandalonePrice",
        "pointsGranted",
        "pointValue",
        "expectedRedemptionRate",
      ],
      ["pointsRedeemed", "expectedTotalRedemption", "priorPointsRevenue"],
    ]);
  });

  it("says the two claims below the tables, then the rounding footnote, then the six scope notes last", async () => {
    await open("?sample=FA-45");
    const result = [...(document.querySelector(".clp-results-body")?.children ?? [])];
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("clp-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 4, result.length - 3]);
    expect(result.slice(0, -4).some((element) => element.querySelector(".clp-table"))).toBe(true);
    expect(result.at(-2)?.textContent).toBe(zh["clp.rounding"]);
    const notes = [...(result.at(-1)?.querySelectorAll(".clp-scope > li") ?? [])];
    expect(noteKeys).toHaveLength(6);
    expect(notes.map((li) => li.textContent)).toEqual(noteKeys.map((key) => zh[key]));
  });

  it("heads the results 计算结果 (id clp-results) with ✦ beside it", async () => {
    await open("?sample=FA-45");
    const heading = screen.getByRole("heading", { name: zh["clp.results"], level: 3 });
    expect(heading.id).toBe("clp-results");
    expect(heading.closest("section")?.getAttribute("aria-labelledby")).toBe("clp-results");
    expect(heading.parentElement?.classList.contains("clp-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读奖励积分");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-45", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.customerLoyaltyPoints;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["clp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["clp.privacy"])).toBeTruthy();
  });
});

describe("FAMA-92 loyalty-points layout, sources and English", () => {
  it("at 390 px wraps labels and heads only between words, keeps figures on one line", () => {
    const css = source(`${pageDir}/customer-loyalty-points.css`);
    expect(css).toMatch(/\.clp-table th,\s*\.clp-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.clp-table tbody th,\s*\.clp-table thead th \{\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
    expect(css).toMatch(/\.clp-table tbody th \{\s*min-inline-size: 8rem;\s*\}/u);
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
      expect(text, file).not.toMatch(/function (?:firstFieldReason|thisMonth|gcd)\b/u);
      expect(text, file).not.toContain("customerLoyaltyPointsClaims(");
      expect(text, file).not.toContain("InterpretButton");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateCustomerLoyaltyPoints\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-45", [], en);
    expect(screen.getByRole("heading", { name: en["clp.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the loyalty points");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-45");
    screen.getByRole("heading", { level: 2, name: "Loyalty points" });
  });

  it("names the same clp.* keys in Chinese and English (code readability)", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
    expect(Object.keys(zh).every((key) => key.startsWith("clp."))).toBe(true);
  });
});
