import { HEIGHT, WIDTH, base, log, seeded } from "./config.mjs";
import { escapeRe, fitViewport, must, mustBeOnScreen, plain, textOf, until } from "./checks.mjs";
import { L65 } from "./labels.mjs";
import { askInterpretation, hashOf, noBadgeBecause, openPanel, shoot, shootInterpretation } from "./shots.mjs";

const bankCsv = (...rows) => ["date,amount,reference,description,bank_ref", ...rows].join("\n");

// The statements the window imports through the UI: March (task book FG26 §7; seed-s65.mjs holds the same rows for the seeded companies) and the April continuation.
const MARCH = {
  number: "2026-03",
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  opening: "50000.00",
  closing: "58027.34",
  csv: bankCsv(
    "2026-03-03,12000.00,,Customer receipt,BR-01",
    "2026-03-05,-3500.00,,Supplier payment,BR-02",
    "2026-03-11,-800.00,INV-0311,Supplier invoice,BR-03",
    "2026-03-12,-800.00,,Supplier invoice,BR-04",
    "2026-03-20,-450.00,,Office rent,BR-05",
    "2026-03-31,-35.00,BANK FEE,Bank fee,BR-06",
    "2026-03-31,12.34,INTEREST,Interest,BR-07",
    "2026-03-28,1000.00,,Customer receipt,BR-08",
    "2026-03-31,600.00,,Customer receipt,BR-09",
  ),
  lines: 9,
};

const APRIL = {
  number: "2026-04",
  startDate: "2026-04-01",
  endDate: "2026-04-30",
  opening: "58027.34",
  closing: "58377.34",
  csv: bankCsv(
    "2026-04-01,2000.00,,Customer receipt,BR-10",
    "2026-04-08,-1200.00,,Supplier payment,BR-11",
    "2026-04-09,-450.00,,Office rent,BR-12",
  ),
  lines: 3,
};

// ---- bank statements (FG26, scenes 83-89): the per-company seed of seed-s65.mjs is in the seed ids (bankCompanies / bankStatements by language and scene) ----
function bankUrl(combo, scene, view = "") {
  const company = seeded.bankCompanies?.[combo.lang]?.[scene];
  must(company, `${scene}: the seed ids have no bank company for ${combo.lang} (run seed-s65.mjs)`);
  const given = seeded.bankStatements?.[combo.lang]?.[scene] ?? {};
  const query = new URLSearchParams({ company });
  if (given.account) query.set("bankAccount", given.account);
  if (view === "detail") must(given.id, `${scene}: the seed ids have no statement id`);
  const path = view === "import" ? "/import" : view === "detail" ? `/${given.id}` : "";
  return `${base}/#/bank-statements${path}?${query}`;
}

const BANK_DETAIL_ROUTE = /^#\/bank-statements\/(?!import)[^/?]+/u;

const lineRow = (page, ref) => page.locator("table.bank-lines tbody tr").filter({ hasText: ref });

const matchDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-match-title") });

const postingDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-posting-title") });

const reverseDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-reverse-title") });

const lineButton = (page, combo, kind, line) =>
  page.getByRole("button", { name: L65.lineButton[kind](combo.lang, line), exact: true });

const actionButton = (page, combo, label) => page.getByRole("button", { name: L65[label][combo.lang], exact: true });

async function bankDetail(page, combo, scene) {
  await page.goto(bankUrl(combo, scene, "detail"));
  await page.locator("h2#bank-detail").waitFor();
  await page.locator("table.bank-lines tbody tr").first().waitFor();
}

async function fillStatement(page, statement) {
  for (const [field, value] of [
    ["number", statement.number],
    ["startDate", statement.startDate],
    ["endDate", statement.endDate],
    ["opening", statement.opening],
    ["closing", statement.closing],
    ["csv", statement.csv],
  ])
    await page.locator(`#bank-${field}`).fill(value);
}

