import {
  GENERIC_AMOUNT,
  MINUS,
  allOf,
  fitViewport,
  money,
  must,
  mustBeOnScreen,
  plain,
  regionFigures,
  revealTop,
  until,
} from "./checks.mjs";
import { calculatorInterpret, fa8Cell } from "./calculator-interpret.mjs";
import { L, L65 } from "./labels.mjs";
import { generate, openSample } from "./navigation.mjs";
import { answerText, oldAnswer, openPanel, sendInterpretation, shoot, waitAnswer } from "./shots.mjs";
import { WAIT_MS, base, log } from "./config.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";
import { resultCells } from "./first-calculators.mjs";

const GRANT_ROUTE = /^#\/government-grants(\?|$)/u;

// v0.44.0 scenes 76-89: routes, locators and labels (top level, before the scene loop runs). Labels and selectors come from packages/web/src/{investment-property,asset-group-impairment,cost-of-capital,cash-forecast,bank-statement}.
const IP_ROUTE = /^#\/investment-property(\?|$)/u;

const AGI_ROUTE = /^#\/asset-group-impairment(\?|$)/u;

const ipResults = (page) => page.locator(".ip-results-body");

const ipTable = (page) => page.locator('table[aria-labelledby="ip-schedule"]');

const agiTable = (page) => page.locator('table[aria-labelledby="agi-allocation"]');

// FA-20 (FAMA-38): depreciable amount 96,000.00; double declining 40,000.00 in year 1 and 8,800.00 in year 4, then straight line from year 4; the answer quotes 96000.00, 19200.00, 40000.00 and 32000.00.
export function fa20Depreciation(args) {
  const detail = async (page, _combo, tag) => {
    const rows = page.locator("section[aria-labelledby='depreciation-detail'] tbody tr");
    const first = await rows.nth(0).innerText();
    const fourth = await rows.nth(3).innerText();
    must(money("40,000.00").test(first), `${tag} FA-20 detail year 1 does not show 40,000.00: ${first}`);
    must(money("8,800.00").test(fourth), `${tag} FA-20 detail year 4 does not show 8,800.00: ${fourth}`);
  };
  return calculatorInterpret(args, {
    id: "FA-20",
    table: L.fa20Comparison,
    figure: GENERIC_AMOUNT,
    explain: L.explainFa20,
    name: "42-fa20-depreciation",
    answerFigure: [plain("96000.00"), plain("19200.00"), plain("40000.00"), plain("32000.00")],
    also: allOf(
      regionFigures(".depreciation-summary", "FA-20 summary", [money("96,000.00")]),
      detail,
      regionFigures("section[aria-labelledby='depreciation-entry']", "FA-20 first-year entry", [money("40,000.00")]),
    ),
  });
}

