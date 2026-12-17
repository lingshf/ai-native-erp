import { base, log, seeded } from "./config.mjs";
import { fitViewport, must, mustBeOnScreen, revealBottom, rowCount, textOf, until } from "./checks.mjs";
import { L, L66 } from "./labels.mjs";
import { askInterpretation, hashOf, noBadgeBecause, shoot, shootInterpretation } from "./shots.mjs";

const ACCRUAL_DETAIL_ROUTE = /^#\/deferral-schedules\/accruals\/(?!new)[^/?]+/u;

const accrualCompany = (combo, what) => {
  const company = seeded.accrualCompanies?.[combo.lang]?.[what];
  must(company, `${what}: the seed ids have no accrual company for ${combo.lang} (run seed-s66.mjs)`);
  return company;
};

const accrualUrl = (combo, what, tail = "") =>
  `${base}/#/deferral-schedules/accruals${tail}?${new URLSearchParams({ company: accrualCompany(combo, what) })}`;

const accrualFacts = (page) => page.locator("dl.deferral-facts").first();

async function fillAccrual(page, combo, { name, basis, amount, period }) {
  await page.getByRole("radio", { name: L66.kindExpense[combo.lang] }).click();
  for (const [field, value] of [
    ["name", name],
    ["basis", basis],
    ["amount", amount],
    ["period", period],
    ["balanceAccount", "2241"],
    ["plAccount", "6610"],
  ])
    await page.locator(`#accrual-${field}`).fill(value);
}

/** Previews the filled form and returns the preview block (its section is named like the button). */
async function previewAccrual(page, combo, what) {
  await page.getByRole("button", { name: L66.preview[combo.lang], exact: true }).click();
  const block = page.locator(`section[aria-label="${L66.preview[combo.lang]}"]`);
  await block.waitFor();
  await until(
    page,
    async () => (await textOf(block)).includes("1,200.00"),
    `${what}: the accrual preview shows 1,200.00`,
  );
  return block;
}

/** Confirms the preview and waits for the new accrual's detail page; returns the accrual id from the address. */
async function confirmAccrual(page, combo, block, what) {
  await block.getByRole("button", { name: L66.confirm[combo.lang], exact: true }).click();
  await until(
    page,
    async () => ACCRUAL_DETAIL_ROUTE.test(await hashOf(page)),
    `${what}: the confirm opened the accrual detail`,
  );
  await page.locator("h2#accrual-detail").waitFor();
  return (await hashOf(page)).match(/accruals\/([^/?]+)/u)[1];
}

