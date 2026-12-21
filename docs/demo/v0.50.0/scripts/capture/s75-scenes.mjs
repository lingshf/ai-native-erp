import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { must, mustBeOnScreen, money, plain, resultFigures, revealTop, until } from "./checks.mjs";
import { HEIGHT, WIDTH, log } from "./config.mjs";
import { both } from "./labels.mjs";
import { generate, openSample } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { shoot } from "./shots.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";

// ---- v0.50.0 scenes 125-129: MA-30 bond valuation (FAMA-71, D1285), MA-31 stock valuation (FAMA-72, D1290), the MA-29 reason and zero-offset sentences (D1288), the menu and site icons (UI-23a, UI-23b, D1292, D1293) and the signed-field keyboard (D1289). Ids, labels and classes come from packages/web/src/{bond-valuation,stock-valuation,funding-need-forecast,app,earnings}; proven only by the gate-2 real-browser run (D1036 ①). ----
const BOND_ROUTE = /^#\/management\/bond-valuation(\?|$)/u;
const STOCK_ROUTE = /^#\/management\/stock-valuation(\?|$)/u;
const FNF_ROUTE = /^#\/management\/funding-need-forecast(\?|$)/u;
const EPS_ROUTE = /^#\/earnings-per-share(\?|$)/u;
const EXPLAIN_BOND = both("解读债券价值评估", "Interpret the bond valuation");
const EXPLAIN_STOCK = both("解读股票价值评估", "Interpret the stock valuation");

const bondResults = (page) => page.locator(".bv-results-body");
const stockResults = (page) => page.locator(".sv-results-body");
const fnfResults = (page) => page.locator(".fnf-results-body");

// Scene 125 (MA-30): sample face value 1,000.00, 8 % coupon, 10 % discount rate, 5 years, price 920.00: interest 80.00, interest present value 303.26, principal present value 620.92, value 924.18, value less price 4.18. 125b: the price becomes 900.00 and the stale hint appears beside the old answer. 125c: face value emptied names the field and blocks ✦.
export async function ma30BondValuation(args) {
  await calculatorInterpret(args, {
    id: "MA-30",
    figure: money("924.18"),
    explain: EXPLAIN_BOND,
    name: "125-ma30-bond-valuation",
    route: BOND_ROUTE,
    answerFigure: [plain("924.18"), plain("4.18"), plain("620.92")],
    anchor: () => bondResults(args.page),
    also: resultFigures(bondResults, "MA-30 result", ["80.00", "303.26", "620.92", "924.18", "4.18"]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "MA-30",
    field: "#bv-price",
    value: "900.00",
    part: bondResults(args.page),
    region: bondResults(args.page),
    name: "125b-ma30-bond-valuation-stale",
    after: ["24.18"],
  });
}

export const ma30Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-30",
    route: BOND_ROUTE,
    field: "#bv-faceValue",
    explain: EXPLAIN_BOND,
    noteSelector: "section.bv-results > p.bv-note:first-of-type",
    name: "125c-ma30-missing-field-blocked",
  });

// Scene 126 (MA-31): sample D0 2.00, g 5 %, rs 10 %, price 40.00: next-year dividend 2.10, value 42.00, value less price 2.00. 126b: g 12 % is not below rs, the model does not apply and ✦ is blocked.
export async function ma31StockValuation(args) {
  await calculatorInterpret(args, {
    id: "MA-31",
    figure: money("42.00"),
    explain: EXPLAIN_STOCK,
    name: "126-ma31-stock-valuation",
    route: STOCK_ROUTE,
    answerFigure: [plain("42.00"), plain("2.00"), plain("2.10")],
    anchor: () => stockResults(args.page),
    also: resultFigures(stockResults, "MA-31 result", ["2.10", "42.00", "2.00"]),
    still: true,
  });
}

export const ma31Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-31",
    route: STOCK_ROUTE,
    field: "#sv-growthRate",
    value: "12",
    explain: EXPLAIN_STOCK,
    noteSelector: "section.sv-results > p.sv-note:first-of-type",
    name: "126b-ma31-out-of-scope-blocked",
  });

