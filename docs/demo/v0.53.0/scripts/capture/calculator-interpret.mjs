import { generate, openSample, waitLoaded } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { L } from "./labels.mjs";
import { must, mustBeOnScreen, revealTop } from "./checks.mjs";
import { answerText, shoot, waitAnswer } from "./shots.mjs";
import { log } from "./config.mjs";

// FA-8 comparison table: rows 1-3 = FIFO / monthly weighted average / moving average; td 4 = ending inventory, td 5 = gross profit (td 3, the cost of goods sold, carries a rank badge).
const FA8 = ".inventory-costing-comparison tbody";

export const fa8Cell = (row, column) => `${FA8} tr:nth-child(${row}) td:nth-child(${column})`;

export async function calculatorInterpret(
  { page, combo, tag },
  { id, table, figure, explain, name, answerFigure, also, anchor, route, still = false, setup },
) {
  await generate(page, combo);
  await openSample(page, combo, id);
  if (route) await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, route);
  // `setup` (v0.47.0): a step that changes the sample before the scene reads it, such as choosing the other branch of a yes/no input.
  if (setup) await setup(page, combo);
  const results = anchor ? anchor(page, combo) : page.getByRole("table", { name: table[combo.lang], exact: true });
  // D1305 ④: the opened page can fall back to "not on the loaded pages" (D966); load pages until the result shows, in the shared step rather than per scene.
  await waitLoaded(page, combo, results, `${id} result`);
  await results.waitFor();
  // `still` (v0.42.0 scenes): the page is positioned once before each shot and the checks only observe.
  const shown = async () => {
    if (!still) await revealTop(page, results);
    await mustBeOnScreen(page, results, `${tag} ${id} result table`);
    must(figure.test(await results.innerText()), `${tag} ${id} key figure not in the result table`);
    await also(page, combo, tag);
  };
  if (still) await revealTop(page, results);
  await shown();
  await page.getByRole("button", { name: new RegExp(explain[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    if (still)
      await mustBeOnScreen(
        page,
        page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
        `${tag} ${id} answer`,
      );
    const now = await answerText(page);
    for (const pattern of [typeof answerFigure === "function" ? answerFigure(combo) : answerFigure].flat())
      must(pattern.test(now), `${tag} ${id} answer does not quote the key figure: ${now} (${pattern})`);
  };
  if (still) await revealTop(page, results);
  await quoted();
  log.push({ step: `${tag} ${id} answer`, answer: await answerText(page) });
  await shoot(page, combo, `${name}-${tag}`, still ? { keepScroll: true, check: quoted } : { check: quoted });
}

export const FLV_ROUTE = /^#\/management\/financial-leverage(\?|$)/u;

// ---- v0.47.0 scenes 111-115: FA-34, FA-35, MA-28 (FAMA-66..68), UI-18 steps 5 and 6, UI-21. Ids, labels and classes come from packages/web/src/{subsequent-events,error-correction,dividend-policy,management,companies}; proven only by the gate-2 real-browser rehearsal (D1036 ①). ----
export const SEV_ROUTE = /^#\/subsequent-events(\?|$)/u;

export const ERC_ROUTE = /^#\/error-correction(\?|$)/u;
