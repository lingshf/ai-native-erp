import { base, log, seeded } from "./config.mjs";
import { askInterpretation, sendInterpretation, shoot, shootInterpretation } from "./shots.mjs";
import { INVOICE_STATUS, INVOICE_STATUS_ANSWER, L } from "./labels.mjs";
import { MONEY_TOKEN, must, mustBeOnScreen, mustBlocked, revealBottom, revealTop, rowCount } from "./checks.mjs";

// AI-16: the saved order (two AP lines, never invoiced) opened by its address. v0.33.0 shot an empty "New order" form on the left; here the order's own line table, named with its number, must be on screen with its two lines. The uninvoiced quantities 10 and 4 come from seed-docs.mjs.
export async function orderInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-orders?company=DEFAULT&order=${seeded.orderId}`);
  await askInterpretation(page, combo, L.explainOrder);
  await revealBottom(page, page.getByRole("table", { name: new RegExp(seeded.orderId, "u") }));
  const lines =
    combo.lang === "zh"
      ? [/第 1 行未开票 10(?:\.0+)?(?![\d.,])/u, /第 2 行未开票 4(?:\.0+)?(?![\d.,])/u]
      : [/[Ll]ine 1 has 10(?:\.0+)?(?![\d.,])/u, /[Ll]ine 2 has 4(?:\.0+)?(?![\d.,])/u];
  await shootInterpretation(page, combo, `21-order-interpret-${tag}`, {
    anchor: async () => {
      const table = page.getByRole("table", { name: new RegExp(seeded.orderId, "u") });
      const scroller = page.locator(".grid-wrap").filter({ has: table });
      // The whole header is at least 1040 px wide and cannot fit beside the 420 px drawer: check only the uninvoiced column (7th) header and cells.
      await mustBeOnScreen(
        page,
        table.locator("thead th").nth(6),
        `${tag} order line table uninvoiced header`,
        scroller,
      );
      // tbody also holds the total row: judge the two business lines' uninvoiced cells, not the table's centre.
      const lineRows = table.locator("tbody tr:not(.tord-total)");
      must((await lineRows.count()) === 2, `${tag} order line table does not show the two lines`);
      for (const [index, quantity] of [
        [0, "10"],
        [1, "4"],
      ]) {
        const cell = lineRows.nth(index).locator("td").nth(6);
        await mustBeOnScreen(page, cell, `${tag} order line ${index + 1} uninvoiced cell`, scroller);
        must(
          new RegExp(`^${quantity}(?:\\.0+)?$`, "u").test((await cell.innerText()).trim()),
          `${tag} order line ${index + 1} uninvoiced cell is not ${quantity}`,
        );
      }
    },
    checkAnswer: (answer) => {
      must(answer.includes(L.orderNotInvoiced[combo.lang]), `${tag} order answer lacks the invoicing status`);
      must(
        lines.every((pattern) => pattern.test(answer)),
        `${tag} order answer lacks the 10 / 4 uninvoiced quantities: ${answer}`,
      );
    },
  });
}

// AI-14: the posted purchase journal opened by id. The answer's line count must equal the rows of the journal's own line table, and the table must show the stock account.
export async function journalInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/journals?company=DEFAULT&id=${seeded.journalId}`);
  const rows = ".jv-detail .jv-rows tbody tr";
  await page.locator(rows).first().waitFor();
  const lineCount = await rowCount(page, rows);
  await askInterpretation(page, combo, L.interpret);
  await revealBottom(page, page.locator(".jv-detail"));
  await shootInterpretation(page, combo, `22-journal-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.locator(".jv-detail h3"), `${tag} journal heading`);
      const table = page.locator(".jv-detail .jv-rows");
      await mustBeOnScreen(page, table, `${tag} journal line table`);
      must(
        (await table.innerText()).includes(seeded.stockAccount),
        `${tag} journal lines do not show account ${seeded.stockAccount}`,
      );
    },
    checkAnswer: (answer) => {
      const quoted =
        combo.lang === "zh" ? new RegExp(`${lineCount} 行分录`, "u") : new RegExp(`records ${lineCount} lines`, "u");
      must(quoted.test(answer), `${tag} journal answer does not quote the ${lineCount} lines of the table: ${answer}`);
    },
  });
}

// AI-15: the stock item's detail dialog opened by its address. The answer's movement count must equal the rows of the dialog's movement table.
export async function inventoryInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/inventory?company=DEFAULT&product=${seeded.stockProduct}`);
  const dialog = page.getByRole("dialog", { name: new RegExp(seeded.stockProduct, "u") });
  const rows = dialog.locator("table[aria-labelledby='inv-movements-title'] tbody tr");
  await rows.first().waitFor();
  const movements = await rows.count();
  await askInterpretation(page, combo, L.explainItem);
  await revealBottom(page, rows);
  await shootInterpretation(page, combo, `23-inventory-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, dialog.locator("h3"), `${tag} inventory dialog title`);
      await mustBeOnScreen(page, rows, `${tag} inventory movement rows`);
      must((await rows.count()) === movements, `${tag} inventory movement rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted =
        combo.lang === "zh" ? new RegExp(`共 ${movements} 笔收发`, "u") : new RegExp(`${movements} movements`, "u");
      must(
        quoted.test(answer),
        `${tag} inventory answer does not quote the ${movements} movements of the table: ${answer}`,
      );
    },
  });
}

