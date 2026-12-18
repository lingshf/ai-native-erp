import {
  GENERIC_AMOUNT,
  allOf,
  fitViewport,
  money,
  must,
  mustBeOnScreen,
  plain,
  regionFigures,
  revealBottom,
  revealTop,
  rowsOf,
  until,
} from "./checks.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { L, L65, L69 } from "./labels.mjs";
import { HEIGHT, WIDTH, log } from "./config.mjs";
import { REVEAL_MARGIN } from "../screen.mjs";
import { generate, openSample } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { shoot } from "./shots.mjs";

// FA-11 (FAMA-28): current tax 255,000.00 and deferred tax -2,500.00 give the expense 252,500.00; the answer quotes the unformatted strings of the context.
export function fa11DeferredTax(args, { name = "26-fa11-deferred-tax", extra = [], still = false } = {}) {
  const journal = async (page, _combo, tag) => {
    const preview = page.locator('section[aria-labelledby="deferred-tax-journal"]');
    await mustBeOnScreen(page, preview.locator("table"), `${tag} FA-11 journal preview`);
    must((await preview.locator("tbody tr").count()) >= 2, `${tag} FA-11 journal preview has fewer than two lines`);
    must(
      /252,500\.00/u.test(await preview.innerText()),
      `${tag} FA-11 journal preview does not carry the expense 252,500.00`,
    );
  };
  return calculatorInterpret(args, {
    id: "FA-11",
    table: L.fa11Results,
    figure: /252,500\.00/u,
    explain: L.explainFa11,
    name,
    answerFigure: [/(?<![\d.,])252,?500(?:\.00)?(?![\d.,])/u, ...extra],
    also: journal,
    still,
  });
}

/** A journal preview section: its table on screen with at least two lines, carrying the given figure. */
function journalSection(id, label, figure, { tall = false } = {}) {
  return async (page, _combo, tag) => {
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    if (tall) {
      // Six entries are taller than the 900 px viewport: like the catalogue, this scene (its own browser context) sizes the viewport to the measured section.
      const height = (await section.boundingBox()).height;
      await page.setViewportSize({
        width: WIDTH,
        height: Math.max(HEIGHT, Math.ceil(height) + 2 * REVEAL_MARGIN + 60),
      });
      await revealTop(page, section);
    } else await revealBottom(page, section);
    await mustBeOnScreen(page, section.locator("table"), `${tag} ${label} journal preview`);
    must((await section.locator("tbody tr").count()) >= 2, `${tag} ${label} journal preview has fewer than two lines`);
    must(figure.test(await section.innerText()), `${tag} ${label} journal preview does not carry ${figure}`);
  };
}

// FA-12 (FAMA-30, shipped in v0.35.0, Demo deferred by D1045): the investment carrying amount rolls forward to 4,110,000.00 and the answer quotes it unformatted.
export function fa12EquityMethod(args) {
  return calculatorInterpret(args, {
    id: "FA-12",
    table: L.fa12Roll,
    figure: /4,110,000\.00/u,
    explain: L.explainFa12,
    name: "32-fa12-equity-method",
    answerFigure: /(?<![\d.,])4,?110,?000(?:\.00)?(?!\d|[.,]\d)/u,
    also: journalSection("equity-method-journal", "FA-12", /4,110,000\.00|3,600,000\.00|600,000\.00/u),
  });
}

// FA-13 (FAMA-31): the worksheet moves the parent's cost method to the equity method; the consolidated net income 4,380,000.00 sits in the income section and the answer quotes it.
export function fa13Consolidation(args) {
  const income = async (page, _combo, tag) => {
    const section = page.locator('section[aria-labelledby="consolidation-income"]');
    await revealTop(page, section);
    await mustBeOnScreen(page, section, `${tag} FA-13 consolidated income section`);
    must(
      /4,380,000\.00/u.test(await section.innerText()),
      `${tag} FA-13 income section does not show the consolidated net income 4,380,000.00`,
    );
    await journalSection("consolidation-journal", "FA-13", /\d,\d{3}(?:,\d{3})*\.\d\d/u, { tall: true })(
      page,
      _combo,
      tag,
    );
    must(
      (await page.locator('section[aria-labelledby="consolidation-journal"] tbody').count()) === 6,
      `${tag} FA-13 journal preview does not show all six entries`,
    );
  };
  return calculatorInterpret(args, {
    id: "FA-13",
    table: L.fa13Methods,
    figure: /\d,\d{3}(?:,\d{3})*\.\d\d/u,
    explain: L.explainFa13,
    name: "33-fa13-consolidation",
    answerFigure: /(?<![\d.,])4,?380,?000(?:\.00)?(?!\d|[.,]\d)/u,
    also: income,
  });
}

