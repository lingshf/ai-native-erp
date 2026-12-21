// FAMA-77 (D1311): MA-34's page as the GUI tests read it — its fields, the discount, buying and
// leasing tables' fifteen values, the claim and detail sentences and the whole-set rule's text,
// each amount written by `money()` (D1228) and the rate and factors as calculated — shared by the
// teaching-sample E2E (textbook-sample-ma34-gui) and the MA walk (textbook-walkthrough-ma34).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyFieldText,
} from "@erp/core/contracts/lease-or-buy";
import type { LeaseOrBuyContrast, LeaseOrBuySampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { leaseOrBuyEn as en } from "../../../web/src/lease-or-buy/lease-or-buy-labels-en.ts";
import { leaseOrBuyZh as zh } from "../../../web/src/lease-or-buy/lease-or-buy-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const lbTexts = { zh, en } as const;
export type Ma34Field = keyof LeaseOrBuySampleInputs;

export const field = (page: Page, name: Ma34Field) => page.locator(`#lb-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, lbTexts[language]["lb.explain"]);
const table = (page: Page, language: Language, key: "lb.discount" | "lb.buying" | "lb.leasing") =>
  page.getByRole("table", { name: lbTexts[language][key], exact: true });
export const discountTable = (page: Page, language: Language) =>
  table(page, language, "lb.discount");

/** Types the given inputs in Tab order. */
export async function fillMa34(page: Page, inputs: Partial<LeaseOrBuySampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma34Field).fill(value);
}

/** The eight inputs read back from the page. */
export async function expectMa34Inputs(page: Page, inputs: LeaseOrBuySampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma34Field).inputValue(), value, `${at}: ${name}`);
}

/** The decision and residual-tax sentences, then the detail sentence, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: LeaseOrBuyContrast) {
  const residual = leaseOrBuyFieldText("residualProceeds", inputs.residualProceeds);
  const figures = leaseOrBuyClaimFigures(expected, residual, money);
  return leaseOrBuyClaimText(language, expected.claims, figures);
}

/** Each table's values in row order: r, AF, DF as calculated; every amount by `money()`. */
export function leaseOrBuyRows({ expected: e }: LeaseOrBuyContrast) {
  return {
    discount: [e.afterTaxBorrowingRate, e.annuityFactor, e.discountFactor],
    buying: [
      e.annualDepreciation,
      e.depreciationTaxShield,
      e.pvTaxShields,
      e.bookValueAtEnd,
      e.disposalGain,
      e.gainTax,
      e.afterTaxResidual,
      e.pvResidual,
      e.netCostOfBuying,
    ].map(money),
    leasing: [e.afterTaxRent, e.pvAfterTaxRent, e.netAdvantageOfLeasing].map(money),
  };
}

/** The three tables show exactly the case's fifteen values, and the sentences are its three. */
export async function expectLeaseOrBuy(
  page: Page,
  language: Language,
  lease: LeaseOrBuyContrast,
  at: string,
) {
  const rows = leaseOrBuyRows(lease);
  await visible(discountTable(page, language));
  for (const key of ["discount", "buying", "leasing"] as const) {
    const cells = await table(page, language, `lb.${key}`).locator("td.num").allTextContents();
    assert.deepEqual(cells, rows[key], `${at}: ${lbTexts[language][`lb.${key}`]}`);
  }
  const claims = await page.locator(".lb-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, lease), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma34Field) {
  const t = lbTexts[language];
  const text = t[kind === "fix" ? "lb.fixField" : "lb.missingField"];
  return text.replace("{field}", t[`lb.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no result is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.lb-note").getByText(reason, { exact: true }));
  assert.equal(await discountTable(page, language).count(), 0, `${at}: no result`);
}

/** x: no result tables, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = lbTexts[language];
  const rules = await page.locator("ul.lb-rules li").allTextContents();
  assert.deepEqual(rules, [t["lb.rule.lease_exceeds_tax_life"]], `${at}: the rule`);
  await expectBlockedReason(page, language, t["lb.outOfScope"], at);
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