// AI-17: the saved sales quote opened by its address. The region is named with the quote number; the answer's line count must equal the rows of its line table, and its status sentence quotes the valid-until day the runner saved.
export async function quoteInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-quotes?company=DEFAULT&quote=${seeded.quoteId}`);
  const region = page.getByRole("region", { name: new RegExp(seeded.quoteId, "u") });
  const rows = region.locator("table tbody tr");
  await rows.first().waitFor();
  const lineCount = await rows.count();
  await askInterpretation(page, combo, L.explainQuote);
  await revealBottom(page, region);
  await shootInterpretation(page, combo, `24-quote-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} quote region`);
      await mustBeOnScreen(page, rows, `${tag} quote lines`);
    },
    checkAnswer: (answer) => {
      const lines = combo.lang === "zh" ? new RegExp(`共 ${lineCount} 行`, "u") : new RegExp(`${lineCount} lines`, "u");
      const until = combo.lang === "zh" ? `有效期至 ${seeded.validUntil}` : `valid until ${seeded.validUntil}`;
      must(lines.test(answer), `${tag} quote answer does not quote the ${lineCount} lines of the table: ${answer}`);
      must(answer.includes(until), `${tag} quote answer lacks "${until}": ${answer}`);
    },
  });
}

// AI-18: the unfiltered invoice list. Each seeded invoice number must be a cell that is fully visible inside the list's own scroll area and not covered; the answer's invoice count must equal the number of invoice rows (virtual spacer rows have no opener button).
export async function invoiceListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT`);
  const list = page.locator(".tinv-list-scroll");
  const openers = list.locator("tbody tr button");
  await openers.first().waitFor();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, list);
  await shootInterpretation(page, combo, `25-invoice-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, list, `${tag} invoice list area`);
      must(
        (await openers.count()) === seeded.invoices.length,
        `${tag} invoice list does not show exactly ${seeded.invoices.length} invoices`,
      );
      for (const number of seeded.invoices) {
        const cell = openers
          .filter({ hasText: new RegExp(`^\\s*${number}\\s*$`, "u") })
          .locator("xpath=ancestor::td[1]");
        must((await cell.count()) === 1, `${tag} invoice ${number} is not exactly one cell of the list`);
        await mustBeOnScreen(page, cell, `${tag} invoice ${number} cell`, await list.elementHandle());
      }
    },
    checkAnswer: (answer) => {
      const count = seeded.invoices.length;
      const quoted =
        combo.lang === "zh"
          ? new RegExp(`共 (?<![\\d.,])${count} 张发票`, "u")
          : new RegExp(`(?<![\\d.,])${count} invoices under the current filter`, "u");
      must(
        quoted.test(answer),
        `${tag} invoice list answer does not quote the ${count} invoices of the table: ${answer}`,
      );
    },
  });
}

// The calculator scenes 26-28 share one shape: open the sample from the catalogue link, assert the result table on screen with its key figure, run the demo interpretation and assert the answer quotes the same figure (before and after the shot, in the guard hooks).
// v0.37.0: `anchor` (page, combo) => Locator replaces the result table when the key figures sit in a summary region, and `answerFigure` may be a list: every pattern must match.
/** Records how a scene reached its page and the location.hash read afterwards, and asserts the route (TEMPLATE rule: arrival action plus actual hash). */
export async function recordArrival(page, tag, id, action, route) {
  const hash = await page.evaluate(() => location.hash);
  log.push({ step: `${tag} ${id} arrival`, action, hash });
  must(route.test(hash), `${tag} ${id} arrived at ${hash}, expected ${route}`);
}

/** The data rows of a list table: the ones with a row-opening cell link (no total, no spacer rows). */
function listRows(page, name) {
  return page
    .getByRole("table", { name, exact: true })
    .locator("tbody tr")
    .filter({ has: page.locator("button.cell-link") });
}

// AI-19 (D1026): the unfiltered order list. The answer's order count must equal the rows of the list table.
export async function orderListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-orders?company=DEFAULT`);
  const name = L.orderList[combo.lang];
  const rows = listRows(page, name);
  await rows.first().waitFor();
  const count = await rows.count();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, page.getByRole("table", { name, exact: true }));
  await shootInterpretation(page, combo, `29-order-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(
        page,
        page.getByRole("table", { name, exact: true }).locator("thead"),
        `${tag} order list header`,
      );
      must((await rows.count()) === count, `${tag} order list rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted =
        combo.lang === "zh"
          ? new RegExp(`共 (?<![\\d.,])${count} 张订单，按方向`, "u")
          : new RegExp(`(?<![\\d.,])${count} orders? under the current filter`, "u");
      must(quoted.test(answer), `${tag} order list answer does not quote the ${count} orders of the table: ${answer}`);
    },
  });
}