// Scene 90 (FG32-B paired path): expense 1,200.00 for 2026-01 with February open: the preview shows the accrual journal (2026-01-31), the reversal journal (2026-02-01) and, in teaching mode, the two-period impact; the confirm lands on the detail, already reversed.
export async function accrualPaired({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(accrualUrl(combo, "paired", "/new"));
  await page.locator("h2#accrual-new").waitFor();
  await fillAccrual(page, combo, {
    name: "1月电费 / January electricity",
    basis: "Meter reading, invoice not yet received",
    amount: "1200.00",
    period: "2026-01",
  });
  const block = await previewAccrual(page, combo, `${tag} scene 90`);
  const previewed = async () => {
    const text = await textOf(block);
    for (const figure of ["1,200.00", "2026-01-31", "2026-02-01", L66.impact[lang]])
      must(text.includes(figure), `${tag} scene 90: the preview lacks ${figure}: ${text}`);
    await mustBeOnScreen(page, block, `${tag} scene 90 preview block`);
  };
  await fitViewport(page, [block], `${tag} scene 90`);
  await previewed();
  await shoot(page, combo, `90-accrual-paired-preview-${tag}`, {
    noBadge: noBadgeBecause("the accrual form"),
    keepScroll: true,
    check: previewed,
  });
  await confirmAccrual(page, combo, block, `${tag} scene 90`);
  const settled = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.reversed[lang], "1,200.00", "2026-01-31", "2026-02-01"])
      must(facts.includes(figure), `${tag} scene 90b: the facts lack ${figure}: ${facts}`);
    must(
      (await textOf(page.locator("section[aria-labelledby=accrual-detail]"))).includes(L66.reversalSource[lang]),
      `${tag} scene 90b: no reversal source line`,
    );
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 90b accrual title`);
  };
  await settled();
  await shoot(page, combo, `90b-accrual-paired-detail-${tag}`, {
    noBadge: noBadgeBecause("the accrual detail"),
    check: settled,
  });
}

const accrualList = (page) => page.locator("section[aria-labelledby=accrual-list]");

const accrualDetail = (page) => page.locator("section[aria-labelledby=accrual-detail]");

// 91: the December electricity accrual; its preview says the reversal waits for 2027-01-01.
async function yearEndPreview({ page, combo, tag }) {
  await page.goto(accrualUrl(combo, "yearEnd", "/new"));
  await page.locator("h2#accrual-new").waitFor();
  await fillAccrual(page, combo, {
    name: "12月电费 / December electricity",
    basis: "Meter reading, invoice not yet received",
    amount: "1200.00",
    period: "2026-12",
  });
  const block = await previewAccrual(page, combo, `${tag} scene 91`);
  const waiting = async () => {
    const text = await textOf(block);
    must(
      text.includes(L66.later(combo.lang, "2027-01-01")),
      `${tag} scene 91: the preview does not say the reversal waits for 2027-01-01: ${text}`,
    );
    must(text.includes("2026-12-31"), `${tag} scene 91: the preview lacks the accrual date 2026-12-31`);
    await mustBeOnScreen(page, block, `${tag} scene 91 preview block`);
  };
  await fitViewport(page, [block], `${tag} scene 91`);
  await waiting();
  await shoot(page, combo, `91-accrual-year-end-preview-${tag}`, {
    noBadge: noBadgeBecause("the accrual form"),
    keepScroll: true,
    check: waiting,
  });
  return confirmAccrual(page, combo, block, `${tag} scene 91`);
}

// 91b and 91c: the accrual is pending in its detail and counted in the list.
async function yearEndPending({ page, combo, tag }) {
  const lang = combo.lang;
  const pendingDetail = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.pending[lang], "2026-12-31"])
      must(facts.includes(figure), `${tag} scene 91b: the facts lack ${figure}: ${facts}`);
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 91b accrual title`);
  };
  await pendingDetail();
  await shoot(page, combo, `91b-accrual-pending-detail-${tag}`, {
    noBadge: noBadgeBecause("the accrual detail"),
    check: pendingDetail,
  });
  await page.goto(accrualUrl(combo, "yearEnd"));
  const oneListed = async () => (await textOf(accrualList(page))).includes(L66.pendingCount(lang, 1));
  const listed = async () => {
    must(await oneListed(), `${tag} scene 91c: the list does not say ${L66.pendingCount(lang, 1)}`);
    await mustBeOnScreen(page, page.locator("h2#accrual-list"), `${tag} scene 91c list title`);
  };
  await until(page, oneListed, `${tag} scene 91c the list shows one pending accrual`);
  await listed();
  await shoot(page, combo, `91c-accrual-list-pending-${tag}`, {
    noBadge: noBadgeBecause("the accrual list"),
    check: listed,
  });
}

// 91d and 91e's first half: 2026-12 closes (not blocked) and the next period opens.
async function yearEndCloseAndOpenNext({ page, combo, tag }, company) {
  const lang = combo.lang;
  await page.goto(`${base}/#/period-close?${new URLSearchParams({ company, month: "2026-12" })}`);
  await page.getByRole("button", { name: L66.closePreview[lang], exact: true }).click();
  const confirmClose = page.getByRole("button", { name: L66.closeConfirm[lang], exact: true });
  await until(
    page,
    async () => await confirmClose.isEnabled(),
    `${tag} scene 91d: [Confirm close] enables (the pending accrual's reversal date lies in 2027-01, so 2026-12 is not blocked)`,
  );
  const unblocked = async () => {
    must(
      (await page.getByRole("alert").filter({ hasText: L66.blockTitle[lang] }).count()) === 0,
      `${tag} scene 91d: the close is blocked by an accrual`,
    );
    must(await confirmClose.isEnabled(), `${tag} scene 91d: [Confirm close] is disabled`);
    await mustBeOnScreen(page, confirmClose, `${tag} scene 91d [Confirm close]`);
  };
  await unblocked();
  await shoot(page, combo, `91d-close-december-${tag}`, {
    noBadge: noBadgeBecause("the period close page"),
    check: unblocked,
  });
  await confirmClose.click();
  const next = page.getByRole("button", { name: L66.openNext[lang], exact: true });
  await until(
    page,
    async () =>
      (await textOf(page.locator(".bar span").last())).includes(L66.closedStatus[lang]) && (await next.isEnabled()),
    `${tag} scene 91d: 2026-12 closed and [Open next period] enabled`,
  );
  await next.click();
  // The app navigates to the opened month only after the open-next POST and forgetCompanyBooks resolve (close-commands.ts); a goto before that is overridden by it.
  await until(
    page,
    async () => (await hashOf(page)).includes("month=2027-01"),
    `${tag} scene 91e: the page followed [Open next period] to 2027-01`,
  );
}

