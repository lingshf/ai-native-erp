import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { must, mustBeOnScreen, money, plain, resultFigures, until } from "./checks.mjs";
import { HEIGHT, WIDTH, log } from "./config.mjs";
import { L, L73, both } from "./labels.mjs";
import { generate, openSample } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { shoot } from "./shots.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";

// ---- v0.49.0 scenes 121-124: MA-29 funding need forecast (FAMA-70, D1278), UI-18 step 8 (D1277), the signed-field hints (D1280) and the two-row app bar (D1279, D1281). Ids, labels and classes come from packages/web/src/{funding-need-forecast,bank,accounting-policy-change,app}; proven only by the gate-2 real-browser run (D1036 ①). ----
const FNF_ROUTE = /^#\/management\/funding-need-forecast(\?|$)/u;
const APC_ROUTE = /^#\/accounting-policy-change(\?|$)/u;
const EXPLAIN_FNF = both("解读资金需要量预测", "Interpret the funding need forecast");

const fnfResults = (page) => page.locator(".fnf-results-body");

// Scene 121 (MA-29): sample S0 10,000,000.00, S1 12,000,000.00: ΔS 2,000,000.00, ΔA 1,200,000.00, ΔL 400,000.00, N 800,000.00, financial assets 100,000.00, retained earnings 360,000.00, external funding 340,000.00. 121b: S1 becomes 11,000,000.00 (ΔS 1,000,000.00), with the stale hint beside the old answer. 121c: S1 above twice S0 leaves no result and blocks ✦.
export async function ma29FundingNeedForecast(args) {
  const { page } = args;
  await calculatorInterpret(args, {
    id: "MA-29",
    figure: money("340,000.00"),
    explain: EXPLAIN_FNF,
    name: "121-ma29-funding-need-forecast",
    route: FNF_ROUTE,
    answerFigure: [plain("800000.00"), plain("360000.00"), plain("340000.00")],
    anchor: () => fnfResults(page),
    also: resultFigures(fnfResults, "MA-29 result", [
      "2,000,000.00",
      "1,200,000.00",
      "400,000.00",
      "800,000.00",
      "100,000.00",
      "360,000.00",
      "340,000.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-29",
    field: "#fnf-forecastSales",
    value: "11000000.00",
    part: fnfResults(args.page),
    region: fnfResults(args.page),
    name: "121b-ma29-funding-need-forecast-stale",
    after: ["1,000,000.00"],
  });
}

export const ma29Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-29",
    route: FNF_ROUTE,
    field: "#fnf-forecastSales",
    value: "25000000.00",
    explain: EXPLAIN_FNF,
    noteSelector: "section.fnf-results > p.fnf-note:first-of-type",
    name: "121c-ma29-out-of-scope-blocked",
  });

// Scene 122 (UI-18 step 8): FA-6 bank reconciliation with a balance emptied. ✦ is aria-disabled but stays in the Tab order; Enter opens nothing and its description is the visible reason.
export async function ui18Step8BankBlocked(args) {
  const { page, combo, tag } = args;
  await uiBlocked(args, {
    id: "FA-6",
    route: /^#\/bank-reconciliation(\?|$)/u,
    field: "section.bank-reconciliation-inputs input >> nth=0",
    explain: L.explain6Bank,
    noteId: "bank-reconciliation-blocked",
    name: "122-ui18-bank-reconciliation-blocked",
  });
  const opener = page.getByRole("button", { name: new RegExp(L.explain6Bank[combo.lang], "u") }).first();
  await opener.focus();
  await page.keyboard.press("Enter");
  must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} FA-6 Enter on a blocked ✦ opened a panel`);
  must(
    (await opener.getAttribute("aria-disabled")) === "true",
    `${tag} FA-6 the blocked ✦ lost aria-disabled after Enter`,
  );
  log.push({ step: `${tag} FA-6 enter on blocked`, panel: false });
}

// Scene 123 (D1280): FA-36 with the first input emptied names the missing field; with a malformed value it names the flagged one. The quoted name is the field's own label.
export async function fieldHint123({ page, combo, tag }) {
  const id = "FA-36";
  const field = "#apc-earlierDifference";
  const quoted = both(/还缺“(.+)”，填完全部输入即显示结果。/u, /“(.+)” is missing; fill in every input to see the result\./u);
  const fixing = both(/先修正“(.+)”。/u, /Fix “(.+)” first\./u);
  const note = page.locator("section.apc-results > p.apc-note:first-of-type");
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, APC_ROUTE);
  const label = (await page.locator(`label[for="${field.slice(1)}"]`).innerText()).replace(/\s+/gu, " ").trim();
  for (const [name, value, pattern] of [
    ["123-fa36-missing-field-hint", "", quoted],
    ["123b-fa36-flagged-field-hint", "12abc", fixing],
  ]) {
    await page.locator(field).fill(value);
    await until(page, async () => pattern[combo.lang].test(await note.innerText().catch(() => "")), `${tag} ${id} hint for "${value}"`);
    const shown = async () => {
      await mustBeOnScreen(page, note, `${tag} ${id} hint`);
      const name = pattern[combo.lang].exec((await note.innerText()).replace(/\s+/gu, " "))?.[1] ?? "";
      must(label.startsWith(name) && name !== "", `${tag} ${id} the hint names "${name}", the field label is "${label}"`);
    };
    await shown();
    log.push({ step: `${tag} ${id} hint`, value, text: (await note.innerText()).replace(/\s+/gu, " ").trim() });
    await shoot(page, combo, `${name}-${tag}`, {
      noBadge: "the ✦ is blocked, its panel and badge are closed",
      keepScroll: true,
      check: shown,
    });
  }
}

// Scene 124 (D1279, D1281): the app bar is two rows (96 px) up to 679 px, one row (48 px) from 680 px; the sidebar and the ✦ panel start below it. Supersedes the 390 px expectations of scene 120b (still asserted there: no horizontal overflow).
export async function appbar124TwoRows({ page, combo, tag }) {
  await generate(page, combo);
  const bar = page.locator(".appbar");
  const barHeight = async () => Math.round((await bar.boundingBox()).height);
  for (const [name, width, height, rows] of [
    ["124-appbar-two-rows-390", 390, 844, 96],
    ["124b-appbar-two-rows-679", 679, 844, 96],
    ["124c-appbar-one-row-680", 680, 844, 48],
  ]) {
    await page.setViewportSize({ width, height });
    const fits = async () => {
      const bar96 = await barHeight();
      must(Math.abs(bar96 - rows) <= 1, `${tag} app bar at ${width} px is ${bar96} px high, not ${rows}`);
      const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      must(scroll <= inner, `${tag} ${width} px page overflows horizontally: ${scroll} > ${inner}`);
      await mustBeOnScreen(page, page.getByLabel(L.teachingSwitch[combo.lang]), `${tag} ${width} px teaching switch`);
    };
    await fits();
    log.push({ step: `${tag} app bar ${width}`, height: await barHeight() });
    await shoot(page, combo, `${name}-${tag}`, { width, badgeOptional: true, check: fits });
  }
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
}