// AI-20 (D1032): the quote list. The answer's quote count must equal the rows of the list table.
export async function quoteListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-quotes?company=DEFAULT`);
  const name = L.quoteList[combo.lang];
  const rows = listRows(page, name);
  await rows.first().waitFor();
  const count = await rows.count();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, page.getByRole("table", { name, exact: true }));
  await shootInterpretation(page, combo, `30-quote-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(
        page,
        page.getByRole("table", { name, exact: true }).locator("thead"),
        `${tag} quote list header`,
      );
      must((await rows.count()) === count, `${tag} quote list rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted =
        combo.lang === "zh"
          ? new RegExp(`共 (?<![\\d.,])${count} 张报价，按币种`, "u")
          : new RegExp(`\\(statuses are dated by it\\), (?<![\\d.,])${count} quotes? by currency`, "u");
      must(quoted.test(answer), `${tag} quote list answer does not quote the ${count} quotes of the table: ${answer}`);
    },
  });
}

// AI-21 (D1038): the first seeded invoice's detail dialog, opened from the list. The answer states the line count; the invoice number is withheld from the request, so it must not appear in the answer. After the shot, Esc must close only the ✦ panel, not the dialog.
export async function invoiceDetailInterpret({ page, combo, tag }) {
  const number = seeded.invoices[0];
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT`);
  const list = page.locator(".tinv-list-scroll");
  const opener = list.locator("tbody tr button").filter({ hasText: new RegExp(`^\\s*${number}\\s*$`, "u") });
  await opener.waitFor();
  await opener.click();
  const dialog = page.getByRole("dialog", { name: new RegExp(number, "u") });
  await dialog.waitFor();
  await askInterpretation(page, combo, L.explainInvoice);
  const lines = dialog.getByRole("table", { name: L.invoiceLines[combo.lang], exact: true });
  const anchor = async () => {
    await mustBeOnScreen(page, dialog.locator("h3"), `${tag} invoice detail title`);
    must((await dialog.locator("h3").first().innerText()).includes(number), `${tag} invoice detail is not ${number}`);
    await mustBeOnScreen(page, lines, `${tag} invoice detail lines table`);
  };
  await shootInterpretation(page, combo, `31-invoice-detail-interpret-${tag}`, {
    anchor,
    checkAnswer: async (answer) => {
      const stated = (combo.lang === "zh" ? /共 (\d+) 行：/u : /(?<![\d.,])(\d+) lines?:/u).exec(answer);
      must(stated !== null, `${tag} invoice detail answer does not state its lines: ${answer}`);
      const shown = await lines.locator("tbody tr").count();
      must(
        Number(stated[1]) === shown,
        `${tag} invoice detail answer states ${stated[1]} lines, the detail shows ${shown}`,
      );
      const side = number.startsWith("AR") ? { zh: "销售", en: "sales" } : { zh: "采购", en: "purchase" };
      const expected = combo.lang === "zh" ? `这张${side.zh}发票` : `This ${side.en} invoice`;
      must(
        answer.includes(expected),
        `${tag} invoice detail answer is not about a ${side[combo.lang]} invoice like ${number}: ${answer}`,
      );
      must(!answer.includes(number), `${tag} invoice detail answer carries the invoice number ${number}`);
      // The real badge reads "<glyph>\n<word>" (the glyph keeps the status readable without colour); the word is the last token.
      const badge = (
        await dialog.locator(`section[aria-label="${L.invoiceOpenItem[combo.lang]}"] dd`).first().innerText()
      )
        .trim()
        .split(/\s+/u)
        .pop();
      const status = INVOICE_STATUS[badge];
      must(status !== undefined, `${tag} invoice detail status badge "${badge}" is not a known status`);
      const wording = INVOICE_STATUS_ANSWER[combo.lang];
      const named = Object.keys(wording).filter((key) => wording[key].test(answer));
      must(
        named.length === 1 && named[0] === status,
        `${tag} invoice detail shows status ${status} but the answer states ${named.join("/") || "none"}: ${answer}`,
      );
    },
  });
  await page.keyboard.press("Escape");
  await page.locator(".ai-interpret article.ai-result").waitFor({ state: "detached" });
  must(await dialog.isVisible(), `${tag} Esc closed the invoice dialog, not only the ✦ panel`);
}