// 91e: opening 2027-01 reversed the accrual automatically.
async function yearEndReversed({ page, combo, tag }, company, id) {
  const lang = combo.lang;
  const status = () =>
    page.evaluate(
      async (path) => (await (await fetch(path)).json()).status,
      `/api/v1/companies/${encodeURIComponent(company)}/accruals/${id}`,
    );
  await until(
    page,
    async () => (await status()) === "reversed",
    `${tag} scene 91e: opening 2027-01 reversed the accrual automatically`,
  );
  await page.goto(`${base}/#/deferral-schedules/accruals/${id}?${new URLSearchParams({ company })}`);
  await page.locator("h2#accrual-detail").waitFor();
  const reversed = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.reversed[lang], "2026-12-31", "2027-01-01"])
      must(facts.includes(figure), `${tag} scene 91e: the facts lack ${figure}: ${facts}`);
    must(
      (await textOf(accrualDetail(page))).includes(L66.reversalSource[lang]),
      `${tag} scene 91e: no reversal source line`,
    );
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 91e accrual title`);
  };
  await until(
    page,
    async () => (await textOf(accrualFacts(page))).includes("2027-01-01"),
    `${tag} scene 91e the detail shows the reversal dated 2027-01-01`,
  );
  await reversed();
  await shoot(page, combo, `91e-accrual-auto-reversed-${tag}`, {
    noBadge: noBadgeBecause("the accrual detail"),
    check: reversed,
  });
}

// Scene 91 (FG32-B year end, the supported flow): accrual for 2026-12 (the reversal date 2027-01-01 waits for the period) -> "awaiting reversal" in the detail and the list -> close 2026-12 (not blocked) -> open the next period -> the reversal is generated and the accrual is "Reversed".
export async function accrualYearEnd(args) {
  const company = accrualCompany(args.combo, "yearEnd");
  const id = await yearEndPreview(args);
  await yearEndPending(args);
  await yearEndCloseAndOpenNext(args, company);
  await yearEndReversed(args, company, id);
}
// Scene 92 (FG32-B §5 case 5c): the April accrual of the close-block company is pending (May frozen); closing 2026-05 lists it with its reversal date and keeps [Confirm close] off.
export async function accrualCloseBlock({ page, combo, tag }) {
  const lang = combo.lang;
  const company = accrualCompany(combo, "closeBlock");
  await page.goto(`${base}/#/period-close?${new URLSearchParams({ company, month: "2026-05" })}`);
  await page.getByRole("button", { name: L66.closePreview[lang], exact: true }).click();
  const alert = page.getByRole("alert").filter({ hasText: L66.blockTitle[lang] });
  await alert.waitFor();
  // Gate 2 run 8: the block list sits at y 929-1023, below the 900 px viewport; size the viewport to it and the disabled button (scene-local, like scene 71b).
  // Gate 2 run 9: the page above the list grew after the first measure (the viewport came out 946 px, the list still at y 929), so fit until the layout settles once the list text has rendered.
  await page.waitForFunction(() => document.body.innerText.includes("2026-05-01"));
  const confirmClose = page.getByRole("button", { name: L66.closeConfirm[lang], exact: true });
  // The checklist is lazy and fetches on its own; its terminal DOM is the list or the empty note (the error alert is not accepted).
  await page
    .locator(".close-checklist .close-checklist-list, .close-checklist .close-checklist-empty")
    .first()
    .waitFor({ state: "visible" });
  // The lazy checklist above the alert has now settled; keep the geometry check: fit until the lowest bottom is the same on two successive measures (at most 12 rounds, 250 ms apart).
  let previous = -1;
  let stable = 0;
  for (let round = 0; round < 12 && stable < 2; round += 1) {
    await fitViewport(page, [alert, confirmClose], `${tag} scene 92`);
    await page.waitForTimeout(250);
    let bottom = 0;
    for (const part of [alert, confirmClose]) {
      const box = await part.boundingBox();
      must(box !== null, `${tag} scene 92: a scene part has no box`);
      bottom = Math.max(bottom, Math.ceil(box.y + box.height));
    }
    stable = bottom === previous ? stable + 1 : 0;
    previous = bottom;
  }
  must(stable >= 2, `${tag} scene 92: the page layout did not settle`);
  const blocked = async () => {
    const text = await textOf(alert);
    for (const figure of ["2026-04", "2026-05-01"])
      must(text.includes(figure), `${tag} scene 92: the block list lacks ${figure}: ${text}`);
    must(
      await page.getByRole("button", { name: L66.closeConfirm[lang], exact: true }).isDisabled(),
      `${tag} scene 92: [Confirm close] is enabled while an accrual is pending`,
    );
    await mustBeOnScreen(page, alert, `${tag} scene 92 block list`);
  };
  await blocked();
  await shoot(page, combo, `92-close-blocked-by-accrual-${tag}`, {
    noBadge: noBadgeBecause("the period close page"),
    check: blocked,
  });
}

