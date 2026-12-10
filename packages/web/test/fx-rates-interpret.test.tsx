import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { currency, rate } from "./fx-rates-fixtures.ts";
import { input, preparePage, saveRate, source, switchCompany, t } from "./fx-rates-steps.tsx";
import {
  answer,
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

// AI-28 AC5 (D1105 §5, §6): the rate table's ✦, one test per state row and per async event a–g
// (d, d2, d3 in fx-rates-interpret-conflict.test.tsx). Replies are held until the test answers.
preparePage();
const day = "2026-07-01";
const reply = (held: { reply: (answer: Response) => void }, words: string) =>
  act(() => held.reply(answer(words)));

describe("states (§5)", () => {
  it("shows no ✦ while the currency has no rates", async () => {
    startInterpret([]);
    await screen.findByText(t("fx.noRates", { currency: "USD", type: t("fx.rateType.spot") }));
    expect(document.querySelector(".ai-interpret-open")).toBeNull();
    expect(notice(words.privacy)).toBeNull();
  });

  it("names each ✦ by day and version; opening sends nothing and discloses the privacy line", async () => {
    const { held } = startInterpret([rate(day, 1), rate(day, 2)]);
    const first = await star(day, 1);
    expect(await star(day, 2)).toBeTruthy();
    expect(screen.getByText(words.privacy)).toBeTruthy();
    first.focus();
    const aside = await openRow(day, 1);
    const { summary } = text.scopes.fxRate;
    expect(summary.startsWith(words.privacy)).toBe(true);
    expect(within(aside).getByText(summary)).toBeTruthy();
    expect(held).toEqual([]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(first);
  });

  it("allows one panel: other rows wait, and the open row waits while it sends", async () => {
    const { held } = startInterpret([rate(day, 1), rate(day, 2)]);
    await openRow(day, 1);
    const other = await star(day, 2);
    expect(other.getAttribute("aria-disabled")).toBe("true");
    expect(other.title).toBe(words.busy);
    fireEvent.click(other);
    expect(other.getAttribute("aria-expanded")).toBe("false");
    const own = await star(day, 1);
    expect(own.getAttribute("aria-disabled")).toBeNull();
    const pending = await send(held);
    expect(own.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: text.cancel }));
    expect(pending.signal.aborted).toBe(true);
    await waitFor(() => expect(own.getAttribute("aria-disabled")).toBeNull());
    const save = screen.getByRole<HTMLButtonElement>("button", { name: t("fx.save") });
    expect(save.disabled).toBe(false);
  });
});

describe("async events (§6)", () => {
  it("a1: a version entered while v1 is interpreted marks the answer as updated", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    const pending = await interpret(held, day, 1);
    await saveRate("0.92");
    await screen.findByText(t("fx.corrected", { n: 2 }));
    expect(shownAnswer()).toBeNull();
    await reply(pending, "v1 answer");
    expect(await screen.findByText("v1 answer")).toBeTruthy();
    expect(notice(words.changed)).toBeTruthy();
  });

  it("a2: switching currency drops the panel and aborts the request", async () => {
    const { held } = startInterpret([rate(day, 1)], [currency("USD"), currency("VND")]);
    const pending = await interpret(held, day, 1);
    fireEvent.change(await source(), { target: { value: "VND" } });
    await waitFor(() => expect(panel()).toBeNull());
    expect(pending.signal.aborted).toBe(true);
    await reply(pending, "old answer");
    expect(screen.queryByText("old answer")).toBeNull();
  });

  it("a3: after collapsing X and sending Y, only Y's answer shows", async () => {
    const { held } = startInterpret([rate(day, 1), rate(day, 2)]);
    const x = await interpret(held, day, 1);
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    const y = await interpret(held, day, 2);
    await reply(x, "X answer");
    expect(screen.queryByText("X answer")).toBeNull();
    await reply(y, "Y answer");
    expect(await screen.findByText("Y answer")).toBeTruthy();
    expect(screen.queryByText("X answer")).toBeNull();
  });

  it("b: a late reply for the same row after cancel and resend is not adopted", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    const first = await interpret(held, day, 1);
    fireEvent.click(screen.getByRole("button", { name: text.cancel }));
    const second = await send(held);
    await reply(first, "first answer");
    expect(screen.queryByText("first answer")).toBeNull();
    await reply(second, "second answer");
    expect(await screen.findByText("second answer")).toBeTruthy();
  });

  it("c: sending again after an update hides the mark and asks with the new correction", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    const pending = await interpret(held, day, 1);
    await saveRate("0.92");
    await reply(pending, "v1 answer");
    await screen.findByText(words.changed);
    const again = await send(held);
    expect(notice(words.changed)).toBeNull();
    expect(screen.queryByText("v1 answer")).toBeNull();
    expect(again.body.scope.correctedByShown).toBe(2);
    await reply(again, "new answer");
    expect(await screen.findByText("new answer")).toBeTruthy();
    expect(notice(words.changed)).toBeNull();
  });

  it("e: an answer does not take focus back from the entry form", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    const pending = await interpret(held, day, 1);
    input("fx-rate").focus();
    await reply(pending, "v1 answer");
    expect(await screen.findByText("v1 answer")).toBeTruthy();
    expect(document.activeElement).toBe(input("fx-rate"));
  });

  it("f: collapsing and reopening the row starts a blank panel without sending", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    await reply(await interpret(held, day, 1), "v1 answer");
    await screen.findByText("v1 answer");
    fireEvent.click(await star(day, 1));
    expect(panel()).toBeNull();
    const aside = await openRow(day, 1);
    expect(within(aside).getByText(text.empty)).toBeTruthy();
    expect(shownAnswer()).toBeNull();
    expect(notice(words.changed)).toBeNull();
    expect(held).toHaveLength(1);
  });

  it("g: switching company drops the panel and aborts the request", async () => {
    const { held } = startInterpret([rate(day, 1)]);
    const pending = await interpret(held, day, 1);
    switchCompany("SECOND");
    await waitFor(() => expect(panel()).toBeNull());
    expect(pending.signal.aborted).toBe(true);
    await reply(pending, "old answer");
    expect(screen.queryByText("old answer")).toBeNull();
  });
});