// Scene 127 (D1288): MA-29 with falling sales and liabilities falling faster than assets (A0 2,000,000.00, L0 6,000,000.00, S1 9,000,000.00). With the sample's 5 % margin and 40 % payout, retained earnings 270,000.00 meet part of the need: the reason sentence stands between the sales and financing sentences. 127b: margin 0 makes F and RE both 0, and the financing sentence reads "must all be raised externally".
export async function fundingNeedReason127({ page, combo, tag }) {
  const id = "MA-29";
  const reason = both("经营负债减少得更多，净经营资产反而增加。", "Spontaneous liabilities fall more, so net operating assets rise.");
  const allExternal = both("融资总需求 400,000.00 全部需外部融资。", "The total financing need of 400,000.00 must all be raised externally.");
  const body = fnfResults(page);
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${"open"}" clicked`, FNF_ROUTE);
  for (const [field, value] of [
    ["#fnf-operatingAssets", "2000000.00"],
    ["#fnf-operatingLiabilities", "6000000.00"],
    ["#fnf-forecastSales", "9000000.00"],
    ["#fnf-financialAssets", "0.00"],
  ])
    await page.locator(field).fill(value);
  for (const [name, margin, figures, absent] of [
    ["127-ma29-decline-reason-sentence", null, ["400,000.00", "270,000.00", "130,000.00"], allExternal],
    ["127b-ma29-decline-all-external", "0", ["400,000.00", "0.00"], null],
  ]) {
    if (margin !== null) await page.locator("#fnf-netProfitMargin").fill(margin);
    const shown = async () => {
      await revealTop(page, body);
      await mustBeOnScreen(page, body, `${tag} ${id} result text`);
      const text = (await body.innerText()).replace(/\s+/gu, " ");
      must(text.includes(reason[combo.lang]), `${tag} ${id} the reason sentence is missing: ${text}`);
      for (const figure of figures) must(text.includes(figure), `${tag} ${id} figure ${figure} is missing: ${text}`);
      if (absent) must(!text.includes(absent[combo.lang]), `${tag} ${id} the all-external sentence appears with retained earnings`);
      else must(text.includes(allExternal[combo.lang]), `${tag} ${id} the all-external sentence is missing: ${text}`);
    };
    await until(page, async () => (await body.innerText().catch(() => "")).includes(figures[1]), `${tag} ${id} ${name}`);
    await shown();
    log.push({ step: `${tag} ${id} ${name}`, text: (await body.innerText()).replace(/\s+/gu, " ").trim() });
    await shoot(page, combo, `${name}-${tag}`, { badgeOptional: true, keepScroll: true, check: shown });
  }
}

// Scene 128 (UI-23a, UI-23b): every menu link carries an aria-hidden, non-focusable 20 px icon and every group heading a 16 px one; the app bar's left mark is one svg; the tab icon is the SVG file. 128b/128c: the narrow tab strip at 760 px and 390 px keeps its icons and does not overflow.
export async function icons128({ page, combo, tag }) {
  await generate(page, combo);
  const nav = page.locator("nav.nav");
  const checkIcons = async (what) => {
    const links = await nav.locator("a").count();
    const plainLinks = await nav.locator("a:not(:has(svg[aria-hidden='true'][focusable='false']))").count();
    must(links > 0 && plainLinks === 0, `${tag} ${what}: ${plainLinks} of ${links} menu links have no hidden icon`);
    const sizes = await nav.locator("a > svg").evaluateAll((icons) => [...new Set(icons.map((icon) => Math.round(icon.getBoundingClientRect().width)))]);
    return { links, sizes };
  };
  const wide = await checkIcons("1440 px");
  must(wide.sizes.includes(20), `${tag} menu link icons are not 20 px: ${wide.sizes}`);
  const marks = await page.locator(".appbar svg.brand-mark").count();
  must(marks === 1, `${tag} the app bar has ${marks} site marks, not 1`);
  const favicon = await page.evaluate(async () => {
    const href = document.querySelector("link[rel~='icon']")?.getAttribute("href") ?? "";
    const response = await fetch(href);
    return { href, ok: response.ok, svg: (await response.text()).includes("<svg") };
  });
  must(favicon.ok && favicon.svg && favicon.href.endsWith(".svg"), `${tag} the tab icon is not an SVG file: ${JSON.stringify(favicon)}`);
  log.push({ step: `${tag} icons`, links: wide.links, sizes: wide.sizes, favicon: favicon.href });
  const sidebarShown = async () => {
    await mustBeOnScreen(page, nav.locator("a > svg"), `${tag} first sidebar icon`);
    await checkIcons("1440 px");
  };
  await shoot(page, combo, `128-menu-and-site-icons-${tag}`, { badgeOptional: true, check: sidebarShown });
  for (const [name, width] of [
    ["128b-icons-tab-strip-760", 760],
    ["128c-icons-tab-strip-390", 390],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    const fits = async () => {
      const state = await checkIcons(`${width} px`);
      const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      must(scroll <= inner, `${tag} ${width} px page overflows horizontally: ${scroll} > ${inner}`);
      return state;
    };
    const state = await fits();
    log.push({ step: `${tag} icons ${width}`, links: state.links, sizes: state.sizes });
    await shoot(page, combo, `${name}-${tag}`, { width, badgeOptional: true, check: fits });
  }
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
}

// Scene 129 (D1289): the signed fields of the earnings-per-share page ask for the full keyboard (inputmode "text") while the others keep decimal or numeric.
export async function signedKeyboard129({ page, combo, tag }) {
  const id = "FA-23";
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${"open"}" clicked`, EPS_ROUTE);
  const modes = async () => page.locator("main input[inputmode]").evaluateAll((inputs) => inputs.map((input) => input.getAttribute("inputmode")));
  const shown = async () => {
    const found = await modes();
    must(found.includes("text"), `${tag} ${id} no field asks for the full keyboard: ${found}`);
    must(found.some((mode) => mode === "decimal" || mode === "numeric"), `${tag} ${id} every field asks for the full keyboard: ${found}`);
  };
  await until(page, async () => (await modes()).includes("text"), `${tag} ${id} signed field rendered`);
  await shown();
  log.push({ step: `${tag} ${id} inputmode`, modes: await modes() });
  await shoot(page, combo, `129-eps-signed-keyboard-${tag}`, { badgeOptional: true, check: shown });
}