/** Clicks [Preview] and waits for the preview text this input must produce (an older preview stays on screen until the new one replaces it). */
async function previewImport(page, combo, expected, what) {
  await actionButton(page, combo, "preview").click();
  const preview = page.locator("section.bank-preview");
  await preview.waitFor();
  await until(page, async () => expected.test(await textOf(preview)), `${what}: the import preview says ${expected}`);
  return preview;
}

async function importStatement(page, combo, statement, what) {
  await fillStatement(page, statement);
  await previewImport(page, combo, new RegExp(`共 ${statement.lines} 行|${statement.lines} lines`, "u"), what);
  await actionButton(page, combo, "confirmImport").click();
  await until(
    page,
    async () => BANK_DETAIL_ROUTE.test(await hashOf(page)),
    `${what}: the import opened the statement detail`,
  );
  await page.locator("h2#bank-detail").waitFor();
  await page.locator("table.bank-lines tbody tr").first().waitFor();
}

/** The four reconciliation figures, each bound to its own term ("term amount"); a minus sign is U+2212 or "-". */
async function reconciliation(page, combo, [bEnd, tOut, tAhead, difference], what) {
  const lang = combo.lang;
  const facts = page.locator("dl.bank-facts").filter({ hasText: L65.terms.bEnd[lang] });
  const patterns = [
    ["bEnd", bEnd],
    ["tOut", tOut],
    ["tAhead", tAhead],
    ["diff", difference],
  ].map(([term, amount]) => {
    const digits = amount.startsWith("-") ? `[-\\u2212]${escapeRe(amount.slice(1))}` : escapeRe(amount);
    return [term, amount, new RegExp(`${escapeRe(L65.terms[term][lang])}\\s*${digits}(?!\\d|,\\d|\\.\\d)`, "u")];
  });
  const holds = async () => {
    const text = await textOf(facts.first());
    return patterns.every(([, , pattern]) => pattern.test(text));
  };
  await until(page, holds, `${what}: the reconciliation shows ${[bEnd, tOut, tAhead, difference].join(" / ")}`);
  return facts.first();
}

async function pickMemo(dialog, memo) {
  const row = dialog.locator("tr").filter({ hasText: memo });
  await row.first().waitFor();
  await row.first().getByRole("radio").check();
  must(await row.first().getByRole("radio").isChecked(), `the entry ${memo} is not chosen`);
}

/** [Match]; a candidate past the window shows the cross-period tick, which keeps [Match] disabled until it is ticked. */
async function confirmMatch(page, combo, dialog, crossPeriod) {
  const tick = dialog.getByRole("checkbox");
  const match = actionButton(dialog, combo, "match");
  if (crossPeriod) {
    // Known state, not a timer: the chosen candidate is past the window, so the tick shows, unticked, with [Match] disabled until it is ticked.
    await until(page, async () => (await tick.count()) === 1, "the cross-period tick shows for the chosen entry");
    must(!(await tick.isChecked()), "the cross-period tick is already ticked before the choice is confirmed");
    must(await match.isDisabled(), "[Match] is enabled before the cross-period tick");
    await tick.check();
    await until(page, async () => !(await match.isDisabled()), "[Match] enables after the cross-period tick");
  } else {
    await until(page, async () => !(await match.isDisabled()), "[Match] enables for the chosen entry");
    must((await tick.count()) === 0, "an in-window entry shows a cross-period tick");
  }
  await match.click();
  await dialog.waitFor({ state: "hidden" });
}

async function matchLine(page, combo, line, memo, crossPeriod = false) {
  await lineButton(page, combo, "choose", line).click();
  const dialog = matchDialog(page);
  await dialog.waitFor();
  await pickMemo(dialog, memo);
  await confirmMatch(page, combo, dialog, crossPeriod);
}

