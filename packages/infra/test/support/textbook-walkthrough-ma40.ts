// FAMA-87 (D1332) MA-40, the project sensitivity step of the management-accounting walk, by
// keyboard alone: "Open MA-40" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; the three tables match the sample, price's rows 97.10 / -2.90
// and 366,650.63 / 34.53 and NPV 82,341.62 among them. In Chinese, ✦ opened by Enter quotes NPV,
// the price coefficient and break-even, unit variable cost's coefficient and the four sentences;
// Esc returns focus to ✦. v → 45 (s1) turns both claims; from the sample, F 100000 (s2) turns only
// the adverse claim; from the sample, r 20 (x) leaves only the rule's text and blocks ✦ as out of
// scope; from the sample, p cleared blocks ✦ naming the price. At 390 px, w and the sample in
// Chinese (green), w, n10 and the sample in English (red): every figure whole, the item column at
// least 8rem with no word broken inside it (D1253 ①), none of the three tables scrolling, nothing
// overflowing, and ✦ open covering the page; then x and n3 (T "25%") in each language. Nothing
// is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma40Contrasts, ma40ProjectSensitivity } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTablesUnscrolled,
  fieldReason,
  fillMa40,
  type Ma40Case,
  pjsTexts,
  sampleButton,
  withPanel,
} from "./project-sensitivity-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".pjs-table";
const sample = ma40ProjectSensitivity;
const { inputs, expected, variables } = sample;

/** Steps 4–7 in Chinese: s1, then s2, x and an empty p, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa40(page, { unitVariableCost: "45" });
  await expectResult(page, "zh", ma40Contrasts.lowerCost, "MA-40 s1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa40(page, { fixedCost: "100000" });
  await expectResult(page, "zh", ma40Contrasts.lowerFixedCost, "MA-40 s2");
  await activate(page, sampleButton(page, "zh"));
  await fillMa40(page, { discountRate: "20" });
  await expectRuleBreak(page, "zh", "npv_not_positive", "MA-40 x");
  await activate(page, sampleButton(page, "zh"));
  await fillMa40(page, { price: "" });
  const reason = fieldReason("zh", "missing", "price");
  await expectBlockedReason(page, "zh", reason, "MA-40 p cleared");
  await fillMa40(page, inputs);
  await expectResult(page, "zh", sample, "MA-40 back to the sample");
}

/** At 390 px, x (r 20) and then n3 (T "25%"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const x = `MA-40 x ${language} at 390 px`;
  await fillMa40(page, { discountRate: "20" });
  await expectRuleBreak(page, language, "npv_not_positive", x);
  await expectNoOverflow(page, x);
  const n3 = `MA-40 n3 ${language} at 390 px`;
  await fillMa40(page, { discountRate: inputs.discountRate, taxRate: "25%" });
  const reason = fieldReason(language, "fix", "taxRate");
  await expectBlockedReason(page, language, reason, n3);
  await expectNoOverflow(page, n3);
}

type Witness = [name: string, contrast: Ma40Case];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(page: Page, language: Language, [name, witness]: Witness) {
  const at = `MA-40 ${name} ${language}`;
  await fillMa40(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 3, at);
  await expectTablesUnscrolled(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, each witness in the page's language; ✦ open on the last covers the page; then x, n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  witnesses: readonly Witness[],
) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    let at = "";
    for (const witness of witnesses) at = await expectWitnessLayout(page, language, witness);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa40(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-40. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = pjsTexts[language];
  await visible(page.getByRole("heading", { name: t["pjs.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-40 ${language}`);
}

/** Opens MA-40 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa40(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-40`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/project-sensitivity"));
  await expectResult(page, "en", sample, "MA-40");
  assert.ok(!page.url().includes("sample="), "MA-40: the address keeps no sample");
  await dress(page, "zh", "green");
  const widest: Witness = ["w", ma40Contrasts.widest];
  try {
    const figures = [
      money(expected.netPresentValue),
      expected.coefficients.price,
      money(variables.price.breakEven),
      expected.coefficients.unitVariableCost,
    ];
    const quotes = [...figures, ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-40", quotes, pjsTexts.zh["pjs.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", [widest, ["sample", sample]]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", [
    widest,
    ["n10", ma40Contrasts.tenYears],
    ["sample", sample],
  ]);
}
