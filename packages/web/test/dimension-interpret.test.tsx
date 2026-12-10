import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { dimensionInterpretWords } from "../src/dimensions/dimension-interpret.tsx";
import type { Language } from "../src/ui/index.ts";
import { answer } from "./support/account-interpret-api.tsx";
import {
  definition,
  dimensionsUi,
  listKey,
  openDimensions,
  release,
  sendFor,
  value,
} from "./support/dimension-interpret-api.tsx";

// AI-29 AC4 (D1121 ⑤): the dimensions page's row ✦ — one test per state-table row. The async
// events a1–i are in dimension-interpret-events.test.tsx, h in dimension-interpret-loading.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = dimensionInterpretWords.zh;
const ui = dimensionsUi();
const rows = () => ["DEPT", "SITE", "PROJ"].map(definition);

describe.each(["zh", "en"] as const)("rendered list in %s", (language: Language) => {
  it("names each row's ✦, keeps the privacy line equal to the disclosure and returns focus on Esc", async () => {
    const { held } = openDimensions(rows(), language);
    const page = dimensionsUi(language);
    const star = await page.findStar("DEPT");
    for (const code of ["SITE", "PROJ"])
      expect(page.star(code).getAttribute("aria-disabled")).toBeNull();
    const privacy = dimensionInterpretWords[language].privacy;
    expect(screen.getByText(privacy)).toBeTruthy();
    star.focus();
    fireEvent.click(star);
    const panel = await page.findPanel();
    const summary = within(panel).getByText(page.text.scopes.dimensionConfig.summary);
    expect(summary.textContent?.startsWith(privacy)).toBe(true);
    expect(held).toEqual([]);
    fireEvent.click(await page.findSend());
    await waitFor(() => expect(held).toHaveLength(1));
    expect(held[0]?.body).toEqual({
      ...{ company: "DEFAULT", month: "2026-01" },
      ...{ scope: { kind: "dimensionConfig", configKind: "dimension", code: "DEPT", revision: 1 } },
      ...{ teaching: language === "en", language },
    });
    fireEvent.keyDown(page.panel(), { key: "Escape" });
    expect(page.panels()).toEqual([]);
    expect(document.activeElement).toBe(star);
  });
});

it("a value row sends its parent dimension", async () => {
  const values = { [listKey("DEFAULT", "value", "DEPT")]: [[value("DEPT", "D01")]] };
  const { held } = openDimensions(rows(), "zh", values);
  await ui.findStar("DEPT");
  fireEvent.change(ui.kind(), { target: { value: "value" } });
  fireEvent.change(await ui.parent(), { target: { value: "DEPT" } });
  await sendFor(ui, held, "D01");
  expect(held[0]?.body.scope).toEqual({
    ...{ kind: "dimensionConfig", configKind: "value", code: "D01" },
    ...{ dimension: "DEPT", revision: 1 },
  });
});

it("an open panel blocks the other rows until it closes; the same row's ✦ closes it", async () => {
  openDimensions(rows());
  fireEvent.click(await ui.findStar("DEPT"));
  await ui.findSend();
  for (const code of ["SITE", "PROJ"]) {
    expect(ui.star(code).getAttribute("aria-disabled")).toBe("true");
    expect(ui.star(code).title).toBe(zh.other);
    fireEvent.click(ui.star(code));
  }
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("DEPT").getAttribute("aria-disabled")).toBeNull();
  fireEvent.click(ui.star("DEPT"));
  expect(ui.panels()).toEqual([]);
  expect(ui.star("SITE").getAttribute("aria-disabled")).toBeNull();
});

it("while sending, its own ✦ waits too, and the panel's Cancel still works", async () => {
  const { held } = openDimensions(rows());
  await sendFor(ui, held, "DEPT");
  expect(ui.star("DEPT").getAttribute("aria-disabled")).toBe("true");
  expect(ui.star("DEPT").title).toBe(zh.busy);
  fireEvent.click(ui.star("DEPT"));
  expect(ui.panels()).toHaveLength(1);
  fireEvent.click(within(ui.panel()).getByRole("button", { name: ui.text.cancel }));
  await waitFor(() => expect(ui.star("DEPT").getAttribute("aria-disabled")).toBeNull());
});

it("the editor and the panel stay open together", async () => {
  openDimensions(rows());
  fireEvent.click(await ui.findStar("DEPT"));
  await ui.findSend();
  fireEvent.click(ui.edit("SITE"));
  expect(screen.getByLabelText(ui.t("dim.name"))).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
});

it("refreshing keeps the panel while its row is listed and unmounts it once the row is gone", async () => {
  const { held, lists, fetchMock } = openDimensions(rows());
  await release(await sendFor(ui, held, "DEPT"), answer("回答"));
  await screen.findByText("回答");
  const reads = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).includes("kind=dimension"));
  const refresh = async () => {
    const count = reads().length;
    fireEvent.click(screen.getByRole("button", { name: ui.t("master.listRefresh") }));
    await waitFor(() => expect(reads()).toHaveLength(count + 1));
  };
  await refresh();
  expect(within(ui.panel()).getByText("回答")).toBeTruthy();
  lists[listKey("DEFAULT", "dimension")] = [[definition("SITE")]];
  await refresh();
  await waitFor(() => expect(screen.queryByRole("button", { name: zh.name("DEPT") })).toBeNull());
  expect(ui.panels()).toEqual([]);
  expect(held).toHaveLength(1);
});

it("keeps the open row mounted when it scrolls out of a virtual list", async () => {
  const many = Array.from({ length: 150 }, (_, index) => definition(`D${6000 + index}`));
  openDimensions(many);
  fireEvent.click(await ui.findStar("D6000"));
  await ui.findSend();
  const region = screen.getByRole("region", { name: ui.t("dim.dimension") });
  Object.defineProperty(region, "scrollTop", { configurable: true, value: 140 * 44 });
  fireEvent.scroll(region);
  await screen.findByText("D6140");
  expect(screen.queryByText("D6001")).toBeNull();
  expect(ui.star("D6000")).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
  const body = region.querySelector("tbody") as HTMLTableSectionElement;
  const heights = [...body.rows].map((row) =>
    parseFloat(row.style.height || row.cells[0].style.height),
  );
  expect(heights.reduce((sum, height) => sum + height, 0)).toBe(150 * 44);
  const pinned = [...body.rows].findIndex((row) => row.cells[0].textContent === "D6000");
  const first = Number(body.rows[pinned + 2].getAttribute("aria-rowindex")) - 2;
  expect(heights[pinned + 1]).toBe((first - 1) * 44);
});