/** Adjust or correct one line through its dialog: (pick an entry), kind, counter account, [Preview], the draft (optionally shot), [Approve posting]. */
async function postLine(page, combo, opener, { pick, kind, counter, previewed, approve = true }) {
  const lang = combo.lang;
  await opener.click();
  const dialog = postingDialog(page);
  await dialog.waitFor();
  if (pick) await pickMemo(dialog, pick);
  // The select sits inside its label, so the label's name also carries the option texts: match its start, not the whole name.
  if (kind) await dialog.getByLabel(new RegExp(`^${escapeRe(L65.kind[lang])}`, "u")).selectOption(kind);
  await dialog.getByLabel(L65.counter[lang]).fill(counter);
  await actionButton(dialog, combo, "preview").click();
  await dialog.locator("h3#bank-draft").waitFor();
  await previewed?.(dialog);
  await actionButton(dialog, combo, approve ? "approve" : "close").click();
  await dialog.waitFor({ state: "hidden" });
}

async function autoMatch(page, combo) {
  await actionButton(page, combo, "autoMatch").click();
  await page
    .getByRole("status")
    .filter({ hasText: /新匹配 \d+ 行|\d+ lines newly matched/u })
    .first()
    .waitFor();
}

async function lineStatus(page, ref, pattern, what) {
  await until(
    page,
    async () => pattern.test(await textOf(lineRow(page, ref).first())),
    `${what}: line ${ref} shows ${pattern}`,
  );
}