// FA-14 (FAMA-32): the lease liability 432,947.67 opens the schedule; the answer quotes it unformatted.
export function fa14LeaseLiability(args) {
  return calculatorInterpret(args, {
    id: "FA-14",
    table: L.fa14Schedule,
    figure: /432,947\.67/u,
    explain: L.explainFa14,
    name: "34-fa14-lease-liability",
    answerFigure: /(?<![\d.,])432,?947(?:\.67)?(?!\d|[.,]\d)/u,
    also: journalSection("lease-liability-journal", "FA-14", /432,947\.67|442,947\.67/u),
  });
}

// FA-15 (FAMA-33): 1,000,000.00 bought at 1,000,000.00, effective rate 9.9953 %, interest total 545,000.00 over 5 periods; the answer quotes them unformatted.
export function fa15DebtInvestment(args) {
  const summary = regionFigures(
    ".debt-investment-summary",
    "FA-15 summary",
    [money("1,000,000.00"), /9\.9953\s*%/u, money("545,000.00")],
    { every: true },
  );
  return calculatorInterpret(args, {
    id: "FA-15",
    table: L.fa15Schedule,
    figure: GENERIC_AMOUNT,
    explain: L.explainFa15,
    name: "37-fa15-debt-investment",
    answerFigure: [plain("1000000.00"), /9\.9953/u, plain("545000.00")],
    anchor: (page) => page.locator(".debt-investment-summary").first(),
    also: allOf(
      summary,
      rowsOf(".debt-investment-schedule", "FA-15 schedule", 5),
      journalSection("debt-investment-journal", "FA-15", GENERIC_AMOUNT),
    ),
  });
}

// FA-16 (FAMA-34): the carrying amount 312,548.91 and the OCI balance 14,451.09 at disposal.
export function fa16FvociDebt(args) {
  const summary = regionFigures(".fvoci-debt-summary", "FA-16 summary", [money("312,548.91"), money("14,451.09")], {
    every: true,
  });
  return calculatorInterpret(args, {
    id: "FA-16",
    figure: GENERIC_AMOUNT,
    explain: L.explainFa16,
    name: "38-fa16-fvoci-debt",
    answerFigure: [plain("312548.91"), plain("14451.09")],
    anchor: (page) => page.locator(".fvoci-debt-summary").first(),
    also: allOf(
      summary,
      rowsOf(".fvoci-debt-schedule", "FA-16 schedule", 3),
      journalSection("fvoci-debt-journal", "FA-16", GENERIC_AMOUNT, { tall: true }),
    ),
  });
}

// FA-17 (FAMA-35): FVTPL profit 70,000.00 and the dividends of the FVOCI instrument 12,000.00, retained earnings 58,000.00 at its disposal.
export function fa17FairValueInvestment(args) {
  const regions = regionFigures("section[aria-labelledby='fair-value-investment-journal']", "FA-17 journal", [
    GENERIC_AMOUNT,
  ]);
  const figures = async (page, _combo, tag) => {
    const text = await page.locator("main").first().innerText();
    for (const figure of [money("70,000.00"), money("12,000.00"), money("58,000.00")])
      must(figure.test(text), `${tag} FA-17 page does not carry ${figure}`);
  };
  return calculatorInterpret(args, {
    id: "FA-17",
    table: L.fa17Schedule,
    figure: GENERIC_AMOUNT,
    explain: L.explainFa17,
    name: "39-fa17-fair-value-investment",
    answerFigure: [plain("70000.00"), plain("12000.00"), plain("58000.00")],
    also: allOf(figures, rowsOf(".fair-value-investment-schedule", "FA-17 schedule", 2), regions),
  });
}

