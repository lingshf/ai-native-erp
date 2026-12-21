import { calculatorInterpret } from "./calculator-interpret.mjs";
import { uiBlocked } from "./blocked-states.mjs";
import { SEV_ROUTE } from "./calculator-interpret.mjs";
import { must, mustBeOnScreen, money, plain, resultFigures, revealTop, until } from "./checks.mjs";
import { HEIGHT, WIDTH, log } from "./config.mjs";
import { L, L72, L73 } from "./labels.mjs";
import { generate, openSample, waitLoaded } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { askInterpretation, shoot, waitAnswer } from "./shots.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";

// ---- v0.48.0 scenes 116-120: FA-36 (FAMA-69), UI-22 (the pinned ✦ header), UI-18 step 7, the ④d auto-close and the ④a/④b layout fixes (D1273). Ids, labels and classes come from packages/web/src/{accounting-policy-change,management,companies,government-grant,ai-interpret}; proven only by the gate-2 real-browser rehearsal (D1036 ①). ----
const APC_ROUTE = /^#\/accounting-policy-change(\?|$)/u;

const apcResults = (page) => page.locator(".apc-results-body");

// Scene 116 (FA-36): retrospective, differences 700,000.00 / 500,000.00 / 200,000.00, tax 25.00%, reserve 10.00%: cumulative effect 900,000.00, reserve 90,000.00, retained earnings 810,000.00, this year's net profit 150,000.00. 116b: this year's difference becomes 300,000.00, so the net profit is 225,000.00, with the stale hint. 116c: "No" (prospective), nothing before this year is computed. 116d: one input emptied.
export async function fa36AccountingPolicyChange(args) {
  const { page } = args;
  // The English results block is 794 px tall and sits 120 px below the pinned header, so the 900 px viewport cuts it; this scene uses 1,000 px.
  await page.setViewportSize({ width: WIDTH, height: 1000 });
  await calculatorInterpret(args, {
    id: "FA-36",
    figure: money("900,000.00"),
    explain: L73.explainApc,
    name: "116-fa36-accounting-policy-change",
    route: APC_ROUTE,
    answerFigure: [plain("700000.00"), plain("500000.00"), plain("200000.00"), plain("900000.00")],
    anchor: () => apcResults(page),
    also: resultFigures(apcResults, "FA-36 result", [
      "175,000.00",
      "525,000.00",
      "375,000.00",
      "900,000.00",
      "90,000.00",
      "810,000.00",
      "150,000.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-36",
    field: "#apc-currentDifference",
    value: "300000.00",
    part: apcResults(page),
    region: apcResults(args.page),
    name: "116b-fa36-accounting-policy-change-stale",
    after: ["225,000.00"],
  });
  await calculatorInterpret(args, {
    id: "FA-36",
    figure: money("150,000.00"),
    explain: L73.explainApc,
    name: "116c-fa36-prospective",
    route: APC_ROUTE,
    answerFigure: [plain("200000.00"), plain("150000.00")],
    anchor: () => apcResults(page),
    also: async (p, _combo, tag) => {
      const text = await apcResults(p).innerText();
      must(!text.includes("900,000.00"), `${tag} FA-36 prospective still shows a cumulative effect: ${text}`);
    },
    setup: async (p) => {
      await p.locator("#apc-practicable").selectOption("no");
    },
    still: true,
  });
}

export const fa36Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-36",
    route: APC_ROUTE,
    field: "#apc-earlierDifference",
    explain: L73.explainApc,
    noteSelector: "section.apc-results > p.apc-note:first-of-type",
    name: "116d-fa36-blocked",
  });