// Scene 83 (FG26-A, from an empty company with the ten vouchers B1-B10): register the cash bank account, import the March statement (task book §7: opening 50,000.00, closing 58,027.34, nine lines); 83b the saved statement.
export async function bankImport({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(bankUrl(combo, "s83"));
  await page.locator("#bank-accountCode").fill("1000");
  await page.locator("#bank-accountName").fill("Demo bank 1000");
  await page.locator("form.bank-register").getByRole("button", { name: L65.register[lang], exact: true }).click();
  const toImport = page.getByRole("link", { name: L65.importLink[lang], exact: true }).first();
  await toImport.waitFor();
  await toImport.click();
  await until(
    page,
    async () => /^#\/bank-statements\/import/u.test(await hashOf(page)),
    `${tag} the account list opened the import page`,
  );
  await fillStatement(page, MARCH);
  const preview = await previewImport(page, combo, /共 9 行|9 lines/u, `${tag} scene 83`);
  const confirm = actionButton(page, combo, "confirmImport");
  const previewed = async () => {
    must(/共 9 行|9 lines/u.test(await preview.innerText()), `${tag} scene 83: the preview does not say 9 lines`);
    must(!(await confirm.isDisabled()), `${tag} scene 83: [Confirm import] is disabled on a valid preview`);
    await mustBeOnScreen(page, preview, `${tag} scene 83 import preview`);
  };
  await fitViewport(page, [preview], `${tag} scene 83`);
  await previewed();
  await shoot(page, combo, `83-bank-import-preview-${tag}`, {
    noBadge: noBadgeBecause("the import page"),
    keepScroll: true,
    check: previewed,
  });
  await confirm.click();
  await until(
    page,
    async () => BANK_DETAIL_ROUTE.test(await hashOf(page)),
    `${tag} the import opened the statement detail`,
  );
  await page.locator("h2#bank-detail").waitFor();
  const lines = page.locator("table.bank-lines");
  await lines.waitFor();
  await openPanel(page, combo, L65.explainBank);
  const saved = async () => {
    const facts = await page.locator("dl.bank-facts").first().innerText();
    for (const figure of ["50,000.00", "58,027.34"])
      must(facts.includes(figure), `${tag} scene 83b: the statement facts do not carry ${figure}: ${facts}`);
    const text = await lines.innerText();
    for (const ref of ["BR-01", "BR-09"]) must(text.includes(ref), `${tag} scene 83b: the lines do not carry ${ref}`);
    await mustBeOnScreen(page, page.locator("h2#bank-detail"), `${tag} scene 83b statement title`);
  };
  await fitViewport(page, [lines], `${tag} scene 83b`);
  await saved();
  await shoot(page, combo, `83b-bank-statement-imported-${tag}`, { keepScroll: true, check: saved });
}

// Scene 84 (FG26-A, from a registered account): two import refusals. 84: closing 58,027.33 (balance_mismatch); 84b: closing restored and opening 49,999.99 (opening_mismatch). [Confirm import] stays disabled.
export async function bankImportErrors({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(bankUrl(combo, "s84", "import"));
  await fillStatement(page, { ...MARCH, closing: "58027.33" });
  // The page puts each field refusal right under its field (no "cannot import" heading, which is only for refusals outside a field); [Confirm import] stays disabled.
  const fieldError = (field) => page.locator(`#bank-${field}-error`);
  const balance = L65.balanceMismatch[lang];
  const opening = L65.openingMismatch[lang];
  const refused = async (field, message, otherField) => {
    const error = fieldError(field);
    const text = await error.innerText();
    must(text.includes(message), `${tag} scene 84: the refusal "${message}" is missing under ${field}: ${text}`);
    if (otherField)
      must(
        (await fieldError(otherField).count()) === 0,
        `${tag} scene 84: the other field ${otherField} shows a refusal too`,
      );
    must(
      await actionButton(page, combo, "confirmImport").isDisabled(),
      `${tag} scene 84: [Confirm import] is enabled on a refused preview`,
    );
    await mustBeOnScreen(page, error, `${tag} scene 84 ${field} refusal`);
    await mustBeOnScreen(page, page.locator(`#bank-${field}`), `${tag} scene 84 ${field} field`);
  };
  const preview = async (field, message, otherField, what) => {
    await actionButton(page, combo, "preview").click();
    await until(
      page,
      async () =>
        (!otherField || (await fieldError(otherField).count()) === 0) &&
        (await textOf(fieldError(field))).includes(message),
      `${what}: ${field} shows "${message}"`,
    );
  };
  await preview("closing", balance, "opening", `${tag} scene 84`);
  await fitViewport(page, [fieldError("closing"), page.locator("#bank-closing")], `${tag} scene 84`);
  await refused("closing", balance, "opening");
  await shoot(page, combo, `84-bank-import-balance-mismatch-${tag}`, {
    noBadge: noBadgeBecause("the import page"),
    keepScroll: true,
    check: () => refused("closing", balance, "opening"),
  });
  await page.locator("#bank-closing").fill(MARCH.closing);
  await page.locator("#bank-opening").fill("49999.99");
  // The changed opening also breaks opening + lines = closing, so the page shows the balance refusal under the closing as well as the opening refusal.
  await preview("opening", opening, null, `${tag} scene 84b`);
  // Both refusals are in the shot: fit and guard each under its field.
  const bothRefused = async () => {
    await refused("opening", opening, null);
    must((await textOf(fieldError("closing"))).includes(balance), `${tag} scene 84b: the closing refusal is missing`);
    await mustBeOnScreen(page, fieldError("closing"), `${tag} scene 84b closing refusal`);
    await mustBeOnScreen(page, page.locator("#bank-closing"), `${tag} scene 84b closing field`);
  };
  await fitViewport(
    page,
    [fieldError("opening"), page.locator("#bank-opening"), fieldError("closing"), page.locator("#bank-closing")],
    `${tag} scene 84b`,
  );
  await bothRefused();
  await shoot(page, combo, `84b-bank-import-opening-mismatch-${tag}`, {
    noBadge: noBadgeBecause("the import page"),
    keepScroll: true,
    check: bothRefused,
  });
}

// Scene 85 (FG26-B, from the imported March statement): [Auto-match] pairs five lines and leaves line 5 ambiguous (B7 and B8 both fit); 85b the candidate dialog with B7 (rent-03) chosen; 85c line 5 matched.
export async function bankMatching({ page, combo, tag }) {
  await bankDetail(page, combo, "s85");
  await autoMatch(page, combo);
  await lineStatus(page, "BR-05", L65.ambiguous, `${tag} scene 85`);
  await lineStatus(page, "BR-01", L65.matched, `${tag} scene 85`);
  const lines = page.locator("table.bank-lines");
  const paired = async () => {
    must(
      L65.ambiguous.test(await lineRow(page, "BR-05").first().innerText()),
      `${tag} scene 85: line 5 is not ambiguous`,
    );
    must(L65.matched.test(await lineRow(page, "BR-01").first().innerText()), `${tag} scene 85: line 1 is not matched`);
    await mustBeOnScreen(page, lines, `${tag} scene 85 lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 85`);
  await paired();
  await shoot(page, combo, `85-bank-auto-match-${tag}`, {
    noBadge: noBadgeBecause("the statement before ✦ is opened"),
    keepScroll: true,
    check: paired,
  });
  await lineButton(page, combo, "choose", 5).click();
  const dialog = matchDialog(page);
  await dialog.waitFor();
  await pickMemo(dialog, "rent-03");
  const chosen = async () => {
    await mustBeOnScreen(page, dialog.locator("h2#bank-match-title"), `${tag} scene 85b dialog title`);
    must(
      await dialog.locator("tr").filter({ hasText: "rent-03" }).first().getByRole("radio").isChecked(),
      `${tag} scene 85b: B7 (rent-03) is not chosen`,
    );
  };
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await chosen();
  await shoot(page, combo, `85b-bank-match-dialog-${tag}`, {
    noBadge: noBadgeBecause("the match dialog"),
    check: chosen,
  });
  await confirmMatch(page, combo, dialog);
  await lineStatus(page, "BR-05", L65.matched, `${tag} scene 85c`);
  await openPanel(page, combo, L65.explainBank);
  const matched = async () => {
    must(L65.matched.test(await lineRow(page, "BR-05").first().innerText()), `${tag} scene 85c: line 5 is not matched`);
    await mustBeOnScreen(page, lines, `${tag} scene 85c lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 85c`);
  await matched();
  await shoot(page, combo, `85c-bank-matched-${tag}`, { keepScroll: true, check: matched });
}

// Scene 86 (FG26-C, from auto-matched with line 5 on B7): line 6 the bank fee against 5000, line 7 the interest against 4000, line 8 corrected against B9 (p-r3, one cent away) with 4000. Then B_end 57,777.34, T_out 350.00, T_ahead 600.00, difference 0.00.
export async function bankAdjustments({ page, combo, tag }) {
  await bankDetail(page, combo, "s86");
  const draftShot = (name, what) => async (dialog) => {
    const draft = dialog.locator("h3#bank-draft");
    const shown = async () => {
      await mustBeOnScreen(page, draft, `${tag} ${what} draft`);
      must(/BANK:/u.test(await draft.innerText()), `${tag} ${what}: the draft heading has no BANK: source reference`);
    };
    await shown();
    await shoot(page, combo, `${name}-${tag}`, { noBadge: noBadgeBecause("the posting dialog"), check: shown });
  };
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), {
    kind: "fee",
    counter: "5000",
    previewed: draftShot("86-bank-adjust-preview", "scene 86 fee"),
  });
  await postLine(page, combo, lineButton(page, combo, "adjust", 7), { kind: "interest", counter: "4000" });
  await postLine(page, combo, lineButton(page, combo, "correct", 8), {
    pick: "p-r3",
    counter: "4000",
    previewed: draftShot("86b-bank-correct-preview", "scene 86b correction"),
  });
  const facts = await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 86`);
  await page.getByText(L65.canComplete).first().waitFor();
  await openPanel(page, combo, L65.explainBank);
  const reconciled = async () => {
    await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 86c`);
    await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 86c reconciliation title`);
  };
  await fitViewport(page, [facts], `${tag} scene 86c`);
  await reconciled();
  log.push({ step: `${tag} scene 86 reconciliation`, facts: await facts.innerText() });
  await shoot(page, combo, `86c-bank-reconciled-${tag}`, { keepScroll: true, check: reconciled });
}

// Scene 87 (FG26-D, from the fully matched March): complete March; import April, [Auto-match] (line 1 on B5), lines 2 and 3 by hand on B6 (p-p2) and B8 (rent-04) with the cross-period tick; April 58,377.34 / 0.00 / 0.00 / 0.00; complete April; [Reopen] with a reason (shot before confirming); confirm: the statement is open again.
export async function bankCompleteReopen({ page, combo, tag }) {
  const lang = combo.lang;
  await bankDetail(page, combo, "s87");
  await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 87 March`);
  await page.getByText(L65.canComplete).first().waitFor();
  await actionButton(page, combo, "complete").click();
  await actionButton(page, combo, "reopen").waitFor();
  const lines = page.locator("table.bank-lines");
  const completedMarch = async () => {
    await actionButton(page, combo, "reopen").waitFor();
    must(
      (await actionButton(page, combo, "complete").count()) === 0,
      `${tag} scene 87: a completed statement still offers [Complete reconciliation]`,
    );
    await mustBeOnScreen(page, lines, `${tag} scene 87 lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 87`);
  await completedMarch();
  await shoot(page, combo, `87-bank-march-completed-${tag}`, {
    noBadge: noBadgeBecause("the statement before ✦ is opened"),
    keepScroll: true,
    check: completedMarch,
  });
  await page.goto(bankUrl(combo, "s87", "import"));
  await importStatement(page, combo, APRIL, `${tag} scene 87 April`);
  await autoMatch(page, combo);
  await lineStatus(page, "BR-10", L65.matched, `${tag} scene 87 April`);
  await matchLine(page, combo, 2, "p-p2", true);
  await matchLine(page, combo, 3, "rent-04", true);
  const facts = await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87 April`);
  await page.getByText(L65.canComplete).first().waitFor();
  await actionButton(page, combo, "complete").click();
  await actionButton(page, combo, "reopen").waitFor();
  const completedApril = async () => {
    await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87b`);
    await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 87b reconciliation title`);
  };
  await fitViewport(page, [facts, actionButton(page, combo, "reopen")], `${tag} scene 87b`);
  await completedApril();
  await shoot(page, combo, `87b-bank-april-completed-${tag}`, {
    noBadge: noBadgeBecause("the statement before ✦ is opened"),
    keepScroll: true,
    check: completedApril,
  });
  await actionButton(page, combo, "reopen").click();
  const reason = page.getByLabel(L65.reopenReason[lang]);
  await reason.fill(
    lang === "zh" ? "对账单录入有误，需要重新核对" : "The statement was entered wrongly and must be checked again",
  );
  const confirm = actionButton(page, combo, "reopenConfirm");
  const asking = async () => {
    await mustBeOnScreen(page, reason, `${tag} scene 87c reason field`);
    must(!(await confirm.isDisabled()), `${tag} scene 87c: [Confirm reopening] is disabled with a reason`);
  };
  await fitViewport(page, [reason, confirm], `${tag} scene 87c`);
  await asking();
  await shoot(page, combo, `87c-bank-reopen-reason-${tag}`, {
    noBadge: noBadgeBecause("the reopen form"),
    keepScroll: true,
    check: asking,
  });
  await confirm.click();
  await actionButton(page, combo, "complete").waitFor();
  await openPanel(page, combo, L65.explainBank);
  const reopened = async () => {
    must(
      (await actionButton(page, combo, "reopen").count()) === 0,
      `${tag} scene 87d: the statement still offers [Reopen]`,
    );
    await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87d`);
  };
  await fitViewport(page, [facts, actionButton(page, combo, "complete")], `${tag} scene 87d`);
  await reopened();
  await shoot(page, combo, `87d-bank-april-reopened-${tag}`, { keepScroll: true, check: reopened });
}

