// FAMA-84 (D1326): the defined-benefit-plan page — FA-41's deep link with its three tables, the
// three input groups, negative amounts with U+2212, the six fixed notes, what the page discloses,
// the Tab order and input modes, "载入教学样例 FA-41" by click and keyboard, the label column at
// 390 px, theme-only colours, the shared calculator helpers, the English page and its keys. The
// field rules are in -fields, the claims and whole-set rules per contrast in -claims, the ✦ state
// table in -state and -state-paths and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { definedBenefitPlanFields } from "@erp/core/contracts/defined-benefit-plan";
import { fa41Contrasts, fa41FieldErrors, fa41Inputs, fa41RuleBreaks } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { definedBenefitPlanEn as en } from "../src/defined-benefit-plan/defined-benefit-plan-labels-en.ts";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import {
  amountsOf,
  assets,
  explain,
  fill,
  input,
  netLiability,
  obligation,
  open,
  press,
  resetPage,
  sampleAmounts,
  sampleButton,
  sampleTables,
  type Text,
  tab,
  tables,
  tablesOf,
} from "./defined-benefit-plan-support.tsx";

afterEach(resetPage);

const fields = definedBenefitPlanFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".dbp-inputs input, .dbp-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/defined-benefit-plan";
const pageCss = () =>
  source(`${pageDir}/defined-benefit-plan.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The six fixed notes (口径), in the labels' (the spec's) order. */
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("dbp.scope.")) as (keyof Text)[];

describe("FAMA-84 defined-benefit-plan page", () => {
  it("opens FA-41 from ?sample=FA-41: the three tables of the sample, then drops the sample", async () => {
    await open("?sample=FA-41");
    for (const name of fields) expect(input(name).value).toBe(fa41Inputs[name]);
    expect(tables()).toEqual(sampleTables);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/defined-benefit-plan"));
  });

  it("starts with every amount empty; a click on 载入教学样例 FA-41 fills the sample", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa41Inputs[name]);
    expect(tables()).toEqual(sampleTables);
  });

  it("shows the sample's negative amounts with U+2212, as the site's amounts do", async () => {
    await open("?sample=FA-41");
    expect(assets()[6]?.[1]).toBe("\u221210.00");
    expect(tables()[2]?.[4]?.[1]).toBe("\u221250.00");
    expect(sampleAmounts.flat().join("")).not.toContain("-");
  });

  it("groups the amounts under 期初, 本期发生 and 期末（精算与估值结果）", async () => {
    await open();
    const groups = [...document.querySelectorAll(".dbp-inputs fieldset")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "期初",
      "本期发生",
      "期末（精算与估值结果）",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([fields.slice(0, 3), fields.slice(3, 6), fields.slice(6)]);
  });

  it("shows three two-column tables of seven rows, headed 项目 and 金额", async () => {
    await open("?sample=FA-41");
    const shown = [...document.querySelectorAll(".dbp-table")];
    expect(shown.map((table) => table.getAttribute("aria-label"))).toEqual([
      "设定受益义务",
      "计划资产",
      "净负债的变动",
    ]);
    for (const table of shown) {
      const head = [...table.querySelectorAll("thead th")].map((th) => th.textContent);
      expect(head).toEqual(["项目", "金额"]);
      expect(table.querySelectorAll("tbody tr")).toHaveLength(7);
    }
  });

  it("says the six scope notes last, after the claim", async () => {
    await open("?sample=FA-41");
    const result = [...(document.querySelector(".dbp-results-body")?.children ?? [])];
    const notes = [...(result.at(-1)?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
    expect(notes).toHaveLength(6);
    expect(notes).toEqual(noteKeys.map((key) => zh[key]));
    const claim = result.findIndex((element) => element.classList.contains("dbp-claim"));
    expect(claim).toBe(result.length - 2);
  });

  it.each([
    ["w1", fa41Contrasts.w1, 0, "\u22122,999,999,999.96"],
    ["w2", fa41Contrasts.w2, 1, "\u22122,999,999,999.97"],
  ] as const)("%s shows the widest figure, 17 characters", async (_w, w, at, widest) => {
    await open();
    fill(w.inputs);
    expect(tables()).toEqual(tablesOf(amountsOf(w)));
    expect(tables()[at]?.[6]?.[1]).toBe(widest);
    expect(widest).toHaveLength(17);
  });
});

describe("FAMA-84 defined-benefit-plan inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-41", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.definedBenefitPlan;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["dbp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["dbp.privacy"])).toBeTruthy();
  });

  it("every value keeps the same eight fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-41");
    const values = [fa41Contrasts.w1, fa41Contrasts.w2, ...fa41FieldErrors, ...fa41RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(9);
    }
  });

  it("Tab goes DBO0, A0, r, SC, C, B, DBO1, A1, then 载入 FA-41, then ✦", async () => {
    await open();
    input("openingObligation").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(fields).toEqual([
      "openingObligation",
      "openingAssets",
      "discountRate",
      "currentServiceCost",
      "contributions",
      "benefitsPaid",
      "closingObligation",
      "closingAssets",
    ]);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(definedBenefitPlanFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 FA-41 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("closingAssets").value).toBe(fa41Inputs.closingAssets);
    expect(tables()).toEqual(sampleTables);
  });
});

describe("FAMA-84 defined-benefit-plan layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/defined-benefit-plan.css`);
    expect(css).toMatch(/\.dbp-table th,\s*\.dbp-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.dbp-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("definedBenefitPlanClaims(");
      return [...text.matchAll(/calculateDefinedBenefitPlan\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-41", [], en);
    expect(screen.getByRole("heading", { name: en["dbp.results"], level: 3 })).toBeTruthy();
    expect(tables(en)).toEqual(tablesOf(sampleAmounts, en));
    expect(obligation(en)[6]).toEqual(["Actuarial loss (gain negative)", "40.00"]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the defined benefit plan");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-41");
    expect(screen.getByText(en["dbp.privacy"])).toBeTruthy();
  });

  it("names the same dbp.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("dbp."))).toBe(true);
  });

  // Backlog 37: the first two tables name their movements as FAMA-84's sample table does; the net
  // liability's rows are not additions to a balance, so they keep the bare names.
  it.each([
    {
      t: zh,
      added: ["加：当期服务成本", "加：利息费用", "加：利息收入", "加：缴存额"],
      less: "减：支付的福利",
      bare: ["当期服务成本", "缴存额"],
    },
    {
      t: en,
      added: [
        "Add: Current service cost",
        "Add: Interest cost",
        "Add: Interest income",
        "Add: Contributions",
      ],
      less: "Less: Benefits paid",
      bare: ["Current service cost", "Contributions"],
    },
  ])("names the rows '$less' with their sample amounts", async ({ t, added, less, bare }) => {
    const [serviceCost, interestCost, interestIncome, contributions] = added;
    await open("?sample=FA-41", [], t as Text);
    expect(obligation(t).slice(1, 4)).toEqual([
      [serviceCost, "120.00"],
      [interestCost, "50.00"],
      [less, "60.00"],
    ]);
    expect(assets(t).slice(1, 4)).toEqual([
      [interestIncome, "40.00"],
      [contributions, "100.00"],
      [less, "60.00"],
    ]);
    expect([netLiability(t)[1], netLiability(t)[5]]).toEqual([
      [bare[0], "120.00"],
      [bare[1], "100.00"],
    ]);
  });
});