// ---- v0.37.0 scenes 46-48 (AI-23/24/25): the ✦ on the settlement preview, the adjustment preview and an account's ledger.

/** A money token of the page text, which the answer must quote too (the settlement and adjustment amounts depend on the saved invoices' tax). */
function quotesPageAmount(region, what) {
  return async (answer) => {
    const amounts = [...new Set((await region.innerText()).match(MONEY_TOKEN) ?? [])];
    must(amounts.length > 0, `${what}: the result region shows no amount`);
    must(
      amounts.some((amount) => answer.includes(amount)),
      `${what}: the answer quotes none of the page amounts ${amounts.join(", ")}: ${answer}`,
    );
  };
}

// Scene 46 (AI-23): the receipt-side settlement preview of the seeded AR stock sale; settlement-interpret-button.tsx, labels tset.*.
export async function settlementInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-settlements?company=DEFAULT`);
  await page.locator("#tset-side").selectOption("AR");
  await page.locator("#tset-party").fill(seeded.settlementParty);
  for (const field of ["accountingDate", "documentDate", "taxDate"])
    await page.locator(`#tset-${field}`).fill(seeded.day);
  await page
    .getByRole("checkbox", { name: new RegExp(`${L.selectOpenItem[combo.lang]} ${seeded.settlementInvoice}`, "u") })
    .check();
  await page.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const region = page.getByRole("region", { name: L.settlementResult[combo.lang], exact: true });
  await region.waitFor();
  await askInterpretation(page, combo, L.explainSettlement);
  await revealBottom(page, region);
  const check = quotesPageAmount(region, `${tag} settlement`);
  await shootInterpretation(page, combo, `46-settlement-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} settlement result`);
    },
    checkAnswer: check,
  });
}

// Scene 47 (AI-24): a credit adjustment of 2 units of the seeded service invoice's line L1; action-interpret-button.tsx, labels tadj.*.
export async function adjustmentInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-adjustments?company=DEFAULT`);
  await page.locator("#tadj-kind").selectOption("credit");
  await page.locator("#tadj-sourceId").selectOption(seeded.adjustmentSource);
  for (const field of ["accountingDate", "documentDate", "taxDate"])
    await page.locator(`#tadj-${field}`).fill(seeded.day);
  await page.getByLabel(L.adjustmentSourceLine[combo.lang], { exact: true }).fill("L1");
  await page.getByLabel(L.invoiceQuantity[combo.lang], { exact: true }).fill("2");
  await page.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const region = page.getByRole("region", { name: L.adjustmentResult[combo.lang], exact: true });
  await region.waitFor();
  await askInterpretation(page, combo, L.explainAdjustment);
  await revealBottom(page, region);
  const check = quotesPageAmount(region, `${tag} adjustment`);
  await shootInterpretation(page, combo, `47-adjustment-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} adjustment result`);
    },
    checkAnswer: check,
  });
}