// Scene 93 (FG32-A ✦ deferralSchedule): "✦ Interpret this schedule" on the schedule detail. The scope's exact answer text is not asserted (the whitelist is in the task book §10); the answer must exist and carry no company or account identifier.
export async function scheduleInterpret({ page, combo, tag }) {
  const company = accrualCompany(combo, "ai");
  const id = seeded.accrualIds?.[combo.lang]?.schedule;
  must(id, `${tag} scene 93: the seed ids have no schedule id`);
  await page.goto(`${base}/#/deferral-schedules/${id}?${new URLSearchParams({ company })}`);
  await askInterpretation(page, combo, L66.explainSchedule);
  await shootInterpretation(page, combo, `93-schedule-interpret-${tag}`, {
    anchor: async () => {
      const title = page.locator("h2#deferral-detail");
      await mustBeOnScreen(page, title, `${tag} scene 93 schedule title`);
      must(
        (await textOf(title)).includes("年度保险 / Annual insurance"),
        `${tag} scene 93: the page is not the seeded schedule: ${await textOf(title)}`,
      );
      const facts = page.locator("dl.deferral-facts");
      await mustBeOnScreen(page, facts, `${tag} scene 93 schedule facts`);
      for (const figure of ["12,000.00", "2026-01-01", "2026-12-31"])
        must((await textOf(facts)).includes(figure), `${tag} scene 93: the schedule facts lack ${figure}`);
    },
    checkAnswer: (answer) => must(answer.trim().length > 0, `${tag} scene 93: the ✦ answer is empty`),
    withheld: [company, "1123", "6602"],
  });
}

