import { L65, both } from "./labels.mjs";
import { base, log, seeded } from "./config.mjs";
import { MINUS, fitViewport, must, mustBeOnScreen, plain, textOf, until } from "./checks.mjs";
import { answerText, oldAnswer, openPanel, sendInterpretation, shoot } from "./shots.mjs";

// Scenes 80-82 (FG-27 cash forecast, task book FG27 §fixture): start month 2026-03, opening cash 50,000.00 (the seeded company FC27). The page has no Calculate button: the inputs are set, [Refresh] is clicked and the claims are waited for.
// Claims (contracts/cash-forecast): lowest balance, and the gap sentence; their zh / en wording is taken from the web labels.
const CF_CLAIMS = {
  lowest3: both(/最低余额[^。]*第 3 周[^。]*5,000\.00/u, /Lowest balance[^.]*week 3[^.]*5,000\.00/u),
  lowest3Zero: both(/最低余额[^。]*第 3 周[^。]*(?<![\d,])0\.00/u, /Lowest balance[^.]*week 3[^.]*(?<![\d,])0\.00/u),
  none: both(/各周末预计余额都不低于零/u, /no week ends below zero/u),
  someWeek: both(/第 1 周末预计余额为[^。]*低于零/u, /week 1 is forecast at[^;]*below zero/u),
  someCount: both(/共有 1 周低于零/u, /1 week\(s\) in all are below zero/u),
};

async function cashForecastScene(
  { page, combo, tag },
  { arDelay, overdue, name, claims, weekFigures, minusFigures = [], outsideFigures, below, ask },
) {
  const lang = combo.lang;
  await page.goto(`${base}/#/cash-forecast?company=${seeded.forecastCompany}`);
  await page.locator("#cf-month").fill("2026-03");
  await page.locator("#cf-weeks").fill("4");
  await page.locator("#cf-arDelay").fill(arDelay);
  await page.locator("#cf-apDelay").fill("0");
  await page.locator("#cf-overdue").selectOption(overdue);
  await page.getByRole("button", { name: L65.refresh[lang], exact: true }).click();
  const weeks = page.locator("table.cf-table").first();
  const outside = page.locator("table.cf-table").nth(1);
  const claimsBox = page.locator(".cf-claims").first();
  await until(
    page,
    async () => {
      const text = await textOf(claimsBox);
      return claims.every((claim) => claim[lang].test(text));
    },
    `${tag} cash forecast (${name}) claims`,
  );
  const shown = async () => {
    must(
      (await textOf(page.locator("p.cf-opening"))).includes("50,000.00"),
      `${tag} ${name}: the opening cash 50,000.00 is not shown`,
    );
    must(
      (await textOf(page.locator("p.cf-note").first())).includes("2026-02-28"),
      `${tag} ${name}: the opening date 2026-02-28 is not shown`,
    );
    const week = await weeks.innerText();
    for (const figure of weekFigures)
      must(week.includes(figure), `${tag} ${name}: the weeks table does not carry ${figure}: ${week}`);
    for (const figure of minusFigures)
      must(MINUS(figure).test(week), `${tag} ${name}: the weeks table does not show -${figure}: ${week}`);
    const rest = await outside.innerText();
    for (const figure of outsideFigures)
      must(rest.includes(figure), `${tag} ${name}: the outside table does not carry ${figure}: ${rest}`);
    const text = await claimsBox.innerText();
    for (const claim of claims)
      must(claim[lang].test(text), `${tag} ${name}: the claims do not say ${claim[lang]}: ${text}`);
    must(
      (await page.locator(".cf-below-text").count()) === (below ? 1 : 0),
      `${tag} ${name}: ${below ? "the below-zero week is not marked" : "a week is marked below zero"}`,
    );
    await mustBeOnScreen(page, weeks, `${tag} ${name} weeks table`);
    await mustBeOnScreen(page, claimsBox, `${tag} ${name} claims`);
    if (ask) await mustBeOnScreen(page, oldAnswer(page), `${tag} ${name} answer`);
  };
  await openPanel(page, combo, L65.explainCf);
  if (ask) {
    await sendInterpretation(page, combo);
    const now = await answerText(page);
    must(
      plain("50000.00").test(now) && /(?<![\d.,])[-\u2212]5,?000(?:\.00)?(?![\d.,])/u.test(now),
      `${tag} ${name}: the answer does not quote the opening 50000.00 and -5000: ${now}`,
    );
    log.push({ step: `${tag} ${name} answer`, answer: now });
  }
  await fitViewport(page, [weeks, outside, claimsBox], `${tag} ${name}`);
  await shown();
  log.push({ step: `${tag} ${name} claims`, claims: await claimsBox.innerText() });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: shown });
}

// Scene 80: delays 0 / 0, overdue in the first week: balances 25,000 / 45,000 / 5,000 / 5,000; lowest week 3 at 5,000.00; unscheduled inflow 1,000.00.
export const cashForecastBase = (args) =>
  cashForecastScene(args, {
    arDelay: "0",
    overdue: "firstWeek",
    name: "80-cash-forecast-base",
    claims: [CF_CLAIMS.lowest3, CF_CLAIMS.none],
    weekFigures: ["35,000.00", "60,000.00", "25,000.00", "45,000.00", "40,000.00", "5,000.00"],
    outsideFigures: [L65.unscheduled[args.combo.lang], "1,000.00"],
    below: false,
    ask: false,
  });

// Scene 81: receivables delayed 7 days: week 1 ends at -5,000.00 (below zero), one week below zero; the ✦ answer quotes the opening and the minus.
export const cashForecastGap = (args) =>
  cashForecastScene(args, {
    arDelay: "7",
    overdue: "firstWeek",
    name: "81-cash-forecast-gap",
    claims: [CF_CLAIMS.someWeek, CF_CLAIMS.someCount],
    weekFigures: ["60,000.00", "25,000.00", "5,000.00"],
    minusFigures: ["5,000.00"],
    outsideFigures: ["1,000.00"],
    below: true,
    ask: true,
  });

// Scene 82: overdue items left out: balances 20,000 / 40,000 / 0.00 / 0.00, the 5,000.00 shown as "Overdue, left out", no week below zero.
export const cashForecastExclude = (args) =>
  cashForecastScene(args, {
    arDelay: "0",
    overdue: "exclude",
    name: "82-cash-forecast-overdue-excluded",
    claims: [CF_CLAIMS.lowest3Zero, CF_CLAIMS.none],
    weekFigures: ["20,000.00", "40,000.00", "0.00"],
    outsideFigures: [L65.overdueLeftOut[args.combo.lang], "5,000.00"],
    below: false,
    ask: false,
  });