// Scene 88 (FG26-C/D, from a matched statement with no fee posted): line 6's fee adjustment is previewed and closed without approval, then [Complete reconciliation] is refused ("Lines 6 have no valid match"); then line 6's fee is approved and posted, and 88b the reversal dialog of that fee adjustment on the still-open statement is previewed (draft source reference ...:6:rev), not approved: a preview, so no posted balances are asserted.
export async function bankRefusalReverse({ page, combo, tag }) {
  await bankDetail(page, combo, "s88");
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), { kind: "fee", counter: "5000", approve: false });
  await actionButton(page, combo, "complete").click();
  const refusal = page.getByRole("alert").filter({ hasText: /第 6 行没有有效匹配|Lines? 6 have no valid match/u });
  await refusal.first().waitFor();
  const refused = async () => {
    await mustBeOnScreen(page, refusal, `${tag} scene 88 refusal`);
    must(
      (await actionButton(page, combo, "reopen").count()) === 0,
      `${tag} scene 88: the refused statement shows [Reopen]`,
    );
  };
  await fitViewport(page, [refusal.first(), page.locator("table.bank-lines")], `${tag} scene 88`);
  await refused();
  log.push({ step: `${tag} scene 88 refusal`, alert: await refusal.first().innerText() });
  await shoot(page, combo, `88-bank-complete-refused-${tag}`, {
    noBadge: noBadgeBecause("the statement before ✦ is opened"),
    keepScroll: true,
    check: refused,
  });
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), { kind: "fee", counter: "5000" });
  await lineButton(page, combo, "reverse", 6).waitFor();
  await lineButton(page, combo, "reverse", 6).click();
  const dialog = reverseDialog(page);
  await dialog.waitFor();
  await actionButton(dialog, combo, "preview").click();
  const draft = dialog.locator("h3#bank-draft").filter({ hasText: /:6:rev/u });
  await draft.first().waitFor();
  const previewed = async () => {
    await mustBeOnScreen(page, draft.first(), `${tag} scene 88b reversal draft`);
    must(!(await dialog.isHidden()), `${tag} scene 88b: the reversal dialog is not open`);
  };
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await previewed();
  log.push({ step: `${tag} scene 88b reversal draft`, draft: await draft.first().innerText() });
  await shoot(page, combo, `88b-bank-reverse-preview-${tag}`, {
    noBadge: noBadgeBecause("the reversal dialog"),
    check: previewed,
  });
  await actionButton(dialog, combo, "close").click();
  await dialog.waitFor({ state: "hidden" });
}

