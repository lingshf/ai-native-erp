// FAMA-87 (D1332): the project sensitivity page — MA-40's deep link with the NPV, break-even and
// sensitivity tables and their row names word for word (界面可读性 6), the two scope notes before
// the inputs, the teaching tip, what the page discloses, "载入教学样例 MA-40" by keyboard, the label
// column at 390 px, theme-only colours, the shared calculator helpers and the English page. The
// field rules, the Tab order, the input modes and the keys are in -fields, the claims and the
// whole-set rules in -claims and -claim-list, the ✦ state table in -state and -state-paths and the
// async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  projectSensitivityFields,
  projectSensitivityTeaching,
} from "@erp/core/contracts/project-sensitivity";
import {
  ma40Contrasts,
  ma40FieldErrors,
  ma40Inputs,
  ma40ProjectSensitivity,
  ma40RuleBreaks,
} from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { projectSensitivityEn as en } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import {
  breakEven,
  breakEvenRowsOf,
  coefficientsOf,
  explain,
  fill,
  input,
  npv,
  npvRowsOf,
  npvValuesOf,
  open,
  press,
  sampleBreakEven,
  sampleButton,
  sampleNpv,
  sampleSensitivity,
  sensitivity,
  sensitivityRowsOf,
  shown,
  type Text,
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
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".pjs-inputs input, .pjs-inputs button"),
];
/** Each table's header row. */
const heads = () =>
  [...document.querySelectorAll(".pjs-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
const firstColumn = (rows: readonly (readonly unknown[])[]) => rows.map(([label]) => label);

/** The task book's row and column names ("样例 MA-40", "入口、状态与键盘"), word for word. */
const names = {
  zh: {
    heads: [
      ["项目", "值"],
      ["变量", "临界值", "变动率（%）"],
      ["变量", "+10% 后净现值", "敏感系数"],
    ],
    npv: [
      "单位边际贡献",
      "年折旧额",
      "年税后营业现金流量",
      "年金现值系数",
      "营业现金流量现值",
      "减：初始投资",
      "净现值",
    ],
    variables: ["单价", "销量", "单位变动成本", "年固定付现成本", "初始投资"],
  },
  en: {
    heads: [
      ["Item", "Value"],
      ["Variable", "Break-even", "Change %"],
      ["Variable", "NPV at +10%", "Coefficient"],
    ],
    npv: [
      "Unit contribution margin",
      "Annual depreciation",
      "After-tax operating cash flow",
      "Annuity factor",
      "PV of operating cash flows",
      "Less: initial investment",
      "NPV",
    ],
    variables: ["Price", "Volume", "Unit variable cost", "Fixed cash cost", "Investment"],
  },
} as const;

describe("FAMA-87 project sensitivity page", () => {
  it("opens MA-40 from ?sample=MA-40: three tables, then drops the sample from the address", async () => {
    await open("?sample=MA-40");
    for (const name of projectSensitivityFields) expect(input(name).value).toBe(ma40Inputs[name]);
    expect(npv()).toEqual(sampleNpv);
    expect(breakEven()).toEqual(sampleBreakEven);
    expect(sensitivity()).toEqual(sampleSensitivity);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/project-sensitivity"));
  });

  it("shows the NPV table with seven rows and the two variable tables with five each", async () => {
    await open("?sample=MA-40");
    const tables = [...document.querySelectorAll(".pjs-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["净现值", 7],
      ["最大最小法", 5],
      ["敏感系数（各变量单独 +10%）", 5],
    ]);
    // D1332: a negative shows only its ASCII sign, as the task book's sample table prints it.
    expect(sensitivity()[2]).toEqual(["单位变动成本", "-88,243.79", "-20.72"]);
    expect(breakEven()[0]).toEqual(["单价", "97.10", "-2.90"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-40", [], t as Text);
    expect(heads()).toEqual(names[language].heads);
    expect(firstColumn(npv(t))).toEqual(names[language].npv);
    expect(firstColumn(breakEven(t))).toEqual(names[language].variables);
    expect(firstColumn(sensitivity(t))).toEqual(names[language].variables);
  });

  it("says the two scope notes before the inputs and the seven simplifications last, after the claims", async () => {
    await open("?sample=MA-40");
    expect(listed(".pjs-assumptions li")).toEqual([zh["pjs.assume.scope"], zh["pjs.assume.units"]]);
    const result = [...(document.querySelector(".pjs-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["pjs.simplified"]);
    expect(listed(".pjs-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("pjs-claim"));
    expect(sentences).toHaveLength(4);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["pjs.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-40", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["pjs.teachingTitle"] });
      const teaching = projectSensitivityTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["pjs.teachingTitle"] })).toBeNull();
    },
  );

  it("keeps the widest values, 16 characters, whole (w)", async () => {
    const { widest } = ma40Contrasts;
    await open();
    fill(widest.inputs);
    expect(npv().map(([, value]) => value)).toEqual(npvValuesOf(widest));
    expect(sensitivity().map(([, , coefficient]) => coefficient)).toEqual(coefficientsOf(widest));
    // The task book's "宽度": the price's and the unit variable cost's NPV at +10%.
    expect(sensitivity()[0]?.[1]).toBe("1,099,366,657.04");
    expect(sensitivity()[2]?.[1]).toBe("-878,524,549.64");
  });
});

describe("FAMA-87 project sensitivity inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-40", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.projectSensitivity;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["pjs.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["pjs.privacy"])).toBeTruthy();
  });

  it("every value keeps the same eight fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-40");
    const values = [...Object.values(ma40Contrasts), ...ma40FieldErrors, ...ma40RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of projectSensitivityFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(9);
    }
  });

  it("Enter on 载入 MA-40 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("discountRate").value).toBe(ma40Inputs.discountRate);
    expect(npv()).toEqual(sampleNpv);
  });
});

describe("FAMA-87 project sensitivity layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/project-sensitivity.css`);
    expect(css).toMatch(/\.pjs-table th,\s*\.pjs-table td \{\s*white-space: nowrap;\s*\}/u);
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
