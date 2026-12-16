// FAMA-62 (D1240) FA-31, the non-monetary asset exchange step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-31" in the companies list fills the sample and leaves no
// `sample` in the address; the page shows the boot ratio 6.25%, the cost 810,000.00, the gain
// 150,000.00 and the carrying-amount comparison 660,000.00. ✦ opened by Enter quotes 810,000.00
// and says 贷记资产处置损益, with the tables clear of the panel (rule 28); Esc returns focus to ✦.
// The arrow keys switch the basis to 否 (case c: 660,000.00, no disposal line); the boot 250,000
// (r=) leaves only the rule's note and blocks ✦. At 390 px, in Chinese (red) and in English
// (green), w1 and w2 (the widest figures) show them whole, scroll inside the tables only, nothing
// overflows and no number is broken across lines; ✦ opened there covers the page (D947). w1's ✦
// at YIELD_FROM leaves the tables clear of the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa31Contrasts,
  fa31NonmonetaryExchange,
  type NonmonetaryExchangeSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { nonmonetaryExchangeEn as en } from "../../../web/src/nonmonetary-exchange/nonmonetary-exchange-labels-en.ts";
import { nonmonetaryExchangeZh as zh } from "../../../web/src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
  expectTableContained,
  YIELD_FROM,
} from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import {
  activate,
  interpretStatements,
  isFocused,
  openFromList,
  tabTo,
} from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa31NonmonetaryExchange;
const texts = { zh, en } as const;
const tables = (page: Page) => page.locator(".ne-table");
const cells = (page: Page) => tables(page).locator("tbody td.num").allTextContents();

/** Every amount of `amounts` begins a cell of the result's tables (a loss adds its words). */
async function expectShown(page: Page, at: string, amounts: readonly string[]) {
  await visible(tables(page).first());
  const shown = await cells(page);
  for (const amount of amounts)
    assert.ok(
      shown.some((cell) => cell.startsWith(money(amount))),
      `${at}: ${amount}`,
    );
}

/** The sample's ratio line, cost, gain and the comparison's cost. */
async function expectSample(page: Page) {
  await visible(page.locator(".ne-ratio").getByText(expected.bootRatio, { exact: false }));
  const alternative = expected.alternative?.cost ?? "";
  await expectShown(page, "FA-31", [expected.cost, expected.gain, alternative]);
}

/** With the panel open, both tables end at the panel (rule 28). */
const keepsTablesClear = (page: Page) => async (panel: Locator) => {
  for (const caption of [zh["ne.measure"], zh["ne.entries"]]) {
    const table = page.getByRole("table", { name: caption, exact: true });
    const frame = page.locator(".grid-wrap").filter({ has: table });
    await expectFrameClear(frame, panel, { name: `FA-31 ${caption}`, cells: ".num" });
  }
  await expectNoOverflow(page, "FA-31");
};

/** Tabs to the group's checked radio and moves with the arrow keys until `value` is checked. */
async function choose(page: Page, group: "basis" | "direction", value: string) {
  const radio = page.locator(`input[name="ne-${group}"][value="${value}"]`);
  if (await radio.isChecked()) return;
  await tabTo(page, page.locator(`input[name="ne-${group}"]:checked`));
  for (let moves = 0; moves < 3 && !(await radio.isChecked()); moves++)
    await page.keyboard.press("ArrowRight");
  assert.ok(await radio.isChecked(), `FA-31: ${group} ${value} chosen by the arrow keys`);
  assert.ok(await isFocused(radio), `FA-31: focus stays on the chosen ${group} (rule 24)`);
}

/** Chooses both radios by keyboard, then fills the shown amounts. */
async function fill(page: Page, input: NonmonetaryExchangeSampleInputs) {
  const { fairValueBasis, bootDirection, ...fields } = input;
  await choose(page, "basis", fairValueBasis);
  await choose(page, "direction", bootDirection);
  for (const [field, value] of Object.entries(fields))
    await page.locator(`#ne-${field}`).fill(value);
}

/** Case c, then r=: the carrying amount without a disposal line, then only the rule's note. */
async function expectCarryingThenRule(page: Page) {
  await choose(page, "basis", "no");
  await expectShown(page, "FA-31 c", [fa31Contrasts.carryingBasis.expected.cost]);
  const accounts = await page.getByRole("table", { name: zh["ne.entries"] }).textContent();
  assert.ok(!accounts?.includes(zh["ne.account.disposalGainLoss"]), "FA-31 c: no disposal line");
  await page.locator("#ne-boot").fill("250000.00");
  await visible(page.locator(".ne-rules").getByText(zh["ne.rule.boot_ratio_at_least_25"]));
  assert.equal(await tables(page).count(), 0, "FA-31 r=: no result");
  const opener = button(page, zh["ne.explain"]);
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-31 r=: ✦ blocked");
}

const NARROW = 390;
const widest = { w1: fa31Contrasts.widestCost, w2: fa31Contrasts.widestLoss } as const;

/** The case's widest figures, shown whole on one line, both tables scrolling inside their frames. */
async function expectWidest(page: Page, name: keyof typeof widest, at: string) {
  const { cost, gain, alternative } = widest[name].expected;
  await expectShown(page, at, [cost, gain, ...(alternative ? [alternative.cost] : [])]);
  for (const at2 of [0, 1]) await expectTableContained(page, tables(page).nth(at2), at);
  const layout = await brokenWords(page, ".ne-table");
  assert.equal(layout.tables, 2, `${at}: the measure table and the entry`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the tables clear. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-31 ${language} with ✦`;
  const opener = button(page, texts[language]["ne.explain"]);
  await writes.unchanged(name, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await expectOverlay(page, panel, NARROW);
    if (wide) {
      await page.setViewportSize({ width: YIELD_FROM, height: 844 });
      try {
        await keepsTablesClear(page)(panel);
      } finally {
        await page.setViewportSize({ width: NARROW, height: 844 });
      }
    }
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener), `${name}: focus returns to ✦`);
}

/** At 390 px in the page's language, w1 and w2: whole figures, no break or overflow, ✦ over. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["w1", "w2"] as const) {
      const at = `FA-31 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectWidest(page, name, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1" && language === "zh");
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-31. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["ne.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ne.sample"], exact: true }).click();
  await expectSample(page);
}

/** FA-31 from the list of `host`: the sample, ✦, case c, r=, then 390 px in zh and en. */
export async function walkFa31(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-31", `#/nonmonetary-exchange?company=${host}`);
  await expectSample(page);
  await interpretStatements(
    page,
    guard,
    "FA-31",
    [money(expected.cost), "贷记资产处置损益"],
    zh["ne.explain"],
    keepsTablesClear(page),
  );
  await expectCarryingThenRule(page);
  await expectNarrow(page, guard, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, guard, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
