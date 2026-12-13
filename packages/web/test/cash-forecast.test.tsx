// FG27-A (D1185): what the cash forecast page shows: the weeks with "below zero" in words, the three
// outside rows, the claims from `result.claims`, the fixed note, the empty hint, a 422 with no
// partial table, a 409 from ✦ with no answer, both languages and the task book's tab order.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cashForecastEn as en } from "../src/cash-forecast/cash-forecast-labels-en.ts";
import { cashForecastZh as zh } from "../src/cash-forecast/cash-forecast-labels.ts";
import {
  answer,
  balances,
  explain,
  field,
  forecastFor,
  open,
  panel,
  refresh,
  send,
  sentBodies,
  shown,
  type,
  usable,
  weeksTable,
} from "./cash-forecast-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const failure = (status: number, code: string, messageKey: string, params: object) =>
  response(
    {
      code,
      messageKey,
      params,
      fieldErrors: [],
      retryable: false,
      requestId: "00000000-0000-4000-8000-000000000042",
    },
    status,
  );
const text = () => document.querySelector(".cf")?.textContent ?? "";
const rangeText = (t: typeof zh | typeof en, limit: string) =>
  t["cf.amountRange"].replace("{max}", limit);

describe("FG27-A cash forecast page", () => {
  it("shows use case 2's gap week below zero in words, its claims and the outside rows", async () => {
    await open();
    await shown();
    type(field("arDelay"), "7");
    await vi.waitFor(() => expect(balances()[0]).toBe("-5,000.00 低于零"));
    expect(balances()[1]).toBe("25,000.00");
    expect(document.querySelector(".cf-gap .cf-below")?.textContent).toContain(zh["cf.belowZero"]);
    expect(text()).toContain(
      "按当前假设，第 1 周末预计余额为 -5,000.00，低于零；共有 1 周低于零。",
    );
    expect(text()).toContain(zh["cf.omitted"]);
    for (const row of [zh["cf.unscheduled"], zh["cf.excluded"], zh["cf.beyond"]])
      expect(screen.getByRole("rowheader", { name: row })).toBeTruthy();
    expect(text()).toContain(zh["cf.note"]);
    expect(text()).toContain(`快照 ${"a".repeat(8)}`);
  });

  it("use case 1 has no gap; English says so and keeps the fixed note", async () => {
    await open([], en);
    await shown();
    expect(text()).toContain(
      "On the current assumptions no week ends below zero; the lowest is 5,000.00 in week 3.",
    );
    expect(document.querySelector(".cf-below")).toBeNull();
    expect(text()).toContain(en["cf.note"]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the cash forecast");
  });

  it("with no open items it says there is nothing to schedule", async () => {
    const { books } = await open([], zh, undefined, true);
    await vi.waitFor(() => expect(books.held).toHaveLength(1));
    const [read] = books.held;
    const empty = forecastFor(read?.query ?? new URLSearchParams());
    const none = { inflow: 0, outflow: 0 };
    const weeks = empty.weeks.map((week) => ({ ...week, ...none, net: 0, balance: 5_000_000 }));
    read?.release(response({ ...empty, weeks, unscheduled: none }));
    await shown();
    expect(screen.getByText(zh["cf.empty"])).toBeTruthy();
  });

  it("422 amount_range shows the error and no partial table; ✦ stays blocked", async () => {
    const { books } = await open();
    await shown();
    books.reply = () =>
      failure(422, "UNPROCESSABLE", "api.error.unprocessable", { reason: "amount_range" });
    fireEvent.click(refresh());
    expect(await screen.findByText(rangeText(zh, "999,999,999,999.99"))).toBeTruthy();
    expect(weeksTable()).toBeNull();
    expect(usable()).toBe(false);
  });

  it.each([
    [0, "99,999,999,999,999"],
    [4, "9,999,999,999.9999"],
  ])("D1190: at scale %i the 422 limit reads ±%s", async (scale, limit) => {
    const { books } = await open([], en, undefined, false, scale);
    await shown();
    books.reply = () =>
      failure(422, "UNPROCESSABLE", "api.error.unprocessable", { reason: "amount_range" });
    fireEvent.click(refresh(en));
    expect(await screen.findByText(rangeText(en, limit))).toBeTruthy();
  });

  it("409 stale_snapshot from ✦ asks for a refresh and shows no answer", async () => {
    const conflict = async () =>
      failure(409, "CONFLICT", "api.error.conflict", { reason: "stale_snapshot" });
    const { fetcher } = await open([conflict]);
    await shown();
    fireEvent.click(explain());
    await send(fetcher);
    expect(await screen.findByText(zh["cf.staleBooks"])).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ kind: "cashForecast", weeks: 8 });
  });

  it("tabs through start month, weeks, AR delay, AP delay, overdue, Refresh, then ✦", async () => {
    await open();
    await shown();
    const order = [...document.querySelectorAll(".cf input, .cf select, .cf button")];
    const at = (element: Element) => order.indexOf(element);
    const sequence = [
      field("month"),
      field("weeks"),
      field("arDelay"),
      field("apDelay"),
      field("overdue"),
      refresh(),
      explain(),
    ].map(at);
    expect(sequence.every((index) => index >= 0)).toBe(true);
    expect(sequence).toEqual([...sequence].sort((a, b) => a - b));
  });
});
