import { WIDTH, log, out, seeded } from "./config.mjs";
import { L } from "./labels.mjs";
import { badgeInViewport, must, mustBeOnScreen, noLoadingStable } from "./checks.mjs";
import { guardedShot } from "../shoot-guard.mjs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

// Declared here, before the scenes run: top-level const is not hoisted (the v0.34.0 dry-run failed with a TDZ error on answerText).
export const answerText = (page) =>
  page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();

const WITHHELD = [seeded.orderId, seeded.quoteId, "PARTY"];

export const oldAnswer = (page) => page.locator(".ai-interpret article.ai-result .ai-interpret-answer");

export async function openInterpret(page, combo) {
  await page
    .getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") })
    .first()
    .click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

export async function waitAnswer(page, combo) {
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
}

/** Asserts width, the stored language, theme and teaching switch and a demo-AI badge inside the viewport, then shoots. */
export async function shoot(page, combo, name, opts = {}) {
  const teaching = opts.teaching ?? true;
  const width = opts.width ?? WIDTH;
  if (!opts.keepScroll) await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    prefs: JSON.parse(window.localStorage.getItem("erp.workspace.preferences.v1") ?? "{}"),
  }));
  must(state.width === width, `${name}: width ${state.width}`);
  must(state.prefs.language === combo.lang, `${name}: language pref ${state.prefs.language}`);
  must(state.prefs.theme === combo.theme, `${name}: theme pref ${state.prefs.theme}`);
  must(state.prefs.teaching === teaching, `${name}: teaching pref ${state.prefs.teaching}`);
  // v0.44.0: opts.noBadge names a page with no ✦ (bank register, import, a dialog, a voided statement); the reason is logged and no AI content is on that screen.
  const badgeVisible = await badgeInViewport(page, combo, width);
  if (opts.noBadge) must(!badgeVisible, `${name}: a no-badge shot shows a demo-AI badge (${opts.noBadge})`);
  else if (!opts.badgeOptional) must(badgeVisible, `${name}: demo-AI badge not inside the viewport`);
  let sha256 = null;
  const noLoading = async (when) =>
    must((await page.getByText(/正在加载|Loading/u).count()) === 0, `${name}: loading state ${when}`);
  await guardedShot({
    settle: async () => {
      await noLoadingStable(page, name);
      await opts.settle?.();
    },
    check: async (when) => {
      await noLoading(when);
      if (!opts.noBadge && !opts.badgeOptional)
        must(await badgeInViewport(page, combo, width), `${name}: demo-AI badge not inside the viewport ${when}`);
      await opts.check?.();
    },
    capture: async () => {
      await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
      sha256 = createHash("sha256")
        .update(await readFile(join(out, `${name}.png`)))
        .digest("hex");
    },
    record: () =>
      log.push({
        shot: `${name}.png`,
        sha256,
        state,
        badgeVisible,
        ...(opts.noBadge ? { badgeExempt: opts.noBadge } : {}),
      }),
  });
}

// The ✦ scenes below share one shape (D1022 ⑤): open the saved document by its address, run the demo interpretation, then assert both the answer and the interpreted object on screen, before and after the shot.

/** Clicks the ✦ opener, runs the demo interpretation and waits for the answer. */
export async function askInterpretation(page, combo, opener) {
  const button = page.getByRole("button", { name: new RegExp(opener[combo.lang], "u") });
  await button.waitFor();
  await button.click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

/** Asserts the object anchor, the answer on screen and the answer checks, then shoots (keeping the revealed scroll position) with the same assertions in the guard hooks. */
export async function shootInterpretation(page, combo, name, { anchor, checkAnswer, withheld = [] }) {
  const check = async () => {
    await anchor();
    await mustBeOnScreen(
      page,
      page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
      `${name} interpretation answer`,
    );
    const answer = await answerText(page);
    await checkAnswer(answer);
    for (const identifier of [...WITHHELD, ...withheld])
      must(!answer.includes(identifier), `${name}: the answer carries the withheld identifier ${identifier}`);
  };
  await check();
  log.push({ step: `${name} answer`, answer: await answerText(page) });
  await shoot(page, combo, name, { keepScroll: true, check });
}

// ---- v0.37.0 scenes 43-45 (GL-COST-02/03/05, #818): the preview carries the "GL check" tables; the shot has them and the ✦ answer on screen. Sources: packages/web/src/costing-posting/{gl-check-tables,job-gl-check-tables}.tsx; captions in costing-labels(.ts|-en.ts) glCheck.*

/** The GL check regions: a div.grid-wrap[role=region] named with the table caption (a prefix for the process one, which appends the account). */
export function glRegion(page, combo, caption) {
  return page.locator(".costing-gl-check").getByRole("region", { name: new RegExp(`^${caption[combo.lang]}`, "u") });
}

/** Opens the ✦ on the costing preview, runs the demo and returns once the answer is shown. */
export async function askPreview(page, combo, preview) {
  await preview.getByRole("button", { name: combo.lang === "zh" ? /^✦ 解读$/u : /^✦ Explain$/u }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

/** Sends from the open ✦ panel and waits for the demo answer. */
export async function sendInterpretation(page, combo) {
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

/** Clicks the ✦ opener (no send) and waits for the demo-AI badge. */
export async function openPanel(page, combo, opener) {
  await page.getByRole("button", { name: new RegExp(opener[combo.lang], "u") }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

export const hashOf = (page) => page.evaluate(() => location.hash);

export const noBadgeBecause = (what) => `${what} has no ✦`;