// Scene 94 (✦ journalEntry on the accrual journal): the posted accrual voucher opened by id; the answer's line count equals the rows of the journal's own table (as scene 22).
export async function accrualJournalInterpret({ page, combo, tag }) {
  const company = accrualCompany(combo, "ai");
  const entry = seeded.accrualIds?.[combo.lang]?.accrualEntry;
  must(entry, `${tag} scene 94: the seed ids have no accrual journal id`);
  await page.goto(`${base}/#/journals?${new URLSearchParams({ company, id: entry })}`);
  const rows = ".jv-detail .jv-rows tbody tr";
  await page.locator(rows).first().waitFor();
  const lineCount = await rowCount(page, rows);
  await askInterpretation(page, combo, L.interpret);
  await revealBottom(page, page.locator(".jv-detail"));
  await shootInterpretation(page, combo, `94-accrual-journal-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.locator(".jv-detail h3"), `${tag} scene 94 journal heading`);
      const table = page.locator(".jv-detail .jv-rows");
      await mustBeOnScreen(page, table, `${tag} scene 94 journal line table`);
      for (const figure of ["1,200.00", "2241", "6610"])
        must((await table.innerText()).includes(figure), `${tag} scene 94: the accrual journal lines lack ${figure}`);
    },
    checkAnswer: (answer) => {
      const quoted =
        combo.lang === "zh" ? new RegExp(`${lineCount} 行分录`, "u") : new RegExp(`records ${lineCount} lines`, "u");
      must(
        quoted.test(answer),
        `${tag} scene 94: the answer does not quote the ${lineCount} lines of the table: ${answer}`,
      );
    },
  });
}

// Scene 95 (fallback): the accrual detail has no ✦ of its own; the app bar's Ask AI opens the panel, and the page offers no interpret button.
export async function accrualAskAi({ page, combo, tag }) {
  const id = seeded.accrualIds?.[combo.lang]?.accrual;
  must(id, `${tag} scene 95: the seed ids have no accrual id`);
  await page.goto(
    `${base}/#/deferral-schedules/accruals/${id}?${new URLSearchParams({ company: accrualCompany(combo, "ai") })}`,
  );
  await page.locator("h2#accrual-detail").waitFor();
  const noInterpret = async () =>
    must(
      (await page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).count()) === 0,
      `${tag} scene 95: the accrual page offers an interpret button`,
    );
  const bare = async () => {
    await noInterpret();
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 95 accrual title`);
  };
  await bare();
  log.push({ step: `${tag} accrual ✦`, note: "no accrual-specific ✦ scope; the app-bar Ask AI is the entry" });
  await page
    .getByRole("button", { name: new RegExp(L.askAi[combo.lang], "u") })
    .first()
    .click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  // Gate 2 run 10: the ✦ panel is a modal dialog that covers the accrual title, so the shot checks the dialog, not the title.
  const opened = async () => {
    await noInterpret();
    await mustBeOnScreen(page, page.locator("dialog.ai-command"), `${tag} scene 95 ✦ panel`);
  };
  await opened();
  await shoot(page, combo, `95-accrual-ask-ai-${tag}`, { check: opened });
}

// Scene 96 (NAV-01c, D1199 §5): a sidebar search with no match offers "✦ Ask AI: <term>"; clicking it opens the ✦ panel with the term typed as the prompt. Selectors come from packages/web/src/app/nav-search.tsx and ai-command/command-bar.tsx; proven only at Gate 2.
const NO_MATCH = "zzqx";

export async function sidebarAskAi({ page, combo, tag }) {
  await page.goto(accrualUrl(combo, "ai"));
  await page.locator("h2#accrual-list").waitFor();
  const box = page.locator(".nav-search input");
  await mustBeOnScreen(page, box, `${tag} scene 96 sidebar search box`);
  await box.fill(NO_MATCH);
  const results = page.locator(".nav-results");
  await results.waitFor();
  const ask = page.getByRole("button", { name: new RegExp(`✦ ${L.askAi[combo.lang]}[：:]\\s*${NO_MATCH}`, "u") });
  const none = async () => {
    await mustBeOnScreen(page, results, `${tag} scene 96 search results`);
    const text = await textOf(results);
    must(
      /（0）|\(0\)/u.test(text) && /没有匹配的页面|No matching pages/u.test(text),
      `${tag} scene 96: the search does not show zero results: ${text}`,
    );
    await mustBeOnScreen(page, ask, `${tag} scene 96 ✦ Ask AI button`);
  };
  await none();
  await shoot(page, combo, `96a-sidebar-search-none-${tag}`, {
    noBadge: noBadgeBecause("the sidebar search before ✦ is opened"),
    check: none,
  });
  await ask.click();
  const dialog = page.locator("dialog.ai-command");
  await dialog.waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  const opened = async () => {
    must(await dialog.isVisible(), `${tag} scene 96: the ✦ panel is not open`);
    await mustBeOnScreen(page, dialog, `${tag} scene 96 ✦ panel`);
    const typed = await page.locator("dialog.ai-command .ai-command-prompt input").inputValue();
    must(typed === NO_MATCH, `${tag} scene 96: the panel prompt is "${typed}", not the searched term`);
  };
  await opened();
  await shoot(page, combo, `96-sidebar-ask-ai-panel-${tag}`, { check: opened });
}
