import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { rate, world } from "./fx-rates-fixtures.ts";
import { gate, gets, preparePage, rateLists, t, versionRows } from "./fx-rates-steps.tsx";
import {
  answer,
  failure,
  interpret,
  notice,
  openRow,
  panel,
  send,
  shownAnswer,
  star,
  startInterpret,
  text,
  words,
} from "./support/fx-rate-interpret.tsx";

// AI-28 AC5 (D1105 §6 d, d2, d3): a 409 means the page's list predates a correction; "Refresh list"
// reloads the first page and the user sends again from the new state, or loads the row first.
preparePage();
const day = "2026-07-01";
const nextPage = () => fireEvent.click(screen.getByRole("button", { name: t("fx.nextPage") }));
const refresh = () => fireEvent.click(screen.getByRole("button", { name: words.refresh }));

/** v1 alone and at the end of the list; the server then gains v2 and answers 409. */
async function staleV1() {
  const page = startInterpret([rate(day, 1)]);
  const pending = await interpret(page.held, day, 1);
  expect(pending.body.scope.correctedByShown).toBeNull();
  world.rates.push(rate(day, 2));
  await act(() => pending.reply(failure(409, "CONFLICT")));
  await screen.findByText(words.stale);
  return page;
}

it("d: after a 409, Refresh list keeps the panel and the resend carries the new correction", async () => {
  const { held, lists, requests } = await staleV1();
  expect(shownAnswer()).toBeNull();
  expect(screen.queryByRole("button", { name: t("fx.nextPage") })).toBeNull();
  const listed = gets(requests, rateLists).length;
  const reload = gate();
  lists.hold = reload.until;
  refresh();
  expect(notice(words.stale)).toBeNull();
  expect(panel()).not.toBeNull();
  await act(async () => reload.release());
  await screen.findByText(t("fx.corrected", { n: 2 }));
  expect(gets(requests, rateLists)).toHaveLength(listed + 1);
  expect(panel()).not.toBeNull();
  const again = await send(held);
  expect(again.body.scope.correctedByShown).toBe(2);
  await act(() => again.reply(answer("after refresh")));
  expect(await screen.findByText("after refresh")).toBeTruthy();
  expect(notice(words.stale)).toBeNull();
  expect(notice(words.changed)).toBeNull();
});

it("d2: a failed resend shows the error bar, no answer or hint, and frees the row's ✦", async () => {
  const { held } = await staleV1();
  refresh();
  await screen.findByText(t("fx.corrected", { n: 2 }));
  const again = await send(held);
  await act(() => again.reply(failure(500, "INTERNAL")));
  await waitFor(async () => expect((await star(day, 1)).getAttribute("aria-disabled")).toBeNull());
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(shownAnswer()).toBeNull();
  for (const hint of [words.stale, words.changed]) expect(notice(hint)).toBeNull();
});

it("d3: when the refresh leaves the row off the first page, the hint names it until it is loaded", async () => {
  const earlier = Array.from({ length: 100 }, (_, index) =>
    rate(`2026-0${1 + Math.floor(index / 28)}-${String(1 + (index % 28)).padStart(2, "0")}`, 1),
  );
  const { held } = startInterpret([...earlier, rate(day, 1)]);
  await waitFor(async () => expect(await versionRows()).toHaveLength(100));
  nextPage();
  const pending = await interpret(held, day, 1);
  await act(() => pending.reply(failure(409, "CONFLICT")));
  refresh();
  await waitFor(() => expect(panel()).toBeNull());
  expect(await screen.findByText(words.missing(day, 1))).toBeTruthy();
  expect(held).toHaveLength(1);
  nextPage();
  await star(day, 1);
  expect(notice(words.missing(day, 1))).toBeNull();
  await openRow(day, 1);
  expect(screen.getByText(text.empty)).toBeTruthy();
  expect(held).toHaveLength(1);
});