// Scene 48 (AI-25): the unadjusted ledger of revenue account 4000 (at least four lines, seed-docs.mjs); the excerpt in the answer is only the first three rows and says so. ledger-interpret.ts, demo-ai-ledger-account.ts.
export async function ledgerInterpret({ page, combo, tag }) {
  await page.goto(
    `${base}/#/ledger?company=DEFAULT&month=${seeded.day.slice(0, 7)}&stage=unadjusted&account=${seeded.ledgerAccount}`,
  );
  // The table is virtual: its tbody also holds two spacer rows, so only the data rows (.journal-row) count.
  const rows = page.locator(".ledger-detail tbody tr.journal-row");
  await rows.first().waitFor();
  must((await rows.count()) >= 4, `${tag} the ledger of ${seeded.ledgerAccount} shows fewer than four rows`);
  await askInterpretation(page, combo, L.explainLedger);
  await revealTop(page, page.locator(".ledger-detail"));
  await shootInterpretation(page, combo, `48-ledger-interpret-${tag}`, {
    anchor: async () => {
      for (const index of [0, 1, 2]) await mustBeOnScreen(page, rows.nth(index), `${tag} ledger row ${index + 1}`);
    },
    checkAnswer: (answer) => {
      const total = Number((answer.match(combo.lang === "zh" ? /共 (\d+) 行/u : /over (\d+) rows/u) ?? [])[1]);
      const first = Number(
        (answer.match(combo.lang === "zh" ? /摘录只是前 (\d+) 行/u : /just the first (\d+) rows/u) ?? [])[1],
      );
      must(total >= 4, `${tag} ledger answer does not state at least four rows: ${answer}`);
      must(first === 3, `${tag} ledger answer's excerpt is not the first 3 rows: ${answer}`);
    },
  });
}

/** Opens /trade on the payment-terms kind and waits for the seeded rows' ✦ buttons. */
async function openTradeTerms(page, combo) {
  await page.goto(`${base}/#/trade?company=DEFAULT`);
  await page.locator("#trade-kind").selectOption("tradeTerms");
  const opener = (code) =>
    page.getByRole("button", { name: combo.lang === "zh" ? `解读 ${code}` : `Explain ${code}`, exact: true });
  await opener(seeded.termsWhole).waitFor();
  await opener(seeded.termsPartial).waitFor();
  return opener;
}

// Scene 68 (AI-31): the row of payment terms N10W (no partial discount). The answer names the code, says the discount applies to invoices only and that an invoice part-paid first and settled later gets none; it must not say a part settled may also take the discount.
export async function tradeTermsInterpret({ page, combo, tag }) {
  const opener = await openTradeTerms(page, combo);
  const code = seeded.termsWhole;
  await opener(code).click();
  await sendInterpretation(page, combo);
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: code, exact: true }) });
  await revealTop(page, row.first());
  await shootInterpretation(page, combo, `68-trade-terms-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, opener(code), `${tag} ${code} ✦ (the open row)`);
    },
    checkAnswer: (answer) => {
      must(answer.includes(code), `${tag} terms answer does not name ${code}: ${answer}`);
      const whole =
        combo.lang === "zh"
          ? "先部分付款、之后再结清余额的，余额核销不享折扣"
          : "part-paid first and settled later gets no discount on the balance";
      const partial = combo.lang === "zh" ? "本次核销部分也可享折扣" : "the part settled may also take the discount";
      must(answer.includes(whole), `${tag} terms answer lacks the whole-settlement-only sentence: ${answer}`);
      must(!answer.includes(partial), `${tag} terms answer promises a partial-settlement discount: ${answer}`);
      must(
        combo.lang === "zh"
          ? answer.includes("贷项等其他单据不享")
          : answer.includes("credit notes and other documents never do"),
        `${tag} terms answer does not limit the discount to invoices: ${answer}`,
      );
    },
  });
}

// Scene 69 (AI-31): with N10W's panel open, N30's ✦ is blocked with the reason "先收起当前解读" while N10W's is not; Esc then closes the panel and the focus returns to N10W's ✦ (the focus is read from the page, not assumed).
export async function tradeOtherRowBlocked({ page, combo, tag }) {
  const opener = await openTradeTerms(page, combo);
  const [open, other] = [seeded.termsWhole, seeded.termsPartial];
  await opener(open).click();
  const panel = page.locator("aside.ai-interpret");
  await panel.waitFor();
  const blocked = async () => {
    await mustBeOnScreen(page, opener(other), `${tag} ${other} ✦ (another row)`);
    await mustBlocked(opener(open), false, `${tag} ${open} ✦ (the open row)`);
    await mustBlocked(opener(other), true, `${tag} ${other} ✦ (another row)`);
    const reason = await opener(other).getAttribute("title");
    must(
      reason === L.collapseFirst[combo.lang],
      `${tag} ${other} ✦ title is not the "collapse the open interpretation first" reason: ${reason}`,
    );
  };
  await blocked();
  await shoot(page, combo, `69-trade-panel-blocks-${tag}`, { keepScroll: true, check: blocked });
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  const expected = combo.lang === "zh" ? `解读 ${open}` : `Explain ${open}`;
  log.push({ step: `${tag} trade Esc`, focused });
  must(focused === expected, `${tag} focus after Esc is "${focused}", expected "${expected}"`);
  await mustBlocked(opener(other), false, `${tag} ${other} ✦ after Esc`);
}
