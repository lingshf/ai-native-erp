// AI-29 AC5/AC6 (D1121 ⑤): HTTP seed and page steps for dimension-interpret-gui.slow.test.ts. The
// DEFAULT company gets dimension DEPT with VALUE_COUNT values, so its value list has two pages.
import type { Locator, Page } from "playwright";
import { dimensionInterpretWords } from "../../../web/src/dimensions/dimension-interpret.tsx";
import { dimensionText } from "../../../web/src/dimensions/dimension-text.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, httpSend, tableRow } from "./business-events-gui.ts";

export const PARENT = "DEPT";
export const VALUE_COUNT = 150;
const span = { active: true, from: "2026-01-01", to: "2026-12-31", revision: 0 } as const;

export const valueCode = (index: number) => `V${String(index).padStart(3, "0")}`;

/** Value `code`'s row in the value list. */
export const valueRow = (page: Page, language: Language, code: string) =>
  tableRow(page, dimensionText(language)("dim.value"), code);

/** Value `code`'s ✦ button. */
export const valueStar = (page: Page, language: Language, code: string) =>
  button(valueRow(page, language, code), dimensionInterpretWords[language].name(code));

/** Saves DEPT and its values over HTTP, as the editor would. */
export async function seedValues(address: string) {
  const send = httpSend(address);
  const post = (config: object) =>
    send("POST", "/api/v1/dimensions", { company: "DEFAULT", config: { ...span, ...config } });
  await post({ kind: "dimension", code: PARENT, name: "Department" });
  for (let index = 0; index < VALUE_COUNT; index++)
    await post({
      kind: "value",
      dimension: PARENT,
      code: valueCode(index),
      name: `Value ${index}`,
    });
}

/** Opens DEPT's value list with every page loaded; returns its table and scroll container. */
export async function openValues(page: Page, address: string, language: Language) {
  const t = dimensionText(language);
  await page.goto(`${address}/#/dimensions?company=DEFAULT`);
  await page.getByLabel(t("dim.kind"), { exact: true }).selectOption("value");
  await page.getByLabel(t("dim.parent"), { exact: true }).selectOption(PARENT);
  const table = page.getByRole("table", { name: t("dim.value"), exact: true });
  await table.getByRole("cell", { name: valueCode(0), exact: true }).waitFor();
  await page.getByRole("button", { name: t("master.loadMore"), exact: true }).click();
  await page.locator(`table[aria-rowcount="${VALUE_COUNT + 1}"]`).waitFor();
  return { table, list: page.getByRole("region", { name: t("dim.value"), exact: true }) };
}

/** Scrolls the list to `top`, lets the virtual rows render, and reports where it landed. */
export async function scrollListTo(list: Locator, top: number) {
  await list.evaluate(async (element, y) => {
    element.scrollTop = y;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, top);
  return list.evaluate((element) => ({
    scrollTop: element.scrollTop,
    clientHeight: element.clientHeight,
  }));
}

export const scrollHeight = (list: Locator) => list.evaluate((element) => element.scrollHeight);

/** The scrollTop that puts the top of row `n` (1-based) at the top of the list. */
export const rowTop = (list: Locator, n: number) =>
  list.evaluate((element, rows) => {
    const head = element.querySelector("thead") as HTMLElement;
    const first = element.querySelector('tbody tr[aria-rowindex="2"]') as HTMLElement;
    return head.offsetHeight + (rows - 1) * first.offsetHeight;
  }, n);

type Box = { x: number; y: number; width: number; height: number };
/** Half a pixel absorbs sub-pixel rounding between the two boxes. */
const SLACK = 0.5;
export const boxWithin = (inner: Box, outer: Box) =>
  inner.x >= outer.x - SLACK &&
  inner.y >= outer.y - SLACK &&
  inner.x + inner.width <= outer.x + outer.width + SLACK &&
  inner.y + inner.height <= outer.y + outer.height + SLACK;
