import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { tradeInterpretWords } from "../src/trade-master/trade-interpret.tsx";
import type { Language } from "../src/ui/index.ts";
import { answer } from "./support/account-interpret-api.tsx";
import {
  listKey,
  openTrade,
  party,
  release,
  sendFor,
  terms,
  tradeUi,
} from "./support/trade-interpret-api.tsx";

// AI-31 AC4 (D1167 ④): the trade master page's row ✦ — one test per state-table row. The async
// events a1–i are in trade-interpret-events.test.tsx, h in trade-interpret-loading.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = tradeInterpretWords.zh;
const ui = tradeUi();
const rows = () => ["V1", "V2", "V3"].map(party);

describe.each(["zh", "en"] as const)("rendered list in %s", (language: Language) => {
  it("names each row's ✦, keeps the privacy line equal to the disclosure and returns focus on Esc", async () => {
    const { held } = openTrade(rows(), language);
    const page = tradeUi(language);
    const star = await page.findStar("V1");
    for (const code of ["V2", "V3"])
      expect(page.star(code).getAttribute("aria-disabled")).toBeNull();
    const privacy = tradeInterpretWords[language].privacy;
    expect(screen.getByText(privacy)).toBeTruthy();
    star.focus();
    fireEvent.click(star);
    const panel = await page.findPanel();
    const summary = within(panel).getByText(page.text.scopes.tradeConfig.summary);
    expect(summary.textContent?.startsWith(privacy)).toBe(true);
    expect(held).toEqual([]);
    fireEvent.click(await page.findSend());
    await waitFor(() => expect(held).toHaveLength(1));
    expect(held[0]?.body).toEqual({
      ...{ company: "DEFAULT", month: "2026-01" },
      ...{ scope: { kind: "tradeConfig", configKind: "tradeParty", code: "V1", revision: 1 } },
      ...{ teaching: language === "en", language },
    });
    fireEvent.keyDown(page.panel(), { key: "Escape" });
    expect(page.panels()).toEqual([]);
    expect(document.activeElement).toBe(star);
  });
});

it("every kind sends its own configKind", async () => {
  const more = { [listKey("DEFAULT", "tradeTerms")]: [[terms("NET30")]] };
  const { held } = openTrade(rows(), "zh", more);
  await ui.findStar("V1");
  fireEvent.change(ui.kind(), { target: { value: "tradeTerms" } });
  await sendFor(ui, held, "NET30");
  expect(held[0]?.body.scope).toEqual({
    ...{ kind: "tradeConfig", configKind: "tradeTerms", code: "NET30", revision: 1 },
  });
});

it("an open panel blocks the other rows until it closes; the same row's ✦ closes it", async () => {
  openTrade(rows());
  fireEvent.click(await ui.findStar("V1"));
  await ui.findSend();
  for (const code of ["V2", "V3"]) {
    expect(ui.star(code).getAttribute("aria-disabled")).toBe("true");
    expect(ui.star(code).title).toBe(zh.other);
    fireEvent.click(ui.star(code));
  }
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("V1").getAttribute("aria-disabled")).toBeNull();
  fireEvent.click(ui.star("V1"));
  expect(ui.panels()).toEqual([]);
  expect(ui.star("V2").getAttribute("aria-disabled")).toBeNull();
});

it("while sending, its own ✦ waits too, and the panel's Cancel still works", async () => {
  const { held } = openTrade(rows());
  await sendFor(ui, held, "V1");
  expect(ui.star("V1").getAttribute("aria-disabled")).toBe("true");
  expect(ui.star("V1").title).toBe(zh.busy);
  fireEvent.click(ui.star("V1"));
  expect(ui.panels()).toHaveLength(1);
  fireEvent.click(within(ui.panel()).getByRole("button", { name: ui.text.cancel }));
  await waitFor(() => expect(ui.star("V1").getAttribute("aria-disabled")).toBeNull());
});

it("the editor and the panel stay open together", async () => {
  openTrade(rows());
  fireEvent.click(await ui.findStar("V1"));
  await ui.findSend();
  fireEvent.click(ui.edit("V2"));
  expect(document.getElementById("trade-name")).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
});

it("refreshing keeps the panel while its row is listed and unmounts it once the row is gone", async () => {
  const { held, lists, fetchMock } = openTrade(rows());
  await release(await sendFor(ui, held, "V1"), answer("回答"));
  await screen.findByText("回答");
  const reads = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).startsWith("/api/v1/trade/tradeParty"));
  const refresh = async () => {
    const count = reads().length;
    fireEvent.click(screen.getByRole("button", { name: ui.t("trade.listRefresh") }));
    await waitFor(() => expect(reads()).toHaveLength(count + 1));
  };
  await refresh();
  expect(within(ui.panel()).getByText("回答")).toBeTruthy();
  lists[listKey("DEFAULT", "tradeParty")] = [[party("V2")]];
  await refresh();
  await waitFor(() => expect(screen.queryByRole("button", { name: zh.name("V1") })).toBeNull());
  expect(ui.panels()).toEqual([]);
  expect(held).toHaveLength(1);
});

it("keeps the open row mounted when it scrolls out of a virtual list", async () => {
  const many = Array.from({ length: 150 }, (_, index) => party(`P${6000 + index}`));
  openTrade(many);
  fireEvent.click(await ui.findStar("P6000"));
  await ui.findSend();
  const region = screen.getByRole("region", { name: ui.t("trade.tradeParty") });
  Object.defineProperty(region, "scrollTop", { configurable: true, value: 140 * 44 });
  fireEvent.scroll(region);
  await screen.findByText("P6140");
  expect(screen.queryByText("P6001")).toBeNull();
  expect(ui.star("P6000")).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
  const body = region.querySelector("tbody") as HTMLTableSectionElement;
  const heights = [...body.rows].map((row) =>
    parseFloat(row.style.height || row.cells[0].style.height),
  );
  expect(heights.reduce((sum, height) => sum + height, 0)).toBe(150 * 44);
  const pinned = [...body.rows].findIndex((row) => row.cells[0].textContent === "P6000");
  const first = Number(body.rows[pinned + 2].getAttribute("aria-rowindex")) - 2;
  expect(heights[pinned + 1]).toBe((first - 1) * 44);
});
