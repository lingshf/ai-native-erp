import { generate, openSample } from "./navigation.mjs";
import { CATALOGUE_ROWS, MONTH, SAMPLE_ROWS, WAIT_MS, WIDTH, base, log } from "./config.mjs";
import { must, revealTop } from "./checks.mjs";
import { L, PAYMENT_PROMPT, RATIO_LOADING } from "./labels.mjs";
import { openInterpret, shoot, waitAnswer } from "./shots.mjs";
import { fa8Cell } from "./calculator-interpret.mjs";

// Result cells bound by side (book / bank) and by row x column, never pooled: the adjusted-balance cell of each statement side.
const BOOK_ADJUSTED = ".bank-reconciliation-book tr.bank-reconciliation-adjusted td.num";

const BANK_ADJUSTED = ".bank-reconciliation-bank tr.bank-reconciliation-adjusted td.num";

// MA-8 table rows: 3 = cost of units completed, 5 = ending work in process; columns: 2 = weighted average, 3 = FIFO (completed cost is its details summary).
const MA8 = "table.process-costing-table tbody";

const MA8_WA_COMPLETED = `${MA8} tr:nth-child(3) td:nth-child(2)`;

const MA8_FIFO_COMPLETED = `${MA8} tr:nth-child(3) td:nth-child(3) summary`;

const MA8_WA_ENDING = `${MA8} tr:nth-child(5) td:nth-child(2)`;

const MA8_FIFO_ENDING = `${MA8} tr:nth-child(5) td:nth-child(3)`;

// FA-7: the required allowance (total row, 4th cell after the row header) and the adjustment figure (direction word + amount; the amount ends the text).
const FA7_REQUIRED = "table.bad-debt-losses tfoot tr.bad-debt-total td:nth-child(4)";

const FA7_ADJUSTMENT = ".bad-debt-adjustment .bad-debt-figure";

// MA-9: incremental profit (the only td.num of the total row), and the profit table's total row: cell 2 = reject, cell 3 = accept (cell 1 is the row header).
const MA9_INCREMENTAL_PROFIT = "table.special-order-incremental tr.special-order-total td.num";

const MA9_PROFIT_REJECT = "table.special-order-profit tr.special-order-total td:nth-child(2)";

const MA9_PROFIT_ACCEPT = "table.special-order-profit tr.special-order-total td:nth-child(3)";

// MA-10: the relevant-cost total row, cell 2 = make, cell 3 = buy.
const MA10_MAKE = "table.make-or-buy-relevant tr.make-or-buy-total td:nth-child(2)";

const MA10_BUY = "table.make-or-buy-relevant tr.make-or-buy-total td:nth-child(3)";

// MA-11: the segment-margin row of the product table (the only keep-or-drop-total row), amount cell.
const MA11_SEGMENT = "table.keep-or-drop-product tr.keep-or-drop-total td.num";

// MA-12: the profit figure (the only div marked product-mix-total in the profit section).
const MA12_PROFIT = "section.product-mix-profit .product-mix-total dd.num";

// FA-10: the last row of the step table is the closing undistributed profit; its amount cell is the last td.num.
const FA10_ENDING = ".appropriation-steps tbody tr:last-child td.num:last-of-type";

export async function catalogue({ page, combo, tag }) {
  const table = await generate(page, combo);
  const rows = await table.locator(SAMPLE_ROWS).count();
  log.push({ step: `${tag} catalogue rows`, rows });
  must(rows === CATALOGUE_ROWS, `${tag} catalogue rows ${rows}, expected ${CATALOGUE_ROWS}`);
  await page
    .getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") })
    .first()
    .click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  // The catalogue is taller than the default viewport: this scene alone uses a taller viewport, sized to the measured table below.
  await page.setViewportSize({ width: WIDTH, height: 1500 });
  await table.scrollIntoViewIfNeeded();
  let box = await table.boundingBox();
  // If the table is still taller than 1,500 px, size the viewport to the measured height (zh keeps 1,500 when it fits), then assert in full.
  if (box && box.y + box.height > page.viewportSize().height) {
    // box.y is measured after a scroll and may be negative, so size from the height plus the page chrome above the table.
    await page.setViewportSize({ width: WIDTH, height: Math.ceil(box.height) + 400 });
    await revealTop(page, table);
    box = await table.boundingBox();
  }
  // D941a: the full-catalogue check runs inside the shoot hooks (after settling, before and after the capture), not only here.
  const complete = async () => {
    const now = await table.boundingBox();
    must(
      now && now.y >= 0 && now.y + now.height <= page.viewportSize().height,
      `${tag} catalogue outside the viewport: ${JSON.stringify(now)}`,
    );
    must(
      (await table.locator(SAMPLE_ROWS).count()) === CATALOGUE_ROWS,
      `${tag} catalogue is not ${CATALOGUE_ROWS} rows at the shot`,
    );
  };
  await complete();
  await shoot(page, combo, `01-catalogue-${CATALOGUE_ROWS}-${tag}`, { keepScroll: true, check: complete });
}