// FA-18 (FAMA-36): the closing allowance in the totals region is 230,000.00 over 4 periods; the answer states 200000.00 + 19990.65 + 10009.35 = 230000.00.
export function fa18ExpectedCreditLoss(args) {
  const totals = "[aria-labelledby='expected-credit-loss-totals']";
  return calculatorInterpret(args, {
    id: "FA-18",
    figure: money("230,000.00"),
    explain: L.explainFa18,
    name: "40-fa18-expected-credit-loss",
    answerFigure: [plain("230000.00"), plain("19990.65"), plain("10009.35")],
    anchor: (page) => page.locator(totals),
    also: allOf(
      regionFigures(".expected-credit-loss-schedule", "FA-18 schedule", [money("93,511.09")]),
      rowsOf(".expected-credit-loss-schedule", "FA-18 schedule", 4),
      journalSection("expected-credit-loss-journal", "FA-18", GENERIC_AMOUNT),
    ),
  });
}

// FA-19 (FAMA-37): the liability part 87,011.57 and the equity part 12,988.43 at issue; at conversion 91,830.26 and 94,818.69.
export function fa19BondPayable(args) {
  const split = regionFigures("[aria-labelledby='bond-payable-split']", "FA-19 split", [
    money("87,011.57"),
    money("12,988.43"),
  ]);
  const conversion = regionFigures("[aria-labelledby='bond-payable-conversion']", "FA-19 conversion", [
    money("91,830.26"),
    money("94,818.69"),
  ]);
  return calculatorInterpret(args, {
    id: "FA-19",
    table: L.fa19Schedule,
    figure: money("4,350.58"),
    explain: L.explainFa19,
    name: "41-fa19-bond-payable",
    answerFigure: [plain("87011.57"), plain("12988.43"), plain("91830.26"), plain("94818.69")],
    also: allOf(
      split,
      conversion,
      rowsOf(".bond-payable-schedule", "FA-19 schedule", 2),
      journalSection("bond-payable-journal", "FA-19", GENERIC_AMOUNT),
    ),
  });
}

// Scene 75 (FA-11, FA11-SIGN, D1172): the sample's ✦ answer says, for each of the two totals, which way it moved (增加 / 减少 / 合计不变, rose by / fell by / total was unchanged). The sample's net deferred tax is not zero, so the answer must not say the two movements offset or compare them; the legitimate expense-versus-tax relation and the signed net deferred tax stay allowed.
export function fa11Direction(args) {
  // One regex per named movement: its own unsigned phrase, in a sentence free of offset or comparison wording and of signed amounts. The expense-versus-tax relation and the signed net deferred tax sit in other clauses and stay allowed.
  const movement = (zhSubject, enSubject) => {
    const zhEnd = "。";
    const enEnd = "\\.(?: |$)";
    const zhBan = "抵消|多于|少于|相互|[-\\u2212]\\d";
    const enBan = "offset|more than|less than|[-\\u2212]\\d";
    const zh = `(?:^|${zhEnd})(?:(?!${zhEnd}|${zhBan})[\\s\\S])*?${zhSubject}本期(?:增加 [\\d.,]+ 元|减少 [\\d.,]+ 元|合计不变)(?:(?!${zhEnd}|${zhBan})[\\s\\S])*(?:${zhEnd}|$)`;
    const en = `(?:^|${enEnd})(?:(?!${enEnd}|${enBan})[\\s\\S])*?${enSubject} (?:rose by [\\d.,]+|fell by [\\d.,]+|total was unchanged)(?:(?!${enEnd}|${enBan})[\\s\\S])*(?:${enEnd}|$)`;
    return new RegExp(`${zh}|${en}`, "u");
  };
  return fa11DeferredTax(args, {
    name: "75-fa11-direction",
    extra: [movement("递延所得税资产", "asset"), movement("递延所得税负债", "liability")],
    still: true,
  });
}

