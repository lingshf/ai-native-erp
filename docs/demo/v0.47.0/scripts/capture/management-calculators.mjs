import { generate, openSample } from "./navigation.mjs";
import { L, L65, L70, L71, L72 } from "./labels.mjs";
import {
  MINUS,
  allOf,
  money,
  must,
  mustBeOnScreen,
  plain,
  regionFigures,
  resultFigures,
  revealBottom,
  revealTop,
} from "./checks.mjs";
import { answerText, oldAnswer, sendInterpretation, shoot, waitAnswer } from "./shots.mjs";
import { FLV_ROUTE, calculatorInterpret } from "./calculator-interpret.mjs";
import { HEIGHT, WIDTH, log } from "./config.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";

// v0.42.0 scenes 71-75: routes and locators (top level, before the scene loop runs).
const SALES_MIX_ROUTE = /^#\/management\/sales-mix(\?|$)/u;

const salesMixTable = (page) => page.locator('table[aria-labelledby="sm-mix-table"]');

const salesMixProducts = (page) => page.locator('table[aria-labelledby="sm-products-table"]');

const COC_ROUTE = /^#\/management\/cost-of-capital(\?|$)/u;

const cocTable = (page) => page.locator('table[aria-labelledby="coc-results"]');

// MA-13 (FAMA-26): opened from the catalogue link, which prefills the sample. The page shows ROI now 20.00 %, after accepting 19.54 % and residual income after 59,000.00 (as in the walkthrough test); the 19.54 form is matched with an optional space before the percent sign.
// No result cell is bound; the table is read by role and name, and the demo-AI answer is checked for the quoted ROI. The exact percent and ✦ label strings come from source, not a run (a plan gap).
export async function ma13InvestmentCenter({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-13");
  const table = page.getByRole("table", { name: L.ma13Table[combo.lang], exact: true });
  await table.waitFor();
  const text = await table.innerText();
  const figures = async () => {
    const shown = await table.innerText();
    must(/19\.54\s?%/u.test(shown) && shown.includes("59,000.00"), `${tag} MA-13 figures not in the table`);
    must(await table.isVisible(), `${tag} MA-13 table not visible`);
  };
  must(/19\.54\s?%/u.test(text) && text.includes("59,000.00"), `${tag} MA-13 figures not in the table`);
  await page.getByRole("button", { name: new RegExp(L.explain13[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const answer = await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();
  const quoted = async () => {
    await figures();
    const now = await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();
    must(now.includes("19.54"), `${tag} MA-13 answer does not quote 19.54`);
  };
  must(answer.includes("19.54"), `${tag} MA-13 answer does not quote 19.54`);
  await shoot(page, combo, `20-ma13-investment-center-${tag}`, { check: quoted });
}

// MA-15 (FAMA-29): the sample under-applies 2,000.00 of overhead, which closes to cost of goods sold (adjusted 102,000.00). The table asserted is the job cost sheet; the difference section must be on screen as well. The answer figure is bound to the under-applied wording, so the tail of 102000.00 cannot match.
export function ma15JobCosting(args) {
  const difference = async (page, combo, tag) => {
    const section = page.locator('section[aria-labelledby="job-costing-difference"]');
    await mustBeOnScreen(page, section, `${tag} MA-15 overhead difference`);
    const text = await section.innerText();
    must(
      /(少分配|Under-applied)/u.test(text) && /(?<![\d.,])2,000\.00(?![\d.,])/u.test(text),
      `${tag} MA-15 difference section does not show the under-applied 2,000.00: ${text}`,
    );
  };
  const answerFigure = /少分配 (?<![\d.,])2,?000(?:\.00)? ?元|(?<![\d.,])2,?000(?:\.00)? is under-applied/u;
  return calculatorInterpret(args, {
    id: "MA-15",
    table: L.ma15Results,
    figure: /182,500\.00/u,
    explain: L.explainMa15,
    name: "27-ma15-job-costing",
    answerFigure,
    also: difference,
  });
}

// MA-14 (FAMA-27): the acceptable range 38.00 to 50.00 must also be on screen (the D1028 gap), and the answer quotes both bounds.
export async function ma14TransferPricing({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-14");
  const compared = page.getByRole("table", { name: L.ma14Results[combo.lang], exact: true });
  const range = page.locator("section.transfer-range");
  // The comparison table scrolls inside its own .grid-wrap.scroll-hint (the product design); in English it is wider than the window, so the wrap is what must lie on screen, with its method column and first value column readable inside it.
  const wrap = compared.locator(
    'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " grid-wrap ")][1]',
  );
  await compared.waitFor();
  const shown = async () => {
    await revealBottom(page, compared);
    await mustBeOnScreen(page, wrap, `${tag} MA-14 comparison table (scroll wrap)`);
    // A box that merely starts inside the wrap could be clipped to a sliver: the method heading and the first value column header must be fully readable inside the wrap (the wider columns scroll, as in scene 21).
    await mustBeOnScreen(page, compared.locator("thead th").nth(0), `${tag} MA-14 method column header`, wrap);
    await mustBeOnScreen(page, compared.locator("thead th").nth(1), `${tag} MA-14 first value column header`, wrap);
    await mustBeOnScreen(
      page,
      compared.locator("tbody tr").first().locator("th").first(),
      `${tag} MA-14 first method name`,
      wrap,
    );
    await mustBeOnScreen(page, range, `${tag} MA-14 range`);
    const text = await range.innerText();
    must(text.includes("38.00") && text.includes("50.00"), `${tag} MA-14 range does not show 38.00 and 50.00`);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainMa14[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(/38\.00/u.test(now) && /50\.00/u.test(now), `${tag} MA-14 answer does not quote the range: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} MA-14 answer`, answer: await answerText(page) });
  await shoot(page, combo, `28-ma14-transfer-pricing-${tag}`, { check: quoted });
  // 回顾 A4 (wide table): where the comparison is wider than its wrap (en), scroll only the wrap to its end and shoot again, with the last column header fully inside the wrap. The viewport and the assertions above stay as they are.
  const overflows = await wrap.evaluate((element) => element.scrollWidth > element.clientWidth);
  if (overflows) {
    await wrap.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    await page.waitForTimeout(200);
    const atEnd = async () => {
      await mustBeOnScreen(
        page,
        compared.locator("thead th").last(),
        `${tag} MA-14 last column header (scrolled)`,
        wrap,
      );
      await mustBeOnScreen(page, range, `${tag} MA-14 range (scrolled)`);
    };
    await atEnd();
    await shoot(page, combo, `28-ma14-transfer-pricing-${tag}-scrolled`, { keepScroll: true, check: atEnd });
  }
}

// ---- v0.39.0 scenes 49-54 (FAMA-39/40/41, AI-26/27/28). Selectors and labels are inferred from packages/web/src and need the gate-2 real-Chrome run (see scripts/README.md).

// Scene 49 (MA-16, FAMA-39): the sample sells 8,000 of 10,000 units; variable costing profit 56,000.00, absorption costing profit 80,000.00, difference 24,000.00 (absorption higher). Both profit statements and the summary must be on screen; the answer quotes the three unformatted.
export function ma16VariableCosting(args) {
  const statements = async (page, _combo, tag) => {
    for (const id of ["variable-costing-variable", "variable-costing-absorption"])
      await mustBeOnScreen(page, page.locator(`table#${id}`), `${tag} MA-16 statement ${id}`);
    await regionFigures(".variable-costing-summary", "MA-16 summary", [
      money("56,000.00"),
      money("80,000.00"),
      money("24,000.00"),
    ])(page, _combo, tag);
  };
  return calculatorInterpret(args, {
    id: "MA-16",
    figure: money("24,000.00"),
    explain: L.explainMa16,
    name: "49-ma16-variable-costing",
    answerFigure: [plain("56000.00"), plain("80000.00"), plain("24000.00")],
    anchor: (page) => page.locator(".variable-costing-summary"),
    also: statements,
  });
}

// ---- v0.39.0 scenes 55-58 (FAMA-42/43/44, AI-29). Selectors and labels are inferred from packages/web/src and need the gate-2 real-Chrome run (see scripts/README.md).

// Scene 55 (MA-17, FAMA-42): the sample's three methods for workshop 1 are 55,277.78 / 53,111.11 / 53,877.55, each column totalling 100,000.00. After interpreting, moving the power department (S2) up changes the step-down order: workshop 1 becomes 56,000.00 and the old answer carries the "inputs changed" hint (second shot, 55b).
export async function ma17SupportAllocation(args) {
  const { page, combo, tag } = args;
  const table = page.locator("table.support-table");
  const figures = async () => {
    const text = await table.innerText();
    for (const figure of ["55,277.78", "53,111.11", "53,877.55", "100,000.00"])
      must(money(figure).test(text), `${tag} MA-17 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "MA-17",
    figure: money("55,277.78"),
    explain: L.explainMa17,
    name: "55-ma17-support-allocation",
    answerFigure: [plain("55277.78"), plain("53111.11"), plain("53877.55")],
    anchor: () => table,
    also: async () => figures(),
  });
  await page.getByRole("button", { name: L.moveUpS2[combo.lang] }).click();
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, table);
    must(
      money("56,000.00").test(await table.innerText()),
      `${tag} MA-17 step-down column does not show 56,000.00 after moving S2 up`,
    );
    await mustBeOnScreen(page, hint, `${tag} MA-17 stale hint`);
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${tag} MA-17 old answer`,
    );
  };
  await stale();
  await shoot(page, combo, `55b-ma17-reordered-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 58 (MA-18, FAMA-44): the sample's three allocation methods give product A 72,000.00 / 80,000.00 / 83,636.36, and processing A further adds 18,000.00. The answer quotes those figures.
export function ma18JointProducts(args) {
  const { page, tag } = args;
  const table = page.locator("table.joint-table").first();
  const decisions = page.locator('table[aria-labelledby="joint-decisions"]');
  const figures = async () => {
    const text = await table.innerText();
    for (const figure of ["72,000.00", "80,000.00", "83,636.36"])
      must(money(figure).test(text), `${tag} MA-18 allocation table does not carry ${figure}: ${text}`);
    await mustBeOnScreen(page, decisions, `${tag} MA-18 decisions table`);
    must(
      money("18,000.00").test(await decisions.innerText()),
      `${tag} MA-18 decisions table does not carry the increment 18,000.00`,
    );
  };
  return calculatorInterpret(args, {
    id: "MA-18",
    figure: money("83,636.36"),
    explain: L.explainMa18,
    name: "58-ma18-joint-products",
    answerFigure: [plain("72000.00"), plain("80000.00"), plain("83636.36"), plain("18000.00")],
    anchor: () => table,
    also: async () => figures(),
  });
}

// Scene 60 (MA-19, FAMA-47): Q2 borrows 150,000.00, the year's interest is 3,400.00 and year-end cash is 111,600.00; the answer quotes the borrowing and the year-end cash (the interest total is a page figure only).
export function ma19CashBudget(args) {
  const figures = regionFigures(
    ".cash-table",
    "MA-19 quarterly tables",
    [money("150,000.00"), money("3,400.00"), money("111,600.00")],
    { every: true },
  );
  return calculatorInterpret(args, {
    id: "MA-19",
    figure: money("111,600.00"),
    explain: L.explainMa19,
    name: "60-ma19-cash-budget",
    route: /^#\/management\/cash-budget(\?|$)/u,
    answerFigure: [plain("150000.00"), plain("111600.00")],
    anchor: (page) => page.locator(".cash-table").first(),
    also: figures,
  });
}

// Scene 62 (MA-20, FAMA-49): Q 600 with total 2,520.00, the custom lot 400 (preloaded by the sample) at 2,720.00, 200.00 more, and reorder point 80.
export function ma20EconomicOrderQuantity(args) {
  const costs = regionFigures(".eoq-costs-table", "MA-20 cost table", [
    money("2,520.00"),
    money("2,720.00"),
    money("200.00"),
  ]);
  const reorder = regionFigures(
    ".eoq-table",
    "MA-20 tables",
    [new RegExp(`(?:${L.reorderPoint.zh}|${L.reorderPoint.en.replace(/[()]/gu, "\\$&")})\\s+80(?![\\d.,])`, "u")],
    { every: true },
  );
  const answerFigure = [
    /经济订货量 600 件|Order 600 units at a time/u,
    plain("2520.00"),
    plain("2720.00"),
    plain("200.00"),
    /再订货点 80 件|reorder point is 80(?!\d|[.,]\d)/u,
  ];
  return calculatorInterpret(args, {
    id: "MA-20",
    figure: money("2,520.00"),
    explain: L.explainMa20,
    name: "62-ma20-economic-order-quantity",
    route: /^#\/management\/economic-order-quantity(\?|$)/u,
    answerFigure,
    anchor: (page) => page.locator(".eoq-costs-table").first(),
    also: allOf(costs, reorder),
  });
}

// Scene 65 (AUDIT-03 spot check 2, MA-19 without borrowing): Q2 capital spending 0.00 leaves cash above the minimum all year (year-end cash 415,000.00). The page says nothing is repaid and no loan is owed, never "every loan is repaid"; the answer says nothing needs to be borrowed and carries no borrowing, repayment or all-repaid sentence.
export async function ma19NoBorrowing({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-19");
  await recordArrival(
    page,
    tag,
    "MA-19",
    `catalogue link "${L.open[combo.lang]} MA-19" clicked`,
    /^#\/management\/cash-budget(\?|$)/u,
  );
  const table = page.locator(".cash-table").first();
  await table.waitFor();
  await page.locator("#cash-capitalSpending-1").fill("0.00");
  await page.getByText(L.noLoan[combo.lang], { exact: true }).waitFor();
  const borrowing = /季初借入|borrows [\d.]+ at the start|融资前余额低于最低现金余额|Below the minimum of/u;
  const repayment = /季末先还最早的借款|Repaid at quarter end|借款已全部还清|Every loan is repaid by year end/u;
  const shown = async () => {
    await revealTop(page, table);
    await mustBeOnScreen(page, table, `${tag} MA-19 quarterly table`);
    const text = await page.locator("main").innerText();
    for (const note of [L.noRepayment, L.noLoan])
      must(text.includes(note[combo.lang]), `${tag} MA-19 page does not say "${note[combo.lang]}"`);
    must(money("415,000.00").test(text), `${tag} MA-19 page does not show the year-end cash 415,000.00`);
    must(
      !text.includes(L.allRepaidNote[combo.lang]),
      `${tag} MA-19 page says every loan is repaid although none was taken`,
    );
    must(!/还第 \d+ 季借款|repays [\d,.]+ of the Q\d loan/u.test(text), `${tag} MA-19 page lists a loan repayment`);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainMa19[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(
      combo.lang === "zh" ? now.includes("全年无需借款。") : now.includes("Nothing needs to be borrowed this year."),
      `${tag} MA-19 answer does not say nothing needs to be borrowed: ${now}`,
    );
    must(plain("415000.00").test(now), `${tag} MA-19 answer does not quote the year-end cash 415000.00: ${now}`);
    // The fixed "principles" paragraph names borrowing and repayment in general; only the claim part is checked.
    const claim = now.replace(/(?:会计原理|Accounting principles?)[:：][^\n]*/gu, "");
    must(!borrowing.test(claim), `${tag} MA-19 answer talks of borrowing: ${now}`);
    must(!repayment.test(claim), `${tag} MA-19 answer talks of repayment or all loans repaid: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} MA-19 no-borrowing answer`, answer: await answerText(page) });
  await shoot(page, combo, `65-ma19-no-borrowing-${tag}`, { check: quoted });
}

// ---- v0.41.0 scenes 66-70: selectors, labels and figures from packages/web/src (high-low, trade-master, ai-interpret), the web tests and infra demo-ai-high-low.ts / demo-ai-trade-config*.ts; proven only by the gate-2 real-browser rehearsal ----

// Scene 66 (MA-21, FAMA-51): sample opened from the catalogue link. High point period 4 (7,000 / 21,000.00), low point period 3 (3,000 / 12,600.00), b 2.1000, a 6,300.00, y0 at forecast 6,500 = 19,950.00; the answer quotes b, a and y0 unformatted. Then the forecast is changed to 8,000 and the page shows the stale hint (66b) beside the old answer.
export async function ma21HighLow(args) {
  const { page, combo, tag } = args;
  const points = page.locator('table[aria-labelledby="hl-points-table"]');
  const figures = async () => {
    const text = await page.locator(".hl-results-body").innerText();
    for (const figure of ["21,000.00", "12,600.00", "2.1000", "6,300.00", "19,950.00"])
      must(text.includes(figure), `${tag} MA-21 results do not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "MA-21",
    figure: money("21,000.00"),
    explain: L.explainMa21,
    name: "66-ma21-high-low",
    route: /^#\/management\/high-low(\?|$)/u,
    answerFigure: [plain("2.1000"), plain("6300.00"), plain("19950.00")],
    anchor: () => points,
    also: async () => figures(),
  });
  await page.locator("#hl-forecast").fill("8000");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const forecast = page.locator("#hl-forecast");
  const stale = async () => {
    await mustBeOnScreen(page, points, `${tag} MA-21 points table`);
    await mustBeOnScreen(page, forecast, `${tag} MA-21 forecast field`);
    const held = (await forecast.inputValue()).trim();
    must(/^8,?000(?:\.00)?$/u.test(held), `${tag} MA-21 forecast field holds ${held}, expected 8000`);
    await mustBeOnScreen(page, hint, `${tag} MA-21 stale hint`);
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${tag} MA-21 old answer`,
    );
  };
  await revealTop(page, points);
  await stale();
  await shoot(page, combo, `66b-ma21-high-low-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 67 (MA-21 tie): the sample's ✦ is opened and answered first (the demo-AI badge is in its panel), then period 1's activity is set to 7,000, equal to period 4's. The page names the two tied periods, shows no result tables and marks the open answer stale; the panel stays open (FAMA-42: a tie blocks only a closed ✦).
export async function ma21Tie({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-21");
  await page.getByRole("button", { name: new RegExp(L.explainMa21[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  await page.locator("#hl-rows-0-activity").fill("7000");
  const tie = page.locator(".hl-tie");
  await tie.waitFor();
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const answer = page.locator(".ai-interpret article.ai-result .ai-interpret-answer");
  const star = page.getByRole("button", { name: new RegExp(L.explainMa21[combo.lang], "u") });
  const check = async () => {
    await mustBeOnScreen(page, tie, `${tag} MA-21 tie note`);
    const note = await tie.innerText();
    must(
      combo.lang === "zh"
        ? /第 1、4 期业务量并列最高。/u.test(note)
        : /Periods 1, 4 share the highest activity\./u.test(note),
      `${tag} MA-21 tie note does not name periods 1 and 4: ${note}`,
    );
    must((await page.locator("table.hl-table").count()) === 0, `${tag} MA-21 still shows result tables while tied`);
    await mustBeOnScreen(page, star, `${tag} MA-21 ✦`);
    await mustBeOnScreen(page, hint, `${tag} MA-21 stale hint`);
    await mustBeOnScreen(page, answer, `${tag} MA-21 old answer`);
  };
  // The tie note sits below the form: like the catalogue, this scene (its own browser context) sizes the viewport to the note and the answer panel.
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of [tie, answer]) {
    const box = await part.boundingBox();
    must(box !== null, `${tag} MA-21 scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
  await check();
  log.push({ step: `${tag} MA-21 tie`, note: await tie.innerText(), answer: await answerText(page) });
  await shoot(page, combo, `67-ma21-tie-${tag}`, { check });
}

// ---- v0.42.0 scenes 71-75: selectors, labels and figures from packages/web/src (sales-mix, government-grant, deferred-tax), design/tasks/FAMA-52/53/FA11-SIGN and infra demo-ai-sales-mix.ts / demo-ai-government-grant.ts / demo-ai-deferred-tax.ts; proven only by the gate-2 real-browser rehearsal ----

// Scene 71 (MA-22, FAMA-53): the sample (F 147,000.00, T 49,000.00; products 100/60 x2, 80/50 x3, 50/35 x5): W 245.00, S 690.00, ratio 35.51%, break-even 600.00 mix units and 414,000.00, target 800.00 and 552,000.00. The answer quotes the unformatted W, S and ratio. Scene 71b: F is changed to the valid 147001.00; the page shows the stale hint and keeps the old answer; the changed field, the table, the hint and the answer are all on screen.
export async function ma22SalesMix(args) {
  const { page, combo, tag } = args;
  const mix = salesMixTable(page);
  const figures = async () => {
    const text = await mix.innerText();
    for (const figure of ["245.00", "690.00", "35.51", "600.00", "414,000.00", "800.00", "552,000.00"])
      must(text.includes(figure), `${tag} MA-22 mix table does not carry ${figure}: ${text}`);
    const products = await salesMixProducts(page).innerText();
    for (const figure of ["1,200.00", "1,800.00", "3,000.00"])
      must(
        products.includes(figure),
        `${tag} MA-22 products table does not carry the break-even units ${figure}: ${products}`,
      );
  };
  await calculatorInterpret(args, {
    id: "MA-22",
    figure: money("245.00"),
    explain: L.explainSalesMix,
    name: "71-ma22-sales-mix",
    route: SALES_MIX_ROUTE,
    answerFigure: [plain("245.00"), plain("690.00"), plain("35.51")],
    anchor: () => mix,
    also: async () => figures(),
    still: true,
  });
  const field = page.locator("#sm-fixedCosts");
  await field.fill("147001.00");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await mustBeOnScreen(page, field, `${tag} MA-22 fixed costs field`);
    await mustBeOnScreen(page, mix, `${tag} MA-22 mix table`);
    await mustBeOnScreen(page, hint, `${tag} MA-22 stale hint`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} MA-22 old answer`);
    must(/147,?001(?:\.00)?/u.test(await field.inputValue()), `${tag} MA-22 fixed costs field does not hold 147001.00`);
  };
  // The field sits above the products table: like scene 67, this scene (its own browser context) sizes the viewport to the field, the mix table and the answer.
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of [field, mix, oldAnswer(page)]) {
    const box = await part.boundingBox();
    must(box !== null, `${tag} MA-22 scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
  await stale();
  log.push({ step: `${tag} MA-22 stale`, hint: await hint.innerText() });
  await shoot(page, combo, `71b-ma22-sales-mix-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 72 (MA-22, FAMA-53 W <= 0, task book case 5): product C's unit variable cost 86.00 gives cm -36.00 and W -10.00. The page shows no break-even or target numbers; the open ✦ still answers, quoting W.
export async function ma22NotPositive({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-22");
  await recordArrival(page, tag, "MA-22", `catalogue link "${L.open[combo.lang]} MA-22" clicked`, SALES_MIX_ROUTE);
  await page.locator("#sm-products-2-variableCost").fill("86.00");
  const mix = salesMixTable(page);
  await mix.waitFor();
  const notes = page.locator("p.sm-note");
  const loss = /卖得越多亏得越多|the more is sold the bigger the loss/u;
  const shown = async () => {
    await mustBeOnScreen(page, mix, `${tag} MA-22 mix table`);
    const text = await mix.innerText();
    must(MINUS("10.00").test(text), `${tag} MA-22 mix table does not show W -10.00: ${text}`);
    must(
      !/保本组合单位|保本销售额|目标组合单位|目标销售额|Break-even mix units|Break-even revenue|Target mix units|Target revenue/u.test(
        text,
      ),
      `${tag} MA-22 W <= 0 page still has break-even or target rows: ${text}`,
    );
    must(
      !/保本量|目标销售量|Break-even units|Target units/u.test(await salesMixProducts(page).innerText()),
      `${tag} MA-22 W <= 0 products table still has break-even or target units`,
    );
    must(
      MINUS("36.00").test(await salesMixProducts(page).innerText()),
      `${tag} MA-22 products table does not show cm -36.00`,
    );
    must(loss.test((await notes.allInnerTexts()).join("\n")), `${tag} MA-22 growing-loss note is missing`);
    await mustBeOnScreen(page, notes.filter({ hasText: loss }), `${tag} MA-22 growing-loss note`);
  };
  await revealTop(page, mix);
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainSalesMix[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  const quoted = async () => {
    await shown();
    await mustBeOnScreen(page, oldAnswer(page), `${tag} MA-22 answer`);
    const now = await answerText(page);
    must(
      MINUS("10.00").test(now) || /(?<![\d.,])[-\u2212]10(?![\d.,])/u.test(now),
      `${tag} MA-22 answer does not quote W -10.00: ${now}`,
    );
  };
  log.push({ step: `${tag} MA-22 not-positive answer`, answer: await answerText(page) });
  await revealTop(page, mix);
  await quoted();
  await shoot(page, combo, `72-ma22-not-positive-${tag}`, { keepScroll: true, check: quoted });
}

// Scene 79 (MA-23, FAMA-56): CAPM cost of equity 10.20 / WACC 7.92, DDM 11.00 / 8.40 (after-tax debt 4.50, weights 40.00 / 60.00, tax shield 0.60). 79b: growth g is changed to 3.00: DDM cost of equity 9.00 and WACC 7.20, with the stale hint.
export async function ma23CostOfCapital(args) {
  const results = cocTable(args.page);
  const summary = args.page.locator("dl.coc-summary");
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of ["10.20", "7.92", "11.00", "8.40"])
      must(text.includes(figure), `${args.tag} MA-23 table does not carry ${figure}: ${text}`);
    const facts = await summary.innerText();
    for (const figure of ["4.50", "40.00", "60.00", "0.60"])
      must(facts.includes(figure), `${args.tag} MA-23 summary does not carry ${figure}: ${facts}`);
  };
  await calculatorInterpret(args, {
    id: "MA-23",
    figure: /10\.20/u,
    explain: L65.explainCoc,
    name: "79-ma23-cost-of-capital",
    route: COC_ROUTE,
    answerFigure: [/(?<![\d.,])10\.20(?!\d)/u, /(?<![\d.,])11\.00(?!\d)/u],
    anchor: () => results,
    also: shown,
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-23",
    field: "#coc-growth",
    value: "3.00",
    part: results,
    region: cocResults(args.page),
    name: "79b-ma23-cost-of-capital-stale",
    after: ["9.00", "7.20"],
  });
}

// ---- v0.45.0 scenes 101-102 (D1237): MA-25 credit policy decision (FAMA-60) and MA-26 optimal cash balance (FAMA-61) ----
const CP_ROUTE = /^#\/management\/credit-policy(\?|$)/u;

const OCB_ROUTE = /^#\/management\/optimal-cash-balance(\?|$)/u;

const cocResults = (page) => page.locator(".coc-results-body");

const cpResults = (page) => page.locator(".cp-results-body");

const ocbResults = (page) => page.locator(".ocb-results-body");

const cpTable = (page) => page.locator("table.cp-table").first();

const ocbTable = (page) => page.locator("table.ocb-table").first();

// Scene 101 (MA-25): v 60.00, k 12.00; current 24,000,000.00 / 30 days, proposed 30,000,000.00 / 35 days. Pre-tax profit 8,776,000.00 against 10,440,000.00, difference 1,664,000.00. 101b: the proposed collection days become 40, so interest is 240,000.00 and the proposed profit 10,410,000.00, with the stale hint.
export async function ma25CreditPolicy(args) {
  const results = cpTable(args.page);
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of [
      "9,600,000.00",
      "12,000,000.00",
      "2,400,000.00",
      "300,000.00",
      "8,776,000.00",
      "10,440,000.00",
      "1,664,000.00",
    ])
      must(text.includes(figure), `${args.tag} MA-25 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "MA-25",
    figure: money("10,440,000.00"),
    explain: L70.explainCp,
    name: "101-ma25-credit-policy",
    route: CP_ROUTE,
    answerFigure: [plain("8776000.00"), plain("10440000.00"), plain("2400000.00"), plain("300000.00")],
    anchor: () => results,
    also: shown,
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-25",
    field: "#cp-proposed-collectionDays",
    value: "40",
    part: results,
    region: cpResults(args.page),
    name: "101b-ma25-credit-policy-stale",
    after: ["240,000.00", "10,410,000.00"],
  });
}

// Scene 102 (MA-26): T 360,000.00, F 300.00, K 6.00, C0 100,000.00. C* 60,000.00 costs 3,600.00 (1,800.00 + 1,800.00); the current 100,000.00 costs 4,080.00. 102b: C0 becomes 40,000.00, so the current total is 3,900.00, with the stale hint.
export async function ma26OptimalCash(args) {
  const results = ocbTable(args.page);
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of ["60,000.00", "1,800.00", "3,600.00", "100,000.00", "4,080.00"])
      must(text.includes(figure), `${args.tag} MA-26 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "MA-26",
    figure: money("3,600.00"),
    explain: L70.explainOcb,
    name: "102-ma26-optimal-cash-balance",
    route: OCB_ROUTE,
    answerFigure: [plain("60000.00"), plain("3600.00"), plain("100000.00"), plain("4080.00")],
    anchor: () => results,
    also: shown,
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-26",
    field: "#ocb-currentBalance",
    value: "40000.00",
    part: results,
    region: ocbResults(args.page),
    name: "102b-ma26-optimal-cash-balance-stale",
    after: ["3,900.00"],
  });
}

const flvResults = (page) => page.locator(".flv-results-body");

// Scene 106 (MA-27): EBIT 1,600,000.00, operating leverage 1.88; plan A (equity) EPS 0.8125, plan B (debt) EPS 0.8250; indifference EBIT 1,500,000.00 at EPS 0.7500. 106b: the tax rate becomes 40.00, so the EPS are 0.6375 and 0.6450, with the stale hint.
export async function ma27FinancialLeverage(args) {
  const results = flvResults(args.page).locator("table").nth(1);
  await calculatorInterpret(args, {
    id: "MA-27",
    figure: /0\.8125/u,
    explain: L71.explainFlv,
    name: "106-ma27-financial-leverage",
    route: FLV_ROUTE,
    answerFigure: [
      plain("1600000.00"),
      plain("1.88"),
      plain("0.8125"),
      plain("0.8250"),
      plain("1500000.00"),
      plain("0.7500"),
    ],
    anchor: () => results,
    also: resultFigures(flvResults, "MA-27 result", [
      "1,600,000.00",
      "1.88",
      "0.8125",
      "0.8250",
      "1,500,000.00",
      "0.7500",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-27",
    field: "#flv-taxRate",
    value: "40.00",
    part: results,
    region: flvResults(args.page),
    name: "106b-ma27-financial-leverage-stale",
    after: ["0.6375", "0.6450"],
  });
}

const DVP_ROUTE = /^#\/management\/dividend-policy(\?|$)/u;

const dvpResults = (page) => page.locator(".dvp-results-body");

// Scene 113 (MA-28): net income 2,000,000.00, capital needed 1,800,000.00, equity share 60.00%, payout 40.00%: residual dividend 920,000.00, fixed dividend 800,000.00, difference 120,000.00. 113b: the net income becomes 1,000,000.00, so no residual dividend is paid and 80,000.00 must be raised externally, with the stale hint.
export async function ma28DividendPolicy(args) {
  const results = dvpResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "MA-28",
    figure: money("920,000.00"),
    explain: L72.explainDvp,
    name: "113-ma28-dividend-policy",
    route: DVP_ROUTE,
    answerFigure: [plain("2000000.00"), plain("1800000.00"), plain("1080000.00"), plain("1200000.00")],
    anchor: () => results,
    also: resultFigures(dvpResults, "MA-28 result", ["920,000.00", "800,000.00", "120,000.00"]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-28",
    field: "#dvp-netIncome",
    value: "1000000.00",
    part: results,
    region: dvpResults(args.page),
    name: "113b-ma28-dividend-policy-stale",
    after: ["80,000.00"],
  });
}
