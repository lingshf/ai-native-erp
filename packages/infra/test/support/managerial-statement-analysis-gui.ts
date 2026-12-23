// FAMA-89 (D1337): MA-41's page as the GUI tests read it — its ten fields, the summary, DuPont and
// substitution tables, the substitution and two claim sentences and the whole-set rules' text,
// each figure written by `money()` (D1228) with the tables' ASCII "-" — shared by the
// teaching-sample E2E (textbook-sample-ma41-gui) and the MA walk (textbook-walkthrough-ma41).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type ManagerialStatementAnalysisRuleCode,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisFieldText,
  managerialStatementAnalysisMethodText,
} from "@erp/core/contracts/managerial-statement-analysis";
import type {
  ManagerialStatementAnalysisContrast,
  ManagerialStatementAnalysisSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { managerialStatementAnalysisEn as en } from "../../../web/src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../../../web/src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const msaTexts = { zh, en } as const;
export type Ma41Field = keyof ManagerialStatementAnalysisSampleInputs;
/** The sample and every contrast fix all three tables. */
export type Ma41Case = ManagerialStatementAnalysisContrast;

export const field = (page: Page, name: Ma41Field) => page.locator(`#msa-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, msaTexts[language]["msa.explain"]);
/** The sample button, which refills all ten inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: msaTexts[language]["msa.sample"], exact: true });

const tableKeys = ["msa.summary", "msa.dupont", "msa.substitution"] as const;
type TableKey = (typeof tableKeys)[number];
/** One of the three tables, named by its title. */
export const resultTable = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: msaTexts[language][key], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa41(
  page: Page,
  inputs: Partial<ManagerialStatementAnalysisSampleInputs>,
) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma41Field).fill(value);
}

/** The ten inputs read back from the page. */
export async function expectMa41Inputs(
  page: Page,
  inputs: ManagerialStatementAnalysisSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma41Field).inputValue(), value, `${at}: ${name}`);
}

/** A table figure as the page prints it: grouped by `money()`, a negative with an ASCII "-". */
export const shown = (value: string) =>
  value.startsWith("-") ? `-${money(value.slice(1))}` : money(value);

const figuresOf = ({ inputs, expected }: Ma41Case) =>
  managerialStatementAnalysisClaimFigures(expected, inputs, shown);

/** The page's three sentences: substitution, spread and mainDriver, figures as the page groups them. */
export const claimSentences = (language: Language, contrast: Ma41Case): string[] => [
  ...managerialStatementAnalysisClaimText(language, contrast.expected.claims, figuresOf(contrast)),
];

/** The answer's sentences: the method sentence, then the page's three. */
export const answerSentences = (language: Language, contrast: Ma41Case): string[] => [
  managerialStatementAnalysisMethodText(language, figuresOf(contrast)),
  ...claimSentences(language, contrast),
];

/** Every body row of `table`: its row header, then its cells. */
async function readRows(table: Locator) {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
}

/** The three tables' rows with the task book's row names, in the page's language. */
export function tableRows(language: Language, { inputs, expected }: Ma41Case) {
  const t = msaTexts[language];
  const { prior, current, steps, effects } = expected;
  const items = {
    netOperatingAssets: "NetOperatingAssets",
    netDebt: "NetDebt",
    operatingProfit: "OperatingProfit",
    interest: "Interest",
  } as const;
  const typed = (key: keyof typeof items) => [
    t[`msa.row.${key}`],
    shown(managerialStatementAnalysisFieldText(inputs[`prior${items[key]}`])),
    shown(managerialStatementAnalysisFieldText(inputs[`current${items[key]}`])),
  ];
  const derived = (key: "equity" | "netProfit") => [
    t[`msa.row.${key}`],
    shown(prior[key]),
    shown(current[key]),
  ];
  const ratios = [
    "operatingMargin",
    "turnover",
    "returnOnNetOperatingAssets",
    "interestRate",
    "spread",
    "leverage",
    "leverageContribution",
    "returnOnEquity",
  ] as const;
  return {
    summary: [
      typed("netOperatingAssets"),
      typed("netDebt"),
      derived("equity"),
      typed("operatingProfit"),
      typed("interest"),
      derived("netProfit"),
    ],
    dupont: ratios.map((r) => [t[`msa.ratio.${r}`], shown(prior[r]), shown(current[r])]),
    substitution: [
      [t["msa.swap.prior"], shown(prior.returnOnEquity), ""],
      [t["msa.swap.operating"], shown(steps.afterOperating), shown(effects.operating)],
      [t["msa.swap.interestRate"], shown(steps.afterInterestRate), shown(effects.interestRate)],
      [t["msa.swap.leverage"], shown(current.returnOnEquity), shown(effects.leverage)],
      [t["msa.swap.total"], "", shown(effects.total)],
    ],
  };
}

/** All three tables row by row, the three sentences verbatim and the rounding footnote. */
export async function expectResult(page: Page, language: Language, contrast: Ma41Case, at: string) {
  const t = msaTexts[language];
  const rows = tableRows(language, contrast);
  const [summary, dupont, substitution] = tableKeys.map((key) => resultTable(page, language, key));
  await visible(summary);
  assert.deepEqual(await readRows(summary), rows.summary, `${at}: ${t["msa.summary"]}`);
  assert.deepEqual(await readRows(dupont), rows.dupont, `${at}: ${t["msa.dupont"]}`);
  assert.deepEqual(
    await readRows(substitution),
    rows.substitution,
    `${at}: ${t["msa.substitution"]}`,
  );
  const claims = await page.locator("p.msa-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  await visible(page.locator("p.msa-note").getByText(t["msa.rounding"], { exact: true }));
}

/** D1337: at 390 px none of the three tables scrolls sideways inside its frame. */
export async function expectTablesUnscrolled(page: Page, at: string) {
  const frames = await page.locator(".msa-table").evaluateAll((tables) =>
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
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma41Field) {
  const t = msaTexts[language];
  const text = t[kind === "fix" ? "msa.fixField" : "msa.missingField"];
  return text.replace("{field}", t[`msa.${name}`]);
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
  await visible(page.locator("p.msa-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".msa-table").count(), 0, `${at}: no table`);
}

/** A whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: ManagerialStatementAnalysisRuleCode,
  at: string,
) {
  const t = msaTexts[language];
  await visible(page.locator("ul.msa-rules li").first());
  const rules = await page.locator("ul.msa-rules li").allTextContents();
  assert.deepEqual(rules, [t[`msa.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.msa-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["msa.outOfScope"], at);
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