// Scene 50 (FA-20 units of production, FAMA-40): the sample asset (depreciable amount 96,000.00) on units of production with 100,000 / 20,000 / 10,000 units gives 9,600.00 for the period and the shown-only unit amount 0.9600. After interpreting, switching back to straight line must raise the "result changed" hint beside the unchanged answer (second shot, 50b).
export async function fa20UnitsOfProduction({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-20");
  await page.locator(".depreciation-summary").first().waitFor();
  await page.getByRole("radio", { name: L.methodUnits[combo.lang], exact: true }).check();
  for (const [field, value] of [
    ["totalUnits", "100000"],
    ["priorUnits", "20000"],
    ["periodUnits", "10000"],
  ])
    await page.locator(`#depreciation-${field}`).fill(value);
  const units = page.locator('section[aria-labelledby="depreciation-units"]');
  await units.waitFor();
  const shown = async () => {
    await revealTop(page, units);
    await mustBeOnScreen(page, units, `${tag} FA-20 units block`);
    const text = await units.innerText();
    must(
      money("9,600.00").test(text),
      `${tag} FA-20 units block does not show the period depreciation 9,600.00: ${text}`,
    );
    must(
      /(?<![\d.,])0\.9600(?!\d)/u.test(text),
      `${tag} FA-20 units block does not show the unit amount 0.9600: ${text}`,
    );
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainFa20[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    for (const pattern of [plain("9600.00"), /(?<![\d.,])0\.9600(?!\d)/u])
      must(pattern.test(now), `${tag} FA-20 units answer does not quote ${pattern}: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} FA-20 units answer`, answer: await answerText(page) });
  await shoot(page, combo, `50-fa20-units-of-production-${tag}`, { check: quoted });
  await page.getByRole("radio", { name: L.methodStraight[combo.lang], exact: true }).check();
  const head = page.locator(".depreciation-head");
  const hint = head.getByText(L.resultChanged[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, head);
    await mustBeOnScreen(page, hint, `${tag} FA-20 result-changed hint`);
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${tag} FA-20 old answer`,
    );
    const now = await answerText(page);
    must(plain("9600.00").test(now), `${tag} FA-20 the old units answer is gone after switching back: ${now}`);
  };
  await stale();
  await shoot(page, combo, `50b-fa20-units-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 51 (FA-21 revenue recognition, FAMA-41): price 100,000 over three obligations (SSP 80,000 / 10,000 / 30,000) allocates 66,666.67 / 8,333.33 / 25,000.00; 90,000.00 received less 77,083.34 recognised leaves 12,916.66 (a contract liability). The answer quotes the four unformatted.
export function fa21RevenueRecognition(args) {
  const figures = async (page, combo, tag) => {
    const allocated = page.locator("table.revenue-table tbody td:nth-child(4)");
    const text = (await allocated.allInnerTexts()).join(" ");
    for (const figure of ["66,666.67", "8,333.33", "25,000.00"])
      must(money(figure).test(text), `${tag} FA-21 allocation column does not carry ${figure}: ${text}`);
    await mustBeOnScreen(page, page.locator('section[aria-labelledby="revenue-gap"]'), `${tag} FA-21 gap section`);
    await regionFigures('section[aria-labelledby="revenue-gap"]', "FA-21 gap", [money("12,916.66")])(page, combo, tag);
  };
  return calculatorInterpret(args, {
    id: "FA-21",
    figure: money("66,666.67"),
    explain: L.explainFa21,
    name: "51-fa21-revenue-recognition",
    answerFigure: [plain("66666.67"), plain("8333.33"), plain("25000.00"), plain("12916.66")],
    anchor: (page) => page.locator("table.revenue-table").first(),
    also: figures,
  });
}

// Scene 57 (FA-22, FAMA-43): the sample's year-1 expense 590,000.00, impairment 70,000.00 in year 3 and re-amortisation 110,344.83 in year 4. Then the capitalised spending is emptied and the impairment test ticked: the page says nothing is capitalised (second shot, 57b).
export async function fa22IntangibleAssets(args) {
  const { page, combo, tag } = args;
  const body = page.locator(".intangible-results-body");
  // The whole results body is 992 px tall (real Chrome), more than the viewport: the shot anchors on the schedule table (year 4 and the impairment); 590,000.00 is asserted in the body text.
  const schedule = page.locator('table[aria-labelledby="intangible-schedule"]');
  const figures = async () => {
    const text = await body.innerText();
    for (const figure of ["590,000.00", "70,000.00", "110,344.83"])
      must(money(figure).test(text), `${tag} FA-22 results do not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "FA-22",
    figure: money("110,344.83"),
    explain: L.explainFa22,
    name: "57-fa22-intangible-assets",
    answerFigure: [plain("590000.00"), plain("70000.00"), plain("110344.83")],
    anchor: () => schedule,
    also: async () => figures(),
  });
  await page.getByLabel(L.capitalisedField[combo.lang], { exact: true }).fill("0.00");
  const tick = page.getByRole("checkbox", { name: L.testedTick[combo.lang] });
  if (!(await tick.isChecked())) await tick.check();
  const issue = page.getByRole("alert").filter({ hasText: L.impairmentWithoutAsset[combo.lang] }).first();
  await issue.waitFor();
  const shown = async () => {
    await revealTop(page, issue);
    await mustBeOnScreen(page, issue, `${tag} FA-22 "nothing capitalised" prompt`);
  };
  await shown();
  await shoot(page, combo, `57b-fa22-no-asset-impairment-${tag}`, { keepScroll: true, noBadge: "D1273 ②: nothing capitalised leaves no result, so ✦ is disabled and the panel closes (v0.47.0 still showed the open panel)", check: shown });
}

// ---- v0.40.0 scenes 59-65: selectors, labels and figures from packages/web/src, the web tests and the core textbook samples; proven only by the gate-2 real-browser rehearsal ----

// Scene 59 (FA-23, FAMA-48): weighted average shares 11,500,000.00, basic EPS 1.00, diluted EPS 0.88; then the profit is changed and the page shows the stale hint (59b) beside the old answer.
export async function fa23EarningsPerShare(args) {
  const { page, combo, tag } = args;
  const tables = page.locator(".eps-table");
  const figures = regionFigures(
    ".eps-table",
    "FA-23 result tables",
    [money("11,500,000.00"), money("1.00"), money("0.88")],
    { every: true },
  );
  await calculatorInterpret(args, {
    id: "FA-23",
    figure: money("11,500,000.00"),
    explain: L.explainFa23,
    name: "59-fa23-earnings-per-share",
    route: /^#\/earnings-per-share(\?|$)/u,
    answerFigure: [plain("11500000.00"), /(?<![\d.,])1\.00(?!\d|[.,]\d)/u, plain("0.88")],
    anchor: () => tables.first(),
    also: figures,
  });
  await page.locator("#eps-profit").fill("12200000.00");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, tables.first());
    await mustBeOnScreen(page, hint, `${tag} FA-23 stale hint`);
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${tag} FA-23 old answer`,
    );
  };
  await stale();
  await shoot(page, combo, `59b-fa23-eps-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 61 (FA-24, FAMA-51): best estimate 105,000.00, carrying amount 100,000.00, first year's interest 5,000.00 and reimbursement asset 30,000.00. The results body is taller than the viewport: the shot anchors on the first table and the other figures are asserted in the body text.
export function fa24Provisions(args) {
  const figures = regionFigures(
    ".prov-results-body",
    "FA-24 results",
    ["105,000.00", "100,000.00", "5,000.00", "30,000.00"].map(money),
  );
  return calculatorInterpret(args, {
    id: "FA-24",
    figure: money("105,000.00"),
    explain: L.explainFa24,
    name: "61-fa24-provisions",
    route: /^#\/provisions(\?|$)/u,
    answerFigure: ["105000.00", "100000.00", "5000.00", "30000.00"].map(plain),
    anchor: (page) => page.locator(".prov-table").first(),
    also: figures,
  });
}

// Scene 63 (FA-25, FAMA-50): 8 capitalised months, specific 76,250.00, general 48,166.67, total capitalised 124,416.67 and expensed 331,833.33. The shot anchors on the totals table; the rest is asserted in the results body.
export function fa25BorrowingCosts(args) {
  const figures = regionFigures(".bc-results-body", "FA-25 results", [
    ...["76,250.00", "48,166.67", "124,416.67", "331,833.33"].map(money),
    /(?<![\d.,])8 (?:个月|months)/u,
  ]);
  return calculatorInterpret(args, {
    id: "FA-25",
    figure: money("124,416.67"),
    explain: L.explainFa25,
    name: "63-fa25-borrowing-costs",
    route: /^#\/borrowing-costs(\?|$)/u,
    answerFigure: ["76250.00", "48166.67", "124416.67", "331833.33"].map(plain),
    anchor: (page) => page.locator('table[aria-labelledby="bc-totals-table"]'),
    also: figures,
  });
}

// Scene 64 (AUDIT-03 spot check 1, FA-9 netOffset): item 甲 (cost 100,000.00, selling price 90,000.00, no allowance) provides 10,000.00 and item 乙 (cost and price 100,000.00, allowance 10,000.00) reverses 10,000.00, so the totals need no adjustment while each item has an entry. The page must not say "no entry" and the answer must give the offset sentence, not "nothing is adjusted".
export async function fa9NetOffset({ page, combo, tag }) {
  await page.goto(`${base}/#/inventory-write-down?company=DEFAULT`);
  // Deep link: this scene does not prove the user's navigation path to the page, only the page and answer once there.
  await recordArrival(
    page,
    tag,
    "FA-9",
    "deep link (page.goto of the target URL; not a navigation-path evidence)",
    /^#\/inventory-write-down(\?|$)/u,
  );
  const rows = [
    {
      label: "甲",
      cost: "100000.00",
      sellingPrice: "90000.00",
      costToComplete: "0.00",
      sellingCosts: "0.00",
      existingAllowance: "0.00",
    },
    {
      label: "乙",
      cost: "100000.00",
      sellingPrice: "100000.00",
      costToComplete: "0.00",
      sellingCosts: "0.00",
      existingAllowance: "10000.00",
    },
  ];
  await page.locator("table.write-down-inputs-table").waitFor();
  for (const [index, row] of rows.entries()) {
    if (index > 0) await page.getByRole("button", { name: L.addItemRow[combo.lang], exact: true }).click();
    for (const [field, value] of Object.entries(row))
      await page.locator(`#write-down-${index + 1}-${field}`).fill(value);
  }
  const items = page.locator(".inventory-write-down-items");
  await items.waitFor();
  const none = L.noAdjustment[combo.lang];
  const shown = async () => {
    await revealTop(page, items);
    await mustBeOnScreen(page, items, `${tag} FA-9 item table`);
    const text = await page.locator("main").innerText();
    must(
      text.includes(`${L.provisionWord[combo.lang]} 10,000.00`),
      `${tag} FA-9 item 甲 does not show its provision 10,000.00`,
    );
    must(
      text.includes(`${L.reversalWord[combo.lang]} 10,000.00`),
      `${tag} FA-9 item 乙 does not show its reversal 10,000.00`,
    );
    must(
      (await page.locator(".write-down-totals").innerText()).includes(none),
      `${tag} FA-9 totals do not say that no adjustment is needed`,
    );
    must(
      !text.includes(L.journalNone[combo.lang]),
      `${tag} FA-9 page says there is no entry although each item has one`,
    );
  };
  await shown();
  await page.getByRole("button", { name: L.explain9Wd[combo.lang] }).click();
  await sendInterpretation(page, combo);
  const offset =
    combo.lang === "zh"
      ? "各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。"
      : "Item provisions and reversals offset, so the net total is 0, but each item still needs its entry.";
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(now.includes(offset), `${tag} FA-9 answer does not say the provisions and reversals offset: ${now}`);
    must(!/本期无需调整|nothing is adjusted/iu.test(now), `${tag} FA-9 answer still says nothing is adjusted: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} FA-9 net offset answer`, answer: await answerText(page) });
  await shoot(page, combo, `64-fa9-net-offset-${tag}`, { check: quoted });
}

// Scene 73 (FA-26, FAMA-52): the sample (C 1,200,000.00, R 0, n 10, G 600,000.00): year 1 gross depreciation 120,000.00, release 60,000.00, net effect 60,000.00, net-method depreciation 60,000.00; the totals row 1,200,000.00 / 600,000.00. The answer quotes year 1 unformatted.
export function fa26Grant(args) {
  const schedule = (page) => page.locator('table[aria-labelledby="gg-schedule"]');
  const rows = async (page, _combo, tag) => {
    must((await schedule(page).locator("tbody tr").count()) === 10, `${tag} FA-26 sample schedule is not 10 rows`);
    const foot = await schedule(page).locator("tfoot").innerText();
    for (const figure of ["1,200,000.00", "600,000.00"])
      must(foot.includes(figure), `${tag} FA-26 totals row does not carry ${figure}: ${foot}`);
  };
  return calculatorInterpret(args, {
    id: "FA-26",
    figure: money("120,000.00"),
    explain: L.explainGrant,
    name: "73-fa26-grant",
    route: GRANT_ROUTE,
    answerFigure: [plain("120000.00"), plain("60000.00")],
    anchor: (page) => schedule(page),
    also: rows,
    still: true,
  });
}

/** FA-26 widest case: the schedule table, its year-26 row and the notes under it, as locators of one page. */
const widestCase = (page) => {
  const schedule = page.locator('table[aria-labelledby="gg-schedule"]');
  const year26 = schedule.locator("tbody tr").nth(25);
  return {
    schedule,
    rows: schedule.locator("tbody tr"),
    year26,
    notes: page.locator(".gg-results-body p.gg-note"),
    wrap: page.locator(".gg-results-body .grid-wrap"),
    headers: schedule.locator("thead th"),
    cell: (at) => year26.locator("th,td").nth(at),
  };
};

// Year-26 amounts of the widest case: [column index, header, value, name].
const WIDEST_COLUMNS = [
  [1, /^(?:总额法折旧|Gross-method depreciation)$/u, /^19,999,999\.99$/u, "gross depreciation"],
  [2, /^(?:递延收益摊销|Deferred income released)$/u, /^20,000,000\.00$/u, "release"],
  [3, /^(?:总额法净影响|Gross-method net effect)$/u, /^[-\u2212]0\.01$/u, "gross-method net effect"],
  [4, /^(?:净额法折旧|Net-method depreciation)$/u, /^0\.00$/u, "net-method depreciation"],
];

const fillWidestInputs = async (page, tag) => {
  await page.locator("#gg-cost").fill("999999999.99");
  await page.locator("#gg-grant").fill("999999999.98");
  await page.locator("#gg-life").fill("50");
  const { rows } = widestCase(page);
  const deadline = Date.now() + WAIT_MS;
  while ((await rows.count()) !== 50 && Date.now() < deadline) await page.waitForTimeout(100);
  must((await rows.count()) === 50, `${tag} FA-26 widest case renders ${await rows.count()} rows, expected 50`);
};

const widestRendered = async ({ rows }, tag) => {
  must((await rows.count()) === 50, `${tag} FA-26 widest case does not render 50 rows`);
};

// Only the row label must be on screen here; a clipped amount cell is evidenced by the scrolled shot (74c, TEMPLATE 28).
const widestRowShown = async ({ page, tag }, widest) => {
  const { headers, cell, wrap } = widest;
  await widestRendered(widest, tag);
  await mustBeOnScreen(page, cell(0), `${tag} FA-26 year-26 label`, wrap);
  must(/^(?:第 26 年|Year 26)$/u.test((await cell(0).innerText()).trim()), `${tag} FA-26 row 26 is not year 26`);
  for (const [at, label, value, what] of WIDEST_COLUMNS) {
    const header = (await headers.nth(at).innerText()).trim();
    must(label.test(header), `${tag} FA-26 column ${at} is "${header}", expected the ${what} column`);
    const text = (await cell(at).innerText()).trim();
    must(value.test(text), `${tag} FA-26 year-26 ${what} is "${text}"`);
  }
};

// The effect and the gross-negative note are the two rounding notes; the coverage note says nothing of rounding.
const widestNotesText = async ({ combo, tag }, { notes }) => {
  const [effect, negative, coverage] = await notes.allInnerTexts();
  const zh = combo.lang === "zh";
  must(
    zh ? /第 13 年起有 4 年相差/u.test(effect) : /in 4 years from year 13/u.test(effect),
    `${tag} FA-26 effect note is not the rounding note (year 13, 4 years): ${effect}`,
  );
  must(
    zh ? /总额法第 26 年起有 1 年摊销比折旧多 0\.01 元/u.test(negative) : /in 1 year from year 26/u.test(negative),
    `${tag} FA-26 gross-negative note is not the year-26 rounding note: ${negative}`,
  );
  must(
    zh
      ? /净额法按扣除补助后的 [\d,.]+ 计提折旧/u.test(coverage)
      : /The net method depreciates the [\d,.]+ left after deducting the grant/u.test(coverage),
    `${tag} FA-26 coverage note is not the partial-coverage note: ${coverage}`,
  );
  must(!/舍入|rounded|rounding/u.test(coverage), `${tag} FA-26 coverage note talks of rounding: ${coverage}`);
};

const widestNotesShown = async (args, widest) => {
  const { page, tag } = args;
  await widestRendered(widest, tag);
  must(
    (await widest.notes.count()) === 3,
    `${tag} FA-26 widest case shows ${await widest.notes.count()} notes, expected 3`,
  );
  for (const at of [0, 1, 2]) await mustBeOnScreen(page, widest.notes.nth(at), `${tag} FA-26 note ${at + 1}`);
  await widestNotesText(args, widest);
};

// The answer renders below the 50-row table, so it cannot share a frame with year 26: 74a asserts the answer, then 74 brings the year-26 row back.
const widestAnswerShown = async ({ page, tag }, widest) => {
  await widestRendered(widest, tag);
  const now = await answerText(page);
  must(
    plain("20000000.00").test(now) || plain("19999999.99").test(now),
    `${tag} FA-26 answer does not quote the widest-case figures: ${now}`,
  );
  await mustBeOnScreen(page, oldAnswer(page), `${tag} FA-26 answer`);
};

// Amount cells clipped by the wrap are evidenced in 74c; every other one is asserted inside the viewport for the 74 shot itself.
const widestClippedColumns = async ({ page, tag }, { cell, wrap }) => {
  const clipped = [];
  for (const [at] of WIDEST_COLUMNS) {
    try {
      await mustBeOnScreen(page, cell(at), `${tag} FA-26 year-26 cell ${at}`, wrap);
    } catch {
      clipped.push(at);
    }
  }
  return clipped;
};

const scrollWrapToEnd = async (page, wrap) => {
  await wrap.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await page.waitForTimeout(200);
};

// TEMPLATE 28: a scrolled supplement with the final header inside the wrap (74c).
const shootWidestHeaderScrolled = async ({ page, combo, tag }, { schedule, headers, wrap }) => {
  await revealTop(page, schedule.locator("thead"));
  await scrollWrapToEnd(page, wrap);
  const headerAtEnd = async () => {
    await mustBeOnScreen(page, headers.last(), `${tag} FA-26 last column header (scrolled)`, wrap);
  };
  await headerAtEnd();
  await shoot(page, combo, `74c-fa26-widest-${tag}-scrolled`, { keepScroll: true, check: headerAtEnd });
};

// The 25 rows above year 26 are taller than the viewport, so the amounts need a frame of their own (74d).
const shootWidestAmountsScrolled = async ({ page, combo, tag }, { year26, cell, wrap }, clipped) => {
  await revealTop(page, year26);
  await scrollWrapToEnd(page, wrap);
  const targets = clipped.length > 0 ? clipped : [WIDEST_COLUMNS.at(-1)[0]];
  const amountsAtEnd = async () => {
    for (const at of targets) {
      await mustBeOnScreen(page, cell(at), `${tag} FA-26 year-26 cell ${at} (scrolled)`, wrap);
      const [, , value, what] = WIDEST_COLUMNS.find(([column]) => column === at);
      const text = (await cell(at).innerText()).trim();
      must(value.test(text), `${tag} FA-26 scrolled year-26 ${what} is "${text}"`);
    }
  };
  await amountsAtEnd();
  await shoot(page, combo, `74d-fa26-widest-amounts-${tag}-scrolled`, { keepScroll: true, check: amountsAtEnd });
};

// Scene 74 (FA-26, task book case 10, the widest input): C 999,999,999.99, G 999,999,999.98, n 50. Three separate checks: 50 rendered rows (a count, not on one screen), the year-26 row label on screen and its amounts bound to their column headers (gross depreciation 19,999,999.99, release 20,000,000.00, net effect -0.01, net-method depreciation 0.00), and the three notes. 74a shoots the answer alone, 74 the year-26 row and amounts, 74b the notes with the answer, 74c (only when the table overflows its wrap) the header row scrolled to the last column, 74d (with every 74c) the year-26 row scrolled to the last column, both named ...-${tag}-scrolled (TEMPLATE 28).
export async function fa26Widest(args) {
  const { page, combo, tag } = args;
  await generate(page, combo);
  await openSample(page, combo, "FA-26");
  await recordArrival(page, tag, "FA-26", `catalogue link "${L.open[combo.lang]} FA-26" clicked`, GRANT_ROUTE);
  await fillWidestInputs(page, tag);
  const widest = widestCase(page);
  const { rows, year26, notes, wrap } = widest;
  const rowShown = () => widestRowShown(args, widest);
  const notesShown = () => widestNotesShown(args, widest);
  const answerShown = () => widestAnswerShown(args, widest);
  await revealTop(page, year26);
  await rowShown();
  await page.getByRole("button", { name: new RegExp(L.explainGrant[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  await revealTop(page, oldAnswer(page));
  await answerShown();
  log.push({
    step: `${tag} FA-26 widest answer`,
    answer: await answerText(page),
    rows: await rows.count(),
    year26: await year26.innerText(),
    notes: await notes.allInnerTexts(),
  });
  await shoot(page, combo, `74a-fa26-widest-answer-${tag}`, { keepScroll: true, check: answerShown });
  await revealTop(page, year26);
  await rowShown();
  const clipped = await widestClippedColumns(args, widest);
  const amountsShown = async () => {
    await rowShown();
    for (const [at] of WIDEST_COLUMNS)
      if (!clipped.includes(at)) await mustBeOnScreen(page, widest.cell(at), `${tag} FA-26 year-26 cell ${at}`, wrap);
  };
  await shoot(page, combo, `74-fa26-widest-${tag}`, { keepScroll: true, check: amountsShown });
  const notesQuoted = async () => {
    await notesShown();
    await answerShown();
  };
  await revealTop(page, notes.first());
  await notesQuoted();
  await shoot(page, combo, `74b-fa26-widest-notes-${tag}`, { keepScroll: true, check: notesQuoted });
  const overflows = await wrap.evaluate((element) => element.scrollWidth > element.clientWidth);
  must(
    overflows || clipped.length === 0,
    `${tag} FA-26 year-26 cells ${clipped} are clipped but the wrap does not overflow`,
  );
  if (!overflows) return;
  await shootWidestHeaderScrolled(args, widest);
  await shootWidestAmountsScrolled(args, widest, clipped);
}
// Scene 76 (FA-27, FAMA-54): the sample's cost 8,500,000.00 ... cumulative difference 2,700,000.00 (investment-property fixtures). 76b: the first year's fair value is changed to 10500000.00; the page shows the stale hint and keeps the old answer.
export async function fa27InvestmentProperty(args) {
  const schedule = ipTable(args.page);
  const rows = async () => {
    const text = await schedule.innerText();
    for (const figure of [
      "500,000.00",
      "8,500,000.00",
      "600,000.00",
      "900,000.00",
      "1,500,000.00",
      "1,200,000.00",
      "2,700,000.00",
    ])
      must(text.includes(figure), `${args.tag} FA-27 schedule does not carry ${figure}: ${text}`);
    must(MINUS("300,000.00").test(text), `${args.tag} FA-27 schedule does not show -300,000.00: ${text}`);
  };
  await calculatorInterpret(args, {
    id: "FA-27",
    figure: money("8,500,000.00"),
    explain: L65.explainIp,
    name: "76-fa27-investment-property",
    route: IP_ROUTE,
    answerFigure: [plain("8500000.00"), plain("11200000.00"), plain("2700000.00")],
    anchor: () => schedule,
    also: rows,
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-27",
    field: "#ip-fairValues-0",
    value: "10500000.00",
    part: schedule,
    region: ipResults(args.page),
    name: "76b-fa27-investment-property-stale",
  });
}

// Scene 77 (FA-27, years beyond the useful life): the ✦ panel is opened first, then the life is set below the years. The page shows the field error, no results, and the ✦ opener blocked with its title (the blocked page closes the panel itself, D1273 ②).
export async function fa27YearsExceed({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-27");
  await recordArrival(page, tag, "FA-27", `catalogue link "${L.open[combo.lang]} FA-27" clicked`, IP_ROUTE);
  await ipTable(page).waitFor();
  const opener = page.getByRole("button", { name: new RegExp(L65.explainIp[combo.lang], "u") });
  await openPanel(page, combo, L65.explainIp);
  await page.locator("#ip-years").fill("3");
  await page.locator("#ip-life").fill("2");
  const issue = page.locator('span[role="alert"]').filter({ hasText: L65.yearsExceed[combo.lang] });
  await issue.first().waitFor();
  await until(
    page,
    async () => (await ipResults(page).count()) === 0 && (await ipTable(page).count()) === 0,
    `${tag} FA-27 results are hidden`,
  );
  // D1273 ②: the blocked page closes the open panel itself, so ✦ is blocked and shows its title without a collapse click.
  await until(
    page,
    async () => (await page.locator("aside.ai-interpret").count()) === 0 && (await opener.getAttribute("aria-disabled")) === "true",
    `${tag} FA-27 panel closed and ✦ blocked`,
  );
  const shown = async () => {
    await mustBeOnScreen(page, issue, `${tag} FA-27 years error`);
    must(
      (await ipResults(page).count()) === 0 && (await ipTable(page).count()) === 0,
      `${tag} FA-27 still shows results`,
    );
    must((await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-27 ✦ is not blocked`);
    must(
      (await opener.getAttribute("title")) === L65.fixInputs[combo.lang],
      `${tag} FA-27 ✦ blocked title is not "${L65.fixInputs[combo.lang]}"`,
    );
  };
  await fitViewport(page, [issue.first(), opener], `${tag} FA-27 years`);
  await shown();
  log.push({ step: `${tag} FA-27 years error`, error: await issue.first().innerText() });
  await shoot(page, combo, `77-fa27-years-exceed-${tag}`, {
    noBadge: "the collapsed ✦ is blocked, its panel and badge are closed",
    keepScroll: true,
    check: shown,
  });
}

// Scene 78 (FA-28, FAMA-55): recoverable 4,000,000.00 against the group's 5,600,000.00; shortfall 1,600,000.00 = goodwill 600,000.00 + assets 1,000,000.00 (A 257,142.86, B 100,000.00, C 642,857.14). The README's "post-impairment total" is not a figure on the page.
export function fa28AssetGroupImpairment(args) {
  const allocation = agiTable(args.page);
  const summary = args.page.locator("dl.agi-summary");
  const shown = async () => {
    const text = await allocation.innerText();
    for (const figure of ["257,142.86", "100,000.00", "642,857.14"])
      must(text.includes(figure), `${args.tag} FA-28 allocation does not carry ${figure}: ${text}`);
    const facts = await summary.innerText();
    for (const figure of ["4,000,000.00", "5,600,000.00", "1,600,000.00", "600,000.00", "1,000,000.00"])
      must(facts.includes(figure), `${args.tag} FA-28 summary does not carry ${figure}: ${facts}`);
  };
  return calculatorInterpret(args, {
    id: "FA-28",
    figure: money("257,142.86"),
    explain: L65.explainAgi,
    name: "78-fa28-asset-group-impairment",
    route: AGI_ROUTE,
    answerFigure: [plain("4000000.00"), plain("5600000.00"), plain("1600000.00")],
    anchor: () => allocation,
    also: shown,
    still: true,
  });
}

// Scene 70 (AUDIT-13 / D990): FA-8's ✦ answer shown on the page, in both languages, stays within 1200 characters and keeps its figures (the three costs of goods sold). The limit and the figures are asserted before and after the shot, and the shot is bound to the FA-8 result cells (the interpreted object) being fully in the viewport and unobstructed (TEMPLATE 27c), as in scene 14.
export async function fa8AnswerLength({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-8");
  await page.getByRole("heading", { name: L.fa8Results[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain8Inv[combo.lang] }).click();
  await sendInterpretation(page, combo);
  const check = async () => {
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${tag} FA-8 answer`,
    );
    const answer = await answerText(page);
    must(answer.length <= 1200, `${tag} FA-8 answer is ${answer.length} characters, over the 1200 limit`);
    for (const figure of ["39350.00", "39795.92", "39500.69"])
      must(plain(figure).test(answer), `${tag} FA-8 answer does not quote ${figure}: ${answer}`);
  };
  await check();
  log.push({ step: `${tag} FA-8 answer length`, length: (await answerText(page)).length });
  const cells = resultCells(page, `${tag} FA-8`, {
    cells: [
      { selector: fa8Cell(1, 4), expected: "12,650.00" },
      { selector: fa8Cell(2, 4), expected: "12,204.08" },
      { selector: fa8Cell(3, 4), expected: "12,499.31" },
    ],
  });
  await shoot(page, combo, `70-fa8-answer-length-${tag}`, {
    ...cells,
    check: async () => {
      await cells.check();
      await check();
    },
  });
}