export async function flexibleBudget({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const sample = page.getByRole("button", { name: L.sample5[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.budgetTable[combo.lang] }).waitFor();
  await page.getByRole("table", { name: L.overheadTable[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `02-flexible-budget-${tag}`);
}

export async function capitalBudgeting({ page, combo, tag }) {
  await page.goto(`${base}/#/management/capital-budgeting`);
  const sample = page.getByRole("button", { name: L.sample6[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByText(L.npv[combo.lang]).first().waitFor();
  await page.getByRole("button", { name: L.explain6[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `03-capital-budgeting-${tag}`);
}

export async function fa4Indirect({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-4");
  await page.getByRole("link", { name: L.ledgerNav[combo.lang], exact: true }).first().click();
  for (const [label, value] of [
    [L.period[combo.lang], MONTH],
    [L.view[combo.lang], "cash-flow"],
    [L.stage[combo.lang], "adjusted"],
  ])
    await page.getByLabel(label, { exact: true }).selectOption(value);
  // The supplementary note is the last table on the cash flow view; FA-4's operating cash flow is -500.00.
  const note = page
    .locator("table")
    .filter({ hasText: /-500\.00|−500\.00/u })
    .last();
  await note.waitFor();
  await openInterpret(page, combo);
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await page
    .getByText(L.supplement[combo.lang])
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await shoot(page, combo, `04-fa4-indirect-${tag}`, { keepScroll: true });
}

export async function paymentCandidate({ page, combo, tag }) {
  await page.goto(`${base}/#/`);
  await page.locator("header, main").first().waitFor();
  await page.keyboard.press("Control+k");
  await page.locator("dialog.ai-command").waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator("dialog.ai-command label.ai-command-prompt input").fill(PAYMENT_PROMPT[combo.lang]);
  await page.getByRole("button", { name: L.send[combo.lang] }).click();
  await page.getByText(L.candidate[combo.lang]).first().waitFor();
  await shoot(page, combo, `05-payment-candidate-${tag}`);
  await page.getByRole("button", { name: L.fill[combo.lang] }).click();
  await page.waitForURL((url) => url.hash.includes("settlement"));
  log.push({ step: `${tag} fill`, hash: await page.evaluate(() => location.hash) });
}

export async function teachingOff({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const tips = page.locator("aside.teaching-tip");
  await tips.first().waitFor();
  const before = await tips.count();
  await page.getByRole("checkbox", { name: L.teachingSwitch[combo.lang] }).uncheck();
  await tips.first().waitFor({ state: "detached" });
  const after = await tips.count();
  log.push({ step: `${tag} teaching tips`, before, after });
  must(before > 0 && after === 0, `${tag} teaching tips before ${before} after ${after}`);
  await page.getByRole("button", { name: L.sample5[combo.lang] }).click();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `06-teaching-off-${tag}`, { teaching: false });
}

// FOCUS-03 (#656): sending by keyboard ends with focus on the answer (the transient "Cancel" stop is
// too short to assert against the demo AI); the shot shows the focused answer and the demo-AI badge.
export async function focusAnswer({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const sample = page.getByRole("button", { name: L.sample5[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.budgetTable[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  const send = page.getByRole("button", { name: L.interpretSend[combo.lang] });
  await send.waitFor();
  await send.focus();
  await page.keyboard.press("Enter");
  await waitAnswer(page, combo);
  const answer = page.locator(".ai-interpret article.ai-result");
  await answer.waitFor();
  const focused = await answer.evaluate((el) => el === document.activeElement);
  log.push({ step: `${tag} focus on answer`, focused });
  must(focused, `${tag} focus is not on the answer after a keyboard send`);
  await shoot(page, combo, `07-focus-answer-${tag}`);
}

// FA-5 (#664): the company page link opens the ratio view on the latest month; FA-2 has a February,
// so the period is set to 2026-01. FA-5 numbers: current ratio 34.94, debt ratio 2.86%, ROE 20.14%.
export async function fa5Ratios({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-5");
  await page.getByLabel(L.period[combo.lang], { exact: true }).selectOption(MONTH);
  await page
    .getByRole("table", { name: new RegExp(L.solvency[combo.lang], "u") })
    .first()
    .waitFor();
  // The ratio tables render after the period change; wait for the numbers instead of reading the page once (en run 1 raced).
  await page.waitForFunction(
    () =>
      /34\.94/u.test(document.querySelector("main")?.innerText ?? "") &&
      /20\.14\s?%/u.test(document.querySelector("main")?.innerText ?? ""),
    null,
    { timeout: WAIT_MS },
  );
  const text = await page.locator("main").innerText();
  must(/34\.94/u.test(text) && /20\.14\s?%/u.test(text), `${tag} FA-5 numbers not on the page`);
  await openInterpret(page, combo);
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  // The ratio view refetches after the interpretation lands (en formal run showed Loading... in main, D941a). The criterion is the
  // visible ratio tables themselves. `shoot` runs the hooks in order: settle (stable for HOLD_MS), check just before the capture,
  // capture, check again right after it; the shot is recorded only if all pass. This is the only FA-5 guard.
  await shoot(page, combo, `08-fa5-ratios-${tag}`, {
    settle: () => ratiosStable(page, combo),
    check: () => must_ratios(page, combo, `${tag} at the shot`),
  });
}

/** True only if the visible solvency table shows 34.94 in the current ratio row, the profitability table 20.14% in the ROE row, and main has no loading text. */
function ratiosShown(page, combo) {
  return page.evaluate(
    ({ solvency, profitability, loading }) => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      };
      const cell = (label, row) => {
        const table = [...document.querySelectorAll("main table")].find((t) => t.getAttribute("aria-label") === label);
        if (!table || !visible(table)) return "";
        const tr = table.querySelectorAll("tbody tr")[row];
        const td = tr?.querySelector("td:last-child");
        return td && visible(td) ? td.textContent.trim() : "";
      };
      const main = document.querySelector("main")?.innerText ?? "";
      return (
        !new RegExp(loading, "u").test(main) &&
        cell(solvency, 0) === "34.94" &&
        /^20\.14\s?%$/u.test(cell(profitability, 3))
      );
    },
    { solvency: L.solvency[combo.lang], profitability: L.profitability[combo.lang], loading: RATIO_LOADING.source },
  );
}

async function ratiosStable(page, combo) {
  const HOLD_MS = 2_000;
  const deadline = Date.now() + WAIT_MS;
  let since = null;
  while (Date.now() < deadline) {
    if (await ratiosShown(page, combo)) {
      since ??= Date.now();
      if (Date.now() - since >= HOLD_MS) return;
    } else since = null;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: FA-5 ratio tables were not stable for ${HOLD_MS} ms within ${WAIT_MS} ms`);
}

async function must_ratios(page, combo, when) {
  must(await ratiosShown(page, combo), `FA-5 ratio tables not showing 34.94 / 20.14% ${when}`);
}

/** True only if every bound cell (one selector, one expected value) exists, lies fully inside the viewport, is the topmost element at its centre (the AI panel does not cover it) and shows its value. */
function resultCellsShown(page, { cells }) {
  return page.evaluate(
    (bound) =>
      bound.every(({ selector, expected }) => {
        const el = document.querySelector(selector);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        if (
          !(
            r.width > 0 &&
            r.height > 0 &&
            r.top >= 0 &&
            r.left >= 0 &&
            r.bottom <= innerHeight &&
            r.right <= innerWidth
          )
        )
          return false;
        if (getComputedStyle(el).visibility === "hidden") return false;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const text = el.textContent.trim();
        const matches =
          text === expected ||
          (text.endsWith(expected) && !/[\d,.]/u.test(text.charAt(text.length - expected.length - 1)));
        return !!top && el.contains(top) && matches;
      }),
    cells,
  );
}

/** Scene hooks for shoot: scroll the result into view, hold the condition for HOLD_MS (restart on any miss), then re-check right before and right after the capture. */
export function resultCells(page, what, spec) {
  return {
    keepScroll: true,
    settle: async () => {
      const HOLD_MS = 2_000;
      const deadline = Date.now() + WAIT_MS;
      let since = null;
      while (Date.now() < deadline) {
        await page.evaluate((bound) => {
          const rects = bound
            .map(({ selector }) => document.querySelector(selector)?.getBoundingClientRect())
            .filter(Boolean);
          if (!rects.length) return;
          const top = Math.min(...rects.map((r) => r.top));
          const bottom = Math.max(...rects.map((r) => r.bottom));
          scrollBy(0, (top + bottom) / 2 - innerHeight / 2);
        }, spec.cells);
        if (await resultCellsShown(page, spec)) {
          since ??= Date.now();
          if (Date.now() - since >= HOLD_MS) return;
        } else since = null;
        await page.waitForTimeout(100);
      }
      throw new Error(
        `assertion failed: ${what} result cells not visible and unobstructed for ${HOLD_MS} ms within ${WAIT_MS} ms`,
      );
    },
    check: async () =>
      must(
        await resultCellsShown(page, spec),
        `${what} result cells not fully in the viewport and unobstructed at the shot`,
      ),
  };
}

// MA-7 (#665): the calculator sample. Activity rates 1,000.00 / 200.00 / 10.00; unit cost A 128.00 vs 150.00, B 360.00 vs 250.00.
export async function ma7ActivityCosting({ page, combo, tag }) {
  await page.goto(`${base}/#/management/activity-costing`);
  const sample = page.getByRole("button", { name: L.sample7[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.activityRatesTable[combo.lang] }).waitFor();
  await page.getByRole("table", { name: L.unitCostTable[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/128\.00/u.test(text) && /360\.00/u.test(text), `${tag} MA-7 numbers not on the page`);
  await page.getByRole("button", { name: L.explain7[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `09-ma7-activity-costing-${tag}`);
}

// FA-6 (#670): opened from the catalogue link, which prefills the sample. Adjusted balance 62,000.00 on both sides, balanced.
export async function fa6BankReconciliation({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-6");
  await page.getByRole("heading", { name: L.fa6Results[combo.lang] }).waitFor();
  await page.getByText(L.fa6Balanced[combo.lang]).first().waitFor();
  const text = await page.locator("main").innerText();
  must(
    /62,000\.00/u.test(text) && /12,300\.00/u.test(text) && /8,000\.00/u.test(text),
    `${tag} FA-6 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain6Bank[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `10-fa6-bank-reconciliation-${tag}`,
    resultCells(page, `${tag} FA-6`, {
      cells: [
        { selector: BOOK_ADJUSTED, expected: "62,000.00" },
        { selector: BANK_ADJUSTED, expected: "62,000.00" },
      ],
    }),
  );
}

// MA-8 (#674): opened from the catalogue link. Weighted average unit cost 49.00, FIFO 51.00 per equivalent unit, 48.53 per completed unit.
export async function ma8ProcessCosting({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-8");
  await page.getByRole("table", { name: L.ma8Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /49\.00/u.test(text) && /48\.53/u.test(text) && /44,100\.00/u.test(text) && /43,680\.00/u.test(text),
    `${tag} MA-8 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain8[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `11-ma8-process-costing-${tag}`,
    resultCells(page, `${tag} MA-8`, {
      cells: [
        { selector: MA8_WA_COMPLETED, expected: "44,100.00" },
        { selector: MA8_FIFO_COMPLETED, expected: "43,680.00" },
        { selector: MA8_WA_ENDING, expected: "10,380.00" },
        { selector: MA8_FIFO_ENDING, expected: "10,800.00" },
      ],
    }),
  );
}

// FA-7 (#680): opened from the catalogue link, which prefills the sample. Required allowance 10,205.78, provision 3,405.78 (existing 6,800.00).
export async function fa7BadDebtAllowance({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-7");
  await page.getByRole("heading", { name: L.fa7Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /10,205\.78/u.test(text) && /3,405\.78/u.test(text) && /271,371\.87/u.test(text) && /281,577\.65/u.test(text),
    `${tag} FA-7 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain7Bad[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `12-fa7-bad-debt-allowance-${tag}`,
    resultCells(page, `${tag} FA-7`, {
      cells: [
        { selector: FA7_REQUIRED, expected: "10,205.78" },
        { selector: FA7_ADJUSTMENT, expected: "3,405.78" },
      ],
    }),
  );
}

// MA-9 (#686): opened from the catalogue link. Incremental profit -3,000.00 (U+2212 minus), reject; profit 420,000.00 without and 417,000.00 with the order.
export async function ma9SpecialOrder({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-9");
  await page.getByRole("heading", { name: L.ma9Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /−3,000\.00/u.test(text) &&
      /72,000\.00/u.test(text) &&
      /221\.43/u.test(text) &&
      /420,000\.00/u.test(text) &&
      /417,000\.00/u.test(text),
    `${tag} MA-9 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain9[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `13-ma9-special-order-${tag}`,
    resultCells(page, `${tag} MA-9`, {
      cells: [
        { selector: MA9_INCREMENTAL_PROFIT, expected: "−3,000.00" },
        { selector: MA9_PROFIT_REJECT, expected: "420,000.00" },
        { selector: MA9_PROFIT_ACCEPT, expected: "417,000.00" },
      ],
    }),
  );
}

// FA-8 (#694): opened from the catalogue link. Ending inventory 12,650.00 / 12,204.08 / 12,499.31 (FIFO / monthly weighted average / moving average); gross profit 13,150.00 / 12,704.08 / 12,999.31.
export async function fa8InventoryCosting({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-8");
  await page.getByRole("heading", { name: L.fa8Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /39,350\.00/u.test(text) &&
      /39,795\.92/u.test(text) &&
      /39,500\.69/u.test(text) &&
      /53\.06/u.test(text) &&
      /52,000\.00/u.test(text),
    `${tag} FA-8 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain8Inv[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `14-fa8-inventory-costing-${tag}`,
    resultCells(page, `${tag} FA-8`, {
      cells: [
        { selector: fa8Cell(1, 4), expected: "12,650.00" },
        { selector: fa8Cell(2, 4), expected: "12,204.08" },
        { selector: fa8Cell(3, 4), expected: "12,499.31" },
        { selector: fa8Cell(1, 5), expected: "13,150.00" },
        { selector: fa8Cell(2, 5), expected: "12,704.08" },
        { selector: fa8Cell(3, 5), expected: "12,999.31" },
      ],
    }),
  );
}

// MA-10 (#700): opened from the catalogue link. Relevant cost: make 878,500.00, buy 858,000.00; difference (buy - make) -20,500.00, buy; highest acceptable price 79.86; full unit cost 91.32.
export async function ma10MakeOrBuy({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-10");
  await page.getByRole("heading", { name: L.ma10Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /[−-]20,500\.00/u.test(text) &&
      /878,500\.00/u.test(text) &&
      /858,000\.00/u.test(text) &&
      /79\.86/u.test(text) &&
      /91\.32/u.test(text),
    `${tag} MA-10 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain10[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `15-ma10-make-or-buy-${tag}`,
    resultCells(page, `${tag} MA-10`, {
      cells: [
        { selector: MA10_MAKE, expected: "878,500.00" },
        { selector: MA10_BUY, expected: "858,000.00" },
      ],
    }),
  );
}

// MA-11 (#725): opened from the catalogue link. Segment profit 50,562.50, operating profit -24,437.50, decision "keep".
export async function ma11KeepOrDrop({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-11");
  await page.getByRole("heading", { name: L.ma11Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/50,562\.50/u.test(text) && /[−-]24,437\.50/u.test(text), `${tag} MA-11 numbers not on the page`);
  await page.getByRole("button", { name: L.explain11[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `16-ma11-keep-or-drop-${tag}`,
    resultCells(page, `${tag} MA-11`, {
      cells: [{ selector: MA11_SEGMENT, expected: "50,562.50" }],
    }),
  );
}

// MA-12 (#731): opened from the catalogue link. Production C 500, A 240, B 0; contribution 22,000.00; profit 10,000.00; contrast profit 5,000.00, difference +5,000.00.
export async function ma12ProductMix({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-12");
  await page.getByRole("heading", { name: L.ma12Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /22,000\.00/u.test(text) && /10,000\.00/u.test(text) && /5,000\.00/u.test(text),
    `${tag} MA-12 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain12[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(
    page,
    combo,
    `17-ma12-product-mix-${tag}`,
    resultCells(page, `${tag} MA-12`, {
      cells: [{ selector: MA12_PROFIT, expected: "10,000.00" }],
    }),
  );
}

// FA-9 (#721): opened from the catalogue link. The page shows per-item net realisable values 57,000.00 / 28,163.55 / 25,900.00, the item provision due 7,836.45, the period charge 2,836.45 and the closing carrying value 101,163.55. The total net realisable value 111,063.55 is not shown on the page (dry run 2026-12-07 failed on asserting it).
// No result cell is bound here: the table's cell layout was not checked against a run, so the page text and the demo-AI badge are the only checks (a plan gap).
export async function fa9WriteDown({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-9");
  await page.getByRole("heading", { name: L.fa9Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  for (const shown of ["57,000.00", "28,163.55", "25,900.00", "7,836.45", "2,836.45", "101,163.55"])
    must(text.includes(shown), `${tag} FA-9 ${shown} not on the page`);
  await page.getByRole("button", { name: L.explain9Wd[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `18-fa9-write-down-${tag}`);
}

// FA-10 (#733): opened from the catalogue link. Base 130,000.00, statutory 13,000.00, discretionary 6,500.00, dividends 60,000.00, closing undistributed profit 50,500.00.
// Also asserts UI-16 (#734): the app-bar "Ask AI" button is one line and the page does not overflow sideways.
export async function fa10Appropriation({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-10");
  await page.getByRole("heading", { name: L.fa10Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(
    /130,000\.00/u.test(text) && /13,000\.00/u.test(text) && /6,500\.00/u.test(text) && /50,500\.00/u.test(text),
    `${tag} FA-10 numbers not on the page`,
  );
  await page.getByRole("button", { name: L.explain10Pa[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const cells = resultCells(page, `${tag} FA-10`, { cells: [{ selector: FA10_ENDING, expected: "50,500.00" }] });
  // UI-16 (D996): the app-bar "✦ Ask AI" button (.appbar .appbar-ai[aria-haspopup="dialog"]; since NAV-01 the favourite button shares the class) keeps one line; text boxes of its visible nodes must share one horizontal band (as in packages/infra/test/support/appbar-fit.ts), and the page must not overflow sideways.
  const oneLine = async () => {
    const bar = await page.locator('.appbar .appbar-ai[aria-haspopup="dialog"]').evaluate((button) => {
      const span = button.querySelector("span");
      const hidden = span ? getComputedStyle(span).clipPath !== "none" : false;
      const boxes = [];
      for (const node of button.childNodes) {
        if (node === span && hidden) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        boxes.push(...[...range.getClientRects()].filter((rect) => rect.width > 0));
      }
      const top = Math.max(...boxes.map((rect) => rect.top));
      const bottom = Math.min(...boxes.map((rect) => rect.bottom));
      return {
        name: button.textContent.trim(),
        oneLine: boxes.length > 0 && top < bottom,
        hasSpan: !!span,
        hidden,
        spanRects: span ? span.getClientRects().length : 0,
        spanInside: span
          ? span.getBoundingClientRect().left >= button.getBoundingClientRect().left &&
            span.getBoundingClientRect().right <= button.getBoundingClientRect().right
          : false,
        uncut: button.scrollWidth <= button.clientWidth,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    log.push({ step: `${tag} app bar`, bar });
    must(
      bar.name.includes(L.askAi[combo.lang]) &&
        bar.oneLine &&
        bar.hasSpan &&
        !bar.hidden &&
        bar.spanRects === 1 &&
        bar.spanInside &&
        bar.uncut &&
        !bar.overflow,
      `${tag} app-bar Ask AI button wraps, is cut (the 1440 px bar shows the full text), or the page overflows: ${JSON.stringify(bar)}`,
    );
  };
  await shoot(page, combo, `19-fa10-appropriation-${tag}`, {
    ...cells,
    check: async () => {
      await cells.check();
      await oneLine();
    },
  });
}