// ---- v0.45.0 scenes 97-100 (S69): FA-30 debt restructuring (FAMA-59) and the UI-18 step 1 blocked ✦ on the three asset pages ----
// Selectors and labels come from packages/web/src (debt-restructuring/*, fixed-assets/FixedAssetDepreciation.tsx, inventory/InventoryCosting.tsx, InventoryWriteDown.tsx) and are proven only by the gate-2 real-browser rehearsal (D1036 ①). With the panel closed no demo-AI badge is on screen, so those shots use noBadge with the reason in the log.
const DR_ROUTE = /^#\/debt-restructuring(\?|$)/u;

// The ids sit on the <h4> headings; the amounts are in the table cells of the section they label (debt-restructuring-result.tsx).
const drCreditor = (page) => page.locator('section.dr-side[aria-labelledby="dr-creditor"]');

const drDebtor = (page) => page.locator('section.dr-side[aria-labelledby="dr-debtor"]');

/** The figures sit in a table cell of the side: each must be a cell and fully on screen (27(c)). */
async function sideFigures(page, side, tag, what, figures) {
  const cells = side.locator("td.num");
  for (const figure of figures) {
    const cell = cells.filter({ hasText: money(figure) });
    must((await cell.count()) >= 1, `${tag} ${what}: no amount cell carries ${figure}`);
    await mustBeOnScreen(page, cell, `${tag} ${what} cell ${figure}`);
  }
}

