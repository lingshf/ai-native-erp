import { base, seeded } from "./config.mjs";
import { L } from "./labels.mjs";
import { sendInterpretation, shootInterpretation } from "./shots.mjs";
import { must, mustBeOnScreen, mustBlocked, revealTop } from "./checks.mjs";

// Scene 52 (AI-26): the seeded cash receipt on the events page; its detail has "✦ 解读这笔事件" beside the title and the privacy line. The answer quotes the amount 1000.00 and carries no withheld identifier.
export async function eventInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/events?company=DEFAULT`);
  const ref = seeded.eventRef;
  const row = page
    .getByRole("table", { name: L.eventsTable[combo.lang], exact: true })
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: ref, exact: true }) });
  await row.getByRole("button", { name: L.eventView[combo.lang], exact: true }).click();
  const detail = page
    .locator("section.jv-detail")
    .filter({ has: page.getByRole("heading", { name: new RegExp(`^${ref} · `, "u") }) });
  const opener = detail.getByRole("button", { name: `✦ ${L.eventOpen[combo.lang]}`, exact: true });
  const privacy = detail.getByText(L.privacy[combo.lang], { exact: true });
  await opener.waitFor();
  await privacy.waitFor();
  await opener.click();
  await sendInterpretation(page, combo);
  await revealTop(page, detail);
  await shootInterpretation(page, combo, `52-event-interpret-${tag}`, {
    withheld: [ref],
    anchor: async () => {
      await mustBeOnScreen(page, detail.locator("header").first(), `${tag} event detail header`);
      await mustBeOnScreen(page, opener, `${tag} event ✦ opener`);
      await mustBeOnScreen(page, privacy, `${tag} event privacy line`);
    },
    checkAnswer: (answer) =>
      must(
        /(?<![\d.,])1000\.00(?!\d)/u.test(answer),
        `${tag} event answer does not quote the amount 1000.00: ${answer}`,
      ),
  });
}

// Scene 53 (AI-28): the JPY spot rate of one day has two versions (seed-docs.mjs: 5.00 then 5.10 per 100). v1's ✦ is opened; v2's ✦ must then be blocked and v1's not. The answer quotes 100 JPY and both rates.
export async function fxRateInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/fx-rates?company=DEFAULT&type=spot&currency=${seeded.fxCurrency}`);
  const table = page.getByRole("table", { name: L.fxRatesTable[combo.lang], exact: true });
  await table.waitFor();
  const name = (version) => `✦ ${combo.lang === "zh" ? "解读" : "Explain"} ${seeded.fxFrom} v${version}`;
  const v1 = table.getByRole("button", { name: name(1), exact: true });
  const v2 = table.getByRole("button", { name: name(2), exact: true });
  const privacy = page.locator(".fx-interpret-privacy");
  await v1.waitFor();
  await privacy.waitFor();
  await mustBlocked(v1, false, `${tag} rate v1 before opening`);
  await mustBlocked(v2, false, `${tag} rate v2 before opening`);
  await v1.click();
  await sendInterpretation(page, combo);
  await revealTop(page, table);
  await shootInterpretation(page, combo, `53-fx-rate-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, privacy, `${tag} rate privacy line`);
      await mustBeOnScreen(
        page,
        table.getByRole("row").filter({ hasText: seeded.fxFrom }).first(),
        `${tag} rate version row`,
      );
      await mustBlocked(v1, false, `${tag} rate v1 (the open row)`);
      await mustBlocked(v2, true, `${tag} rate v2 (another row)`);
    },
    checkAnswer: (answer) => {
      for (const quoted of ["100 JPY", "5.00000000", "5.10000000"])
        must(answer.includes(quoted), `${tag} rate answer does not quote ${quoted}: ${answer}`);
    },
  });
}

// Scene 54 (AI-27): the chart of accounts of the teaching company; built-in account 1000 has "编辑" disabled but its ✦ enabled. After opening it, another row's ✦ is blocked.
export async function accountInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/accounts?company=DEFAULT`);
  const table = page.getByRole("table", { name: L.accountsTable[combo.lang], exact: true });
  await table.waitFor();
  const code = seeded.builtinAccount;
  const other = seeded.otherAccount;
  const rowOf = (account) =>
    table.getByRole("row").filter({ has: page.getByRole("cell", { name: account, exact: true }) });
  const opener = (account) =>
    rowOf(account).getByRole("button", {
      name: combo.lang === "zh" ? `解读科目 ${account}` : `Explain account ${account}`,
      exact: true,
    });
  const edit = rowOf(code).getByRole("button", { name: `${L.edit[combo.lang]} ${code}`, exact: true });
  const privacy = page.getByText(L.privacy[combo.lang], { exact: true }).first();
  await opener(code).waitFor();
  await privacy.waitFor();
  must(
    await edit.isDisabled(),
    `${tag} the built-in account ${code} has its edit button enabled in the teaching company`,
  );
  await mustBlocked(opener(code), false, `${tag} account ${code} ✦ before opening`);
  await opener(code).click();
  await sendInterpretation(page, combo);
  await revealTop(page, table);
  await shootInterpretation(page, combo, `54-account-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, privacy, `${tag} account privacy line`);
      await mustBeOnScreen(page, rowOf(code).first(), `${tag} account ${code} row`);
      must(await edit.isDisabled(), `${tag} the built-in account ${code} edit button is not disabled`);
      await mustBlocked(opener(code), false, `${tag} account ${code} ✦ (the open row)`);
      await mustBlocked(opener(other), true, `${tag} account ${other} ✦ (another row)`);
    },
    checkAnswer: (answer) => must(answer.includes(code), `${tag} account answer does not name ${code}: ${answer}`),
  });
}

// Scene 56 (AI-29): the dimensions page lists the two seeded dimensions (DEPT, COST), each row with its own ✦. After DEPT's panel is opened and answered, COST's ✦ is blocked and says "先收起当前解读"; DEPT's is not.
export async function dimensionInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/dimensions?company=DEFAULT`);
  const [first, second] = seeded.dimensions;
  const opener = (code) =>
    page.getByRole("button", { name: combo.lang === "zh" ? `解读 ${code}` : `Explain ${code}`, exact: true });
  await opener(first).waitFor();
  await opener(second).waitFor();
  await mustBlocked(opener(first), false, `${tag} ${first} ✦ before opening`);
  await mustBlocked(opener(second), false, `${tag} ${second} ✦ before opening`);
  await opener(first).click();
  await sendInterpretation(page, combo);
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: first, exact: true }) });
  await revealTop(page, row.first());
  await shootInterpretation(page, combo, `56-dimension-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, opener(first), `${tag} ${first} ✦ (the open row)`);
      await mustBeOnScreen(page, opener(second), `${tag} ${second} ✦ (another row)`);
      await mustBlocked(opener(first), false, `${tag} ${first} ✦ (the open row)`);
      await mustBlocked(opener(second), true, `${tag} ${second} ✦ (another row)`);
      const reason = await opener(second).getAttribute("title");
      must(
        reason === L.collapseFirst[combo.lang],
        `${tag} ${second} ✦ title is not the "collapse the open interpretation first" reason: ${reason}`,
      );
    },
    checkAnswer: (answer) => must(answer.includes(first), `${tag} dimension answer does not name ${first}: ${answer}`),
  });
}