// Scene 117 (UI-22): in a 420 px high window the ✦ panel keeps its header on screen while only its body scrolls.
export async function ui22PinnedHeader({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-34");
  await recordArrival(page, tag, "FA-34", `catalogue link "${L.open[combo.lang]} FA-34" clicked`, SEV_ROUTE);
  await askInterpretation(page, combo, L72.explainSev);
  await page.setViewportSize({ width: WIDTH, height: 420 });
  const panel = page.locator("aside.ai-interpret");
  const header = page.locator(".ai-interpret > header");
  const body = page.locator(".ai-interpret-body");
  const pinned = async () => {
    await mustBeOnScreen(page, header, `${tag} UI-22 panel header`);
    const scrolls = await body.evaluate((element) => element.scrollHeight > element.clientHeight);
    must(scrolls, `${tag} UI-22 the panel body does not overflow in a 420 px window`);
    const gap = await page.evaluate(
      ([p, h]) =>
        document.querySelector(h).getBoundingClientRect().top - document.querySelector(p).getBoundingClientRect().top,
      ["aside.ai-interpret", ".ai-interpret > header"],
    );
    must(Math.abs(gap) <= 1, `${tag} UI-22 the header moved ${gap}px from the panel top`);
  };
  await body.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await until(page, async () => (await body.evaluate((element) => element.scrollTop)) > 0, `${tag} UI-22 body scrolled`);
  await panel.waitFor();
  await pinned();
  log.push({ step: `${tag} UI-22 pinned`, bodyScrollTop: await body.evaluate((element) => element.scrollTop) });
  await shoot(page, combo, `117-ui22-pinned-header-${tag}`, { keepScroll: true, check: pinned });
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
}

// Scenes 118 and 118b (UI-18 step 7): MA-13 investment centre and MA-14 transfer pricing with one input emptied.
export async function ui18Step7Blocked(args) {
  await uiBlocked(args, {
    id: "MA-13",
    route: /^#\/management\/investment-center(\?|$)/u,
    field: 'section[aria-labelledby="investment-inputs"] input >> nth=0',
    explain: L73.explainCenter,
    noteId: "investment-blocked",
    name: "118-ui18-investment-center-blocked",
  });
  await uiBlocked(args, {
    id: "MA-14",
    route: /^#\/management\/transfer-pricing(\?|$)/u,
    field: 'section[aria-labelledby="transfer-inputs"] input >> nth=0',
    explain: L73.explainTransfer,
    noteId: "transfer-blocked",
    name: "118b-ui18-transfer-pricing-blocked",
  });
}

// Scene 119 (④d): with the panel open and not waiting, an emptied input closes it at once; ✦ turns aria-disabled and the focus stays in the input.
export async function auto119CloseOnInvalid({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-34");
  await recordArrival(page, tag, "FA-34", `catalogue link "${L.open[combo.lang]} FA-34" clicked`, SEV_ROUTE);
  await askInterpretation(page, combo, L72.explainSev);
  const opener = page.getByRole("button", { name: new RegExp(L72.explainSev[combo.lang], "u") }).first();
  const field = page.locator("#sev-recognisedProvision");
  await field.fill("");
  await until(
    page,
    async () => (await page.locator("aside.ai-interpret").count()) === 0 && (await opener.getAttribute("aria-disabled")) === "true",
    `${tag} ④d the panel closed and ✦ is blocked`,
  );
  const shown = async () => {
    must(
      await field.evaluate((element) => document.activeElement === element),
      `${tag} ④d the focus left the emptied input`,
    );
    must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} ④d the panel is still open`);
    await mustBeOnScreen(page, opener, `${tag} ④d blocked ✦`);
  };
  await revealTop(page, opener);
  await shown();
  log.push({ step: `${tag} ④d auto-close`, closed: true });
  await shoot(page, combo, `119-auto-close-on-invalid-${tag}`, {
    noBadge: "the panel closed with the input, so no interpretation is on screen",
    keepScroll: true,
    check: shown,
  });
}

/** True when the element's scroll wrapper shows every column (no horizontal scroll) and the last cell ends inside it. */
const wholeRow = (locator) =>
  locator.evaluate((table) => {
    const wrap = table.parentElement;
    const last = table.querySelector("tr:last-child > :last-child, thead th:last-child");
    const end = (last ?? table).getBoundingClientRect().right;
    return wrap.scrollWidth <= wrap.clientWidth && end <= wrap.getBoundingClientRect().right + 0.5 && end <= innerWidth;
  });

// Scenes 120-120d (④a, ④b): the company list's last column at 1440 and 1180, the 390 px topbar without horizontal overflow, FA-26 English results table inside its frame, MA-13 first result row inside the 1440 x 900 viewport.
export async function wrapup120Layout({ page, combo, tag }) {
  await generate(page, combo);
  const companies = page.locator("table.grid:not(.textbook-table)").first();
  await companies.waitFor();
  const lastColumn = async () => {
    await revealTop(page, companies);
    must(await wholeRow(companies), `${tag} ④a the company list is clipped`);
    await mustBeOnScreen(page, companies.locator("tbody tr:first-child > td:last-child").first(), `${tag} ④a last column`);
  };
  await lastColumn();
  await shoot(page, combo, `120-companies-last-column-1440-${tag}`, { keepScroll: true, badgeOptional: true, check: lastColumn });
  await page.setViewportSize({ width: 1180, height: HEIGHT });
  await lastColumn();
  await shoot(page, combo, `120a-companies-last-column-1180-${tag}`, { width: 1180, keepScroll: true, badgeOptional: true, check: lastColumn });
  await page.setViewportSize({ width: 390, height: 844 });
  const noOverflow = async () => {
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    must(scroll <= inner, `${tag} ④a 390 px page overflows horizontally: ${scroll} > ${inner}`);
    await mustBeOnScreen(page, page.getByLabel(L.teachingSwitch[combo.lang]), `${tag} ④a teaching switch`);
  };
  await noOverflow();
  await shoot(page, combo, `120b-topbar-390-${tag}`, { width: 390, badgeOptional: true, check: noOverflow });
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });

  await generate(page, combo);
  await openSample(page, combo, "FA-26");
  const gg = page.locator("table.gg-table");
  await waitLoaded(page, combo, gg, "FA-26 results table");
  await gg.waitFor();
  await revealTop(page, gg);
  const ggFits = async () => {
    must(await wholeRow(gg), `${tag} ④b FA-26 results table overflows its frame`);
    const headers = await gg.locator("thead th").count();
    must(headers === 6, `${tag} ④b FA-26 shows ${headers} columns, not 6`);
  };
  await ggFits();
  await shoot(page, combo, `120c-fa26-results-fit-${tag}`, { keepScroll: true, badgeOptional: true, check: ggFits });

  await generate(page, combo);
  await openSample(page, combo, "MA-13");
  const opener = page.getByRole("button", { name: new RegExp(L73.explainCenter[combo.lang], "u") }).first();
  await opener.focus();
  const firstRow = page.locator(".investment-table tbody tr").first();
  await firstRow.waitFor();
  const rowInside = async () => {
    const box = await firstRow.boundingBox();
    const height = page.viewportSize().height;
    must(box !== null && box.y >= 48 && box.y + box.height <= height, `${tag} ④b MA-13 first row outside the viewport: ${JSON.stringify(box)}`);
  };
  await rowInside();
  await shoot(page, combo, `120d-investment-center-first-row-${tag}`, { keepScroll: true, badgeOptional: true, check: rowInside });
}
