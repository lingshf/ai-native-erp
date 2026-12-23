// FAMA-87 (D1332): MA-40's page as the GUI tests read it — its fields, the NPV table, the
// break-even table and the sensitivity table, the method, price and two claim sentences and the
// whole-set rules' text, each amount written by `money()` (D1228) with the tables' ASCII "-" —
// shared by the teaching-sample E2E (textbook-sample-ma40-gui) and the MA walk
// (textbook-walkthrough-ma40).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type ProjectSensitivityClaimSource,
  type ProjectSensitivityRuleCode,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityFieldText,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import type {
  ProjectSensitivityContrast,
  ProjectSensitivitySampleInputs,
  ProjectSensitivityScenario,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { projectSensitivityEn as en } from "../../../web/src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../../../web/src/project-sensitivity/project-sensitivity-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { topPattern } from "./project-sensitivity-claim-patterns.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const pjsTexts = { zh, en } as const;
export type Ma40Field = keyof ProjectSensitivitySampleInputs;
/** The sample fixes all three tables; a contrast fixes the NPV table and the coefficients. */
export type Ma40Case = ProjectSensitivityScenario | ProjectSensitivityContrast;

export const field = (page: Page, name: Ma40Field) => page.locator(`#pjs-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, pjsTexts[language]["pjs.explain"]);
/** The sample button, which refills all eight inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: pjsTexts[language]["pjs.sample"], exact: true });

const tableKeys = ["pjs.npv", "pjs.breakEven", "pjs.sensitivity"] as const;
type TableKey = (typeof tableKeys)[number];
/** One of the three tables, named by its title. */
export const resultTable = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: pjsTexts[language][key], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa40(page: Page, inputs: Partial<ProjectSensitivitySampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma40Field).fill(value);
}

/** The eight inputs read back from the page. */
export async function expectMa40Inputs(
  page: Page,
  inputs: ProjectSensitivitySampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma40Field).inputValue(), value, `${at}: ${name}`);
}

/** A table amount as the page prints it: grouped by `money()`, a negative with an ASCII "-". */
export const shown = (value: string) =>
  value.startsWith("-") ? `-${money(value.slice(1))}` : money(value);

/**
 * The figures the sentences quote. A contrast fixes no break-even, so its price row's break-even
 * and change are left at "0" and only its price sentence's coefficient is checked.
 */
function claimSource({ expected, ...rest }: Ma40Case): ProjectSensitivityClaimSource {
  const fixed = "variables" in rest ? rest.variables : undefined;
  const row = (name: keyof typeof expected.coefficients) =>
    fixed?.[name] ?? {
      breakEven: "0",
      change: "0",
      npvAtTenPercent: "0",
      coefficient: expected.coefficients[name],
    };
  const variables = Object.fromEntries(
    projectSensitivityVariables.map((name) => [name, row(name)]),
  );
  return { ...expected, variables: variables as ProjectSensitivityClaimSource["variables"] };
}

/**
 * The method sentence, the price sentence (only for the sample, which fixes its break-even), then
 * the runnerUp and adverseTen claims, amounts as the page groups them.
 */
export function claimSentences(language: Language, contrast: Ma40Case): string[] {
  const figures = projectSensitivityClaimFigures(claimSource(contrast), contrast.inputs, shown);
  const sentences = projectSensitivityClaimText(language, contrast.expected.claims, figures);
  const [method = "", top = "", ...claims] = sentences;
  return "variables" in contrast ? [method, top, ...claims] : [method, ...claims];
}

/** Every body row of `table`: its row header, then its cells. */
async function readRows(table: Locator) {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
}

/** The NPV table's seven rows: m, D, OCF, A (four places, ungrouped), PV, less I, NPV. */
function npvRows(language: Language, { inputs, expected }: Ma40Case) {
  const t = pjsTexts[language];
  const investment = projectSensitivityFieldText("investment", inputs.investment);
  return [
    [t["pjs.row.contributionMargin"], shown(expected.contributionMargin)],
    [t["pjs.row.depreciation"], shown(expected.depreciation)],
    [t["pjs.row.operatingCashFlow"], shown(expected.operatingCashFlow)],
    [t["pjs.row.annuityFactor"], expected.annuityFactor],
    [t["pjs.row.presentValue"], shown(expected.presentValue)],
    [t["pjs.row.investment"], shown(investment)],
    [t["pjs.row.netPresentValue"], shown(expected.netPresentValue)],
  ];
}

/** The sample's break-even and sensitivity tables, a row per variable in the fixed order. */
function variableRows(language: Language, { variables }: ProjectSensitivityScenario) {
  const label = (name: keyof typeof variables) => pjsTexts[language][`pjs.var.${name}`];
  return {
    breakEven: projectSensitivityVariables.map((name) => {
      const { breakEven, change } = variables[name];
      return [label(name), shown(breakEven), change];
    }),
    sensitivity: projectSensitivityVariables.map((name) => {
      const { npvAtTenPercent, coefficient } = variables[name];
      return [label(name), shown(npvAtTenPercent), coefficient];
    }),
  };
}

/**
 * The NPV table's seven rows; the sample's two variable tables in full, else each contrast's five
 * coefficients; then the four sentences (a contrast's price sentence only by its coefficient).
 */
export async function expectResult(page: Page, language: Language, contrast: Ma40Case, at: string) {
  const t = pjsTexts[language];
  const [npv, breakEven, sensitivity] = tableKeys.map((key) => resultTable(page, language, key));
  await visible(npv);
  assert.deepEqual(await readRows(npv), npvRows(language, contrast), `${at}: ${t["pjs.npv"]}`);
  const claims = await page.locator("p.pjs-claim").allTextContents();
  const expected = claimSentences(language, contrast);
  if ("variables" in contrast) {
    const rows = variableRows(language, contrast);
    assert.deepEqual(await readRows(breakEven), rows.breakEven, `${at}: ${t["pjs.breakEven"]}`);
    assert.deepEqual(
      await readRows(sensitivity),
      rows.sensitivity,
      `${at}: ${t["pjs.sensitivity"]}`,
    );
    assert.deepEqual(claims, expected, `${at}: the sentences`);
    return;
  }
  const coefficients = await readRows(sensitivity);
  const { coefficients: fixed } = contrast.expected;
  assert.deepEqual(
    coefficients.map((row) => row.at(-1)),
    projectSensitivityVariables.map((name) => fixed[name]),
    `${at}: ${t["pjs.coefficient"]}`,
  );
  const [method, top = "", ...rest] = claims;
  assert.deepEqual([method, ...rest], expected, `${at}: the sentences`);
  assert.match(top, topPattern, `${at}: the price sentence`);
  assert.ok(top.includes(` ${fixed.price}`), `${at}: the price sentence quotes ${fixed.price}`);
}

/** D1332: at 390 px none of the three tables scrolls sideways inside its frame. */
export async function expectTablesUnscrolled(page: Page, at: string) {
  const frames = await page.locator(".pjs-table").evaluateAll((tables) =>
    tables.map((table) => {
      const wrap = table.closest(".grid-wrap") as HTMLElement;
      return {
        table: table.getAttribute("aria-label"),
        scroll: wrap.scrollWidth,
        client: wrap.clientWidth,
      };
    }),
  );
  assert.equal(frames.length, tableKeys.length, `${at}: the three table frames`);
  for (const frame of frames)
    assert.ok(frame.scroll <= frame.client, `${at}: a table scrolls ${JSON.stringify(frame)}`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma40Field) {
  const t = pjsTexts[language];
  const text = t[kind === "fix" ? "pjs.fixField" : "pjs.missingField"];
  return text.replace("{field}", t[`pjs.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no table is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.pjs-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".pjs-table").count(), 0, `${at}: no table`);
}

/** A whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: ProjectSensitivityRuleCode,
  at: string,
) {
  const t = pjsTexts[language];
  await visible(page.locator("ul.pjs-rules li").first());
  const rules = await page.locator("ul.pjs-rules li").allTextContents();
  assert.deepEqual(rules, [t[`pjs.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.pjs-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["pjs.outOfScope"], at);
}

/** ✦ opened by keyboard without sending, `whileOpen` checked, then Esc with focus back on ✦. */
export async function withPanel(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  whileOpen: (panel: Locator) => Promise<void>,
) {
  const star = opener(page, language);
  await writes.unchanged(at, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}