/** Opens FA-30 from the catalogue link; loads the sample only if the page opened without results. */
async function openDr({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-30");
  await recordArrival(page, tag, "FA-30", `catalogue link "${L.open[combo.lang]} FA-30" clicked`, DR_ROUTE);
  if ((await page.locator(".dr-results-body").count()) === 0)
    await page.getByRole("button", { name: L69.loadSample[combo.lang], exact: true }).click();
  await page.locator(".dr-results-body").first().waitFor();
}

// Scene 97 (FA-30, settled with assets): B 1,000,000.00, A 100,000.00, F 860,000.00, T 10,000.00, K 700,000.00. Creditor: carrying 900,000.00, cost 870,000.00, investment loss 40,000.00; debtor: other gain 300,000.00.
export async function fa30Asset(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  const shown = async () => {
    await mustBeOnScreen(page, drCreditor(page), `${tag} FA-30 creditor`);
    await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 debtor`);
    await sideFigures(page, drCreditor(page), tag, "FA-30 creditor", ["900,000.00", "870,000.00", "40,000.00"]);
    await sideFigures(page, drDebtor(page), tag, "FA-30 debtor", ["300,000.00"]);
    const creditor = await drCreditor(page).innerText();
    for (const figure of ["900,000.00", "870,000.00", "40,000.00"])
      must(money(figure).test(creditor), `${tag} FA-30 creditor does not carry ${figure}: ${creditor}`);
    const debtor = await drDebtor(page).innerText();
    must(money("300,000.00").test(debtor), `${tag} FA-30 debtor does not carry 300,000.00: ${debtor}`);
  };
  await revealTop(page, drCreditor(page));
  await shown();
  await shoot(page, combo, `97-fa30-asset-${tag}`, {
    noBadge: "the ✦ panel is closed, no AI content is on screen",
    keepScroll: true,
    check: shown,
  });
}

// Scene 98 (FA-30, debt converted to equity): N 200,000 shares, par 1.00, price 4.30: the creditor's equity investment 870,000.00; the debtor's share capital 200,000.00, premium 660,000.00 and investment income 140,000.00.
export async function fa30Equity(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  await page.getByRole("radio", { name: L69.methodEquity[combo.lang] }).check();
  for (const [field, value] of [
    ["shares", "200000"],
    ["parValue", "1.00"],
    ["sharePrice", "4.30"],
  ])
    await page.locator(`#dr-${field}`).fill(value);
  const shown = async () => {
    await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 equity debtor`);
    await sideFigures(page, drDebtor(page), tag, "FA-30 equity debtor", ["200,000.00", "660,000.00", "140,000.00"]);
    await sideFigures(page, drCreditor(page), tag, "FA-30 equity creditor", ["870,000.00"]);
    const debtor = await drDebtor(page).innerText();
    for (const figure of ["200,000.00", "660,000.00", "140,000.00"])
      must(money(figure).test(debtor), `${tag} FA-30 equity debtor does not carry ${figure}: ${debtor}`);
    const creditor = await drCreditor(page).innerText();
    must(money("870,000.00").test(creditor), `${tag} FA-30 equity creditor does not carry 870,000.00: ${creditor}`);
  };
  // Readiness is the rendered figures only; the viewport is checked after revealTop, so a result below the fold cannot stall the poll.
  await until(
    page,
    async () => {
      const debtor = await drDebtor(page).innerText();
      return ["200,000.00", "660,000.00", "140,000.00"].every((figure) => money(figure).test(debtor));
    },
    `${tag} FA-30 equity figures`,
  );
  await revealTop(page, drCreditor(page));
  await mustBeOnScreen(page, drCreditor(page), `${tag} FA-30 equity creditor`);
  await shown();
  await shoot(page, combo, `98-fa30-equity-${tag}`, {
    noBadge: "the ✦ panel is closed, no AI content is on screen",
    keepScroll: true,
    check: shown,
  });
}

// Scene 98b (FA-30, allowance above the balance): the field error shows, the results are hidden and the ✦ opener is blocked with its title.
export async function fa30CrossField(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  const opener = page.getByRole("button", { name: new RegExp(L69.explainDr[combo.lang], "u") });
  await page.locator("#dr-allowance").fill("1000000.01");
  const issue = page.locator('span[role="alert"]').filter({ hasText: L69.allowanceOver[combo.lang] });
  await issue.first().waitFor();
  await until(
    page,
    async () =>
      (await page.locator(".dr-results-body").count()) === 0 && (await opener.getAttribute("aria-disabled")) === "true",
    `${tag} FA-30 results hidden and ✦ blocked`,
  );
  const shown = async () => {
    await mustBeOnScreen(page, issue, `${tag} FA-30 allowance error`);
    must((await page.locator(".dr-results-body").count()) === 0, `${tag} FA-30 still shows results`);
    must((await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-30 ✦ is not blocked`);
    must(
      (await opener.getAttribute("title")) === L65.fixInputs[combo.lang],
      `${tag} FA-30 ✦ blocked title is not "${L65.fixInputs[combo.lang]}"`,
    );
  };
  await fitViewport(page, [issue.first(), opener], `${tag} FA-30 allowance`);
  await shown();
  log.push({ step: `${tag} FA-30 allowance error`, error: await issue.first().innerText() });
  await shoot(page, combo, `98b-fa30-cross-field-${tag}`, {
    noBadge: "the ✦ is blocked, its panel and badge are closed",
    keepScroll: true,
    check: shown,
  });
}

// Scene 99 (FA-30 ✦): the demo answer quotes the claim, the creditor's cost and carrying amount and both gain or loss sentences.
export function fa30Interpret(args) {
  return calculatorInterpret(args, {
    id: "FA-30",
    figure: money("900,000.00"),
    explain: L69.explainDr,
    name: "99-fa30-interpret",
    route: DR_ROUTE,
    still: true,
    anchor: (page) => drCreditor(page),
    // The answer must carry the direction and the account, not only the numbers (credit to other income for the debtor, debit to investment income for the creditor).
    answerFigure: (combo) => [
      plain("1000000.00"),
      plain("870000.00"),
      plain("900000.00"),
      ...(combo.lang === "zh"
        ? [/(?<![\d.,])40,?000(?:\.00)? 借记投资收益/u, /(?<![\d.,])300,?000(?:\.00)? 贷记其他收益—债务重组收益/u]
        : [
            /(?<![\d.,])40,?000(?:\.00)?[^.]{0,120}debited to investment income/u,
            /(?<![\d.,])300,?000(?:\.00)?[^.]{0,120}credited to other income \(debt restructuring gains\)/u,
          ]),
    ],
    also: async (page, _combo, tag) => {
      await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 debtor`);
      await sideFigures(page, drDebtor(page), tag, "FA-30 debtor", ["300,000.00"]);
      await sideFigures(page, drCreditor(page), tag, "FA-30 creditor", ["900,000.00", "870,000.00", "40,000.00"]);
    },
  });
}
