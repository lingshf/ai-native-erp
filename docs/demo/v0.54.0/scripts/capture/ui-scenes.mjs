import { L, L71 } from "./labels.mjs";
import { fitViewport, must, mustBeOnScreen, revealTop, textOf, until } from "./checks.mjs";
import { oldAnswer, shoot } from "./shots.mjs";
import { CATALOGUE_ROWS, HEIGHT, SAMPLE_ROWS, WIDTH, base, log } from "./config.mjs";
import { clickExplain, generate, openSample } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { FLV_ROUTE } from "./calculator-interpret.mjs";
import { REVEAL_MARGIN } from "../screen.mjs";

/**
 * Scene 71b's shape: an edit that keeps the inputs valid shows the stale hint and keeps the old answer;
 * the field, the table, the hint and the answer are all on screen.
 * `region` is the whole results element: text below the table cut 104b and 105b in v0.47.0, so its bottom edge sets the viewport.
 */
export async function staleAfterEdit({ page, combo, tag }, { id, field, value, part, region, name, after = [] }) {
  const input = page.locator(field);
  await input.fill(value);
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  for (const figure of after)
    await until(page, async () => (await textOf(part)).includes(figure), `${tag} ${id} table shows ${figure}`);
  const stale = async () => {
    await mustBeOnScreen(page, input, `${tag} ${id} edited field`);
    await mustBeOnScreen(page, part, `${tag} ${id} result table`);
    await mustBeOnScreen(page, region, `${tag} ${id} whole results (bottom edge)`);
    await mustBeOnScreen(page, hint, `${tag} ${id} stale hint`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} ${id} old answer`);
    must(
      Number((await input.inputValue()).replace(/,/gu, "")) === Number(value),
      `${tag} ${id} field does not hold ${value}`,
    );
  };
  await fitViewport(page, [input, region, oldAnswer(page)], `${tag} ${id}`);
  await stale();
  log.push({ step: `${tag} ${id} stale`, hint: await hint.innerText() });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: stale });
}

// Scene 109 (UI-19): MA-27 is blocked in company A, the app moves to company DEFAULT and back to A; the ✦ is still blocked and no panel or interpretation has come back.
export async function ui19RoundTrip({ page, combo, tag }) {
  const id = "MA-27";
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, FLV_ROUTE);
  const opener = page.getByRole("button", { name: new RegExp(L71.explainFlv[combo.lang], "u") });
  await opener.first().waitFor();
  const company = /[?&]company=([^&]+)/u.exec(await page.evaluate(() => location.hash))?.[1];
  must(company !== undefined && company !== "DEFAULT", `${tag} ${id} the sample company is not in the hash`);
  await page.locator("#flv-existingInterest").fill("");
  await until(
    page,
    async () => (await opener.first().getAttribute("aria-disabled")) === "true",
    `${tag} ${id} ✦ blocked in company A`,
  );
  await page.goto(`${base}/#/management/financial-leverage?company=DEFAULT`);
  await page.goto(`${base}/#/management/financial-leverage?company=${company}`);
  await opener.first().waitFor();
  const kept = async () => {
    await mustBeOnScreen(page, opener, `${tag} ${id} ✦ after A -> B -> A`);
    must(
      (await opener.first().getAttribute("aria-disabled")) === "true",
      `${tag} ${id} the ✦ is not blocked after A -> B -> A`,
    );
    must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} ${id} a panel came back after A -> B -> A`);
    must(
      (await page.locator(".ai-interpret article.ai-result").count()) === 0,
      `${tag} ${id} an interpretation came back after A -> B -> A`,
    );
  };
  await fitViewport(page, [opener.first()], `${tag} ${id} round trip`);
  await kept();
  log.push({ step: `${tag} ${id} round trip`, company, hash: await page.evaluate(() => location.hash) });
  await shoot(page, combo, `109-ui19-company-round-trip-${tag}`, {
    noBadge: "the ✦ is blocked, its panel and badge are closed",
    keepScroll: true,
    check: kept,
  });
}

// Scene 110 (UI-20): the catalogue is grouped by FA / MA and by chapter. D1305 ②: nothing is hard-coded here. Each section title's number must equal the sample rows counted under it, and the two must add up to CATALOGUE_ROWS (config.mjs, derived from the commit under test); chapter header rows follow, and the sample rows are still the rows of scene 01.
export async function ui20GroupedCatalogue({ page, combo, tag }) {
  const table = await generate(page, combo);
  const sections = page.locator("h4.textbook-section-title");
  const chapters = table.locator("th.textbook-chapter-title");
  const grouped = async () => {
    must((await sections.count()) === 2, `${tag} the catalogue does not have two section titles`);
    const [fa, ma] = [
      (await sections.nth(0).innerText()).replace(/\s+/gu, " "),
      (await sections.nth(1).innerText()).replace(/\s+/gu, " "),
    ];
    must(/FA/u.test(fa), `${tag} the FA section title is "${fa}"`);
    must(/MA/u.test(ma), `${tag} the MA section title is "${ma}"`);
    // Rows are counted per section: every tbody after a section's own tbody belongs to it until the next section tbody.
    const counted = await table.evaluate((element, selector) => {
      const out = [];
      for (const body of element.querySelectorAll("tbody")) {
        if (body.classList.contains("textbook-section")) out.push(0);
        else if (out.length) out[out.length - 1] += body.querySelectorAll(selector).length;
      }
      return out;
    }, SAMPLE_ROWS);
    const titled = [fa, ma].map((title) => Number(title.match(/\d+/u)?.[0] ?? Number.NaN));
    must(counted.length === 2, `${tag} counted ${counted.length} sections, not 2`);
    must(
      titled[0] === counted[0] && titled[1] === counted[1],
      `${tag} the section titles say FA ${titled[0]} / MA ${titled[1]} but ${counted[0]} / ${counted[1]} sample rows are under them`,
    );
    must(
      counted[0] + counted[1] === CATALOGUE_ROWS,
      `${tag} the sections hold ${counted[0] + counted[1]} sample rows, not ${CATALOGUE_ROWS} (config.mjs CATALOGUE_ROWS)`,
    );
    must((await chapters.count()) >= 2, `${tag} the catalogue has no chapter header rows`);
    must(
      (await chapters.filter({ hasText: "外币折算" }).count()) >= 1,
      `${tag} the FX translation chapter header is missing`,
    );
    must(
      (await table.locator(SAMPLE_ROWS).count()) === CATALOGUE_ROWS,
      `${tag} the grouped catalogue is not ${CATALOGUE_ROWS} sample rows`,
    );
  };
  await grouped();
  await clickExplain(page, combo);
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await sections.first().scrollIntoViewIfNeeded();
  const onScreen = async () => {
    await grouped();
    await mustBeOnScreen(page, sections.first(), `${tag} first section title`);
    await mustBeOnScreen(page, chapters.first(), `${tag} first chapter header`);
  };
  await onScreen();
  log.push({
    step: `${tag} grouped catalogue`,
    sections: [await sections.nth(0).innerText(), await sections.nth(1).innerText()],
    chapters: await chapters.count(),
  });
  await shoot(page, combo, `110-ui20-grouped-catalogue-${tag}`, { keepScroll: true, check: onScreen });
}

/** Where the ✦ column ends against the card and the AI panel (UI-21): the header and the first row's button, the card's scroll, the panel's left edge. */
const starColumn = (wrap) =>
  wrap.evaluate((element) => {
    /* starColumnFit */
    const head = element.querySelector("thead th:last-child").getBoundingClientRect();
    const button = element.querySelector("td:last-child > .btn").getBoundingClientRect();
    const panel = document.querySelector("aside.ai-interpret");
    return {
      right: Math.max(head.right, button.right),
      cardRight: element.getBoundingClientRect().right,
      panelLeft: panel ? panel.getBoundingClientRect().left : Infinity,
      scrolls: element.scrollWidth > element.clientWidth + 1,
      scrollHint: element.className.includes("scroll-hint"),
    };
  });

/** The ✦ column fits inside the card (and left of the panel) and the card does not scroll sideways. */
const starFits = (wrap, what) => async () => {
  const fit = await starColumn(wrap);
  must(
    fit.right <= fit.cardRight + 1 && fit.right <= fit.panelLeft + 1,
    `${what}: the ✦ column ends at ${fit.right}, card ${fit.cardRight}, panel ${fit.panelLeft}`,
  );
  must(!fit.scrolls, `${what}: the catalogue card scrolls sideways`);
};

// Scene 115 (UI-21): the ✦ column of the catalogue stays whole with the AI panel open (1440, 115) and closed (115b), and at 1024 closed (115c); 1024 open (115d) is the panel overlay by design (D947); 390 (115e) scrolls with the fade hint.
export async function ui21StarColumn({ page, combo, tag }) {
  // The file name carries the width the shot has, not the 1440 of the tag.
  const at = (width) => tag.replace(/\d+$/u, String(width));
  const table = await generate(page, combo);
  const wrap = page.locator(".grid-wrap", { has: table });
  await clickExplain(page, combo);
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  try {
    await wrap.first().scrollIntoViewIfNeeded();
    const open1440 = starFits(wrap.first(), `${tag} 1440 panel open`);
    await open1440();
    await shoot(page, combo, `115-ui21-star-column-open-${tag}`, { keepScroll: true, check: open1440 });
    await page.keyboard.press("Escape");
    await page.locator("aside.ai-interpret").waitFor({ state: "detached" });
    const closed1440 = starFits(wrap.first(), `${tag} 1440 panel closed`);
    await closed1440();
    await shoot(page, combo, `115b-ui21-star-column-closed-${tag}`, {
      keepScroll: true,
      badgeOptional: true,
      check: closed1440,
    });
    await page.setViewportSize({ width: 1024, height: HEIGHT });
    const closed1024 = starFits(wrap.first(), `${tag} 1024 panel closed`);
    await closed1024();
    await shoot(page, combo, `115c-ui21-star-column-1024-closed-${at(1024)}`, {
      width: 1024,
      keepScroll: true,
      badgeOptional: true,
      check: closed1024,
    });
    await clickExplain(page, combo);
    await page.getByText(L.badge[combo.lang]).first().waitFor();
    must((await page.locator("aside.ai-interpret").count()) === 1, `${tag} the panel did not open at 1024`);
    await shoot(page, combo, `115d-ui21-star-column-1024-open-${at(1024)}`, { width: 1024, keepScroll: true });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    // The resize moves the page, so the card is revealed after it: its top comes on screen, then it is scrolled sideways to its end, where the ✦ column is.
    await revealTop(page, wrap.first());
    // At 390 px the sidebar is a sticky strip across the top: the card goes below it.
    await wrap.first().evaluate((element, margin) => {
      const strip = document.querySelector("aside.sidebar");
      const covered = strip ? strip.getBoundingClientRect().bottom + margin - element.getBoundingClientRect().top : 0;
      if (covered > 0) window.scrollBy(0, -covered);
      element.scrollLeft = element.scrollWidth;
    }, REVEAL_MARGIN);
    const starHeader = wrap.first().locator("thead th:last-child");
    const firstStar = wrap.first().locator("td:last-child > .btn").first();
    const narrow = async () => {
      must((await starColumn(wrap.first())).scrollHint, `${tag} 390: the catalogue card has no scroll hint`);
      await mustBeOnScreen(page, starHeader, `${tag} 390 ✦ column header`, wrap.first());
      await mustBeOnScreen(page, firstStar, `${tag} 390 first ✦ button`, wrap.first());
    };
    await narrow();
    log.push({ step: `${tag} ✦ column`, narrow: await starColumn(wrap.first()) });
    await shoot(page, combo, `115e-ui21-star-column-390-${at(390)}`, {
      width: 390,
      keepScroll: true,
      badgeOptional: true,
      check: narrow,
    });
  } finally {
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  }
}