// Scene 89 (FG26-C, ✦ bankStatement on the matched March statement): the answer quotes B_end 57,777.34, T_out 350.00, T_ahead 600.00 and carries no account name, period or line description.
export async function bankInterpret({ page, combo, tag }) {
  await bankDetail(page, combo, "s89");
  await askInterpretation(page, combo, L65.explainBank);
  const facts = await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 89`);
  await fitViewport(page, [facts], `${tag} scene 89`);
  await shootInterpretation(page, combo, `89-bank-interpret-${tag}`, {
    anchor: async () => {
      await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 89 anchor`);
      await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 89 reconciliation title`);
    },
    checkAnswer: (answer) => {
      for (const figure of ["57777.34", "350.00", "600.00"])
        must(plain(figure).test(answer), `${tag} scene 89 answer does not quote ${figure}: ${answer}`);
    },
    withheld: [
      "Demo bank",
      "2026-03",
      "Customer receipt",
      "Supplier payment",
      "Supplier invoice",
      "Office rent",
      "Bank fee",
      "Interest",
    ],
  });
}

// Scene 89b (FG26-C): a voided statement offers no ✦, no [Complete reconciliation] and no [Reopen].
export async function bankVoided({ page, combo, tag }) {
  await bankDetail(page, combo, "s89v");
  const bare = async () => {
    for (const [what, count] of [
      ["✦", await page.getByRole("button", { name: new RegExp(L65.explainBank[combo.lang], "u") }).count()],
      ["[Complete reconciliation]", await actionButton(page, combo, "complete").count()],
      ["[Reopen]", await actionButton(page, combo, "reopen").count()],
    ])
      must(count === 0, `${tag} scene 89b: a voided statement offers ${what}`);
    await mustBeOnScreen(page, page.locator("h2#bank-detail"), `${tag} scene 89b statement title`);
  };
  await bare();
  await shoot(page, combo, `89b-bank-voided-${tag}`, { noBadge: noBadgeBecause("a voided statement"), check: bare });
}
