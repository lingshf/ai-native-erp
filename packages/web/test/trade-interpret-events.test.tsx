import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { tradeInterpretWords } from "../src/trade-master/trade-interpret.tsx";
import { answer, conflict, type Held } from "./support/account-interpret-api.tsx";
import {
  listKey,
  openTrade,
  party,
  release,
  rename,
  sendFor,
  terms,
  tradeUi,
} from "./support/trade-interpret-api.tsx";

// AI-31 AC4 (D1167 ④): one test per async event a1–g and i; h is in trade-interpret-loading.
// Interpret replies are held until the test releases them.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = tradeInterpretWords.zh;
const ui = tradeUi();
const rows = () => ["V1", "V2", "V3"].map(party);
const hint = () => screen.queryByText(zh.changed);

/** Interprets V1, then saves it: the state "已更新" (answer on revision 1, row on 2). */
async function outdated(held: Held[]) {
  await release(await sendFor(ui, held, "V1"), answer("旧回答"));
  await screen.findByText("旧回答");
  await rename(ui, "V1", "Renamed");
  await waitFor(() => expect(hint()).not.toBeNull());
}

it("a1: saving the row while its answer is pending shows the answer marked outdated", async () => {
  const { held } = openTrade(rows());
  const pending = await sendFor(ui, held, "V1");
  await rename(ui, "V1", "Renamed");
  expect(screen.queryByText("回答 1")).toBeNull();
  await release(pending, answer("回答 1"));
  await screen.findByText("回答 1");
  expect(hint()).not.toBeNull();
});

it("a2: after closing X and sending Y, only Y's answer ever shows", async () => {
  const { held } = openTrade(rows());
  const first = await sendFor(ui, held, "V1");
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  expect(first?.signal.aborted).toBe(true);
  const second = await sendFor(ui, held, "V2");
  expect(second?.body.scope.code).toBe("V2");
  await release(first, answer("X 的回答"));
  expect(screen.queryByText("X 的回答")).toBeNull();
  await release(second, answer("Y 的回答"));
  await screen.findByText("Y 的回答");
  expect(screen.queryByText("X 的回答")).toBeNull();
});

it("a3: switching kind aborts X; its answer never shows, and no panel returns", async () => {
  const more = { [listKey("DEFAULT", "tradeTerms")]: [[terms("NET30")]] };
  const { held } = openTrade(rows(), "zh", more);
  const pending = await sendFor(ui, held, "V1");
  // The kind select is locked while the editor is open, so the editor is closed first.
  fireEvent.click(ui.edit("V2"));
  await waitFor(() => expect(ui.kind().disabled).toBe(true));
  const form = document.querySelector("form.ui-master-editor") as HTMLFormElement;
  fireEvent.click(within(form).getByRole("button", { name: ui.t("master.cancel") }));
  await waitFor(() => expect(ui.kind().disabled).toBe(false));
  expect(pending?.signal.aborted).toBe(false);
  fireEvent.change(ui.kind(), { target: { value: "tradeTerms" } });
  await ui.findStar("NET30");
  await waitFor(() => expect(pending?.signal.aborted).toBe(true));
  await release(pending, answer("X 的回答"));
  fireEvent.change(ui.kind(), { target: { value: "tradeParty" } });
  await ui.findStar("V1");
  expect(ui.panels()).toEqual([]);
  expect(screen.queryByText("X 的回答")).toBeNull();
});

it("b: a cancelled request's late answer is dropped; the resent one is shown", async () => {
  const { held } = openTrade(rows());
  const first = await sendFor(ui, held, "V1");
  fireEvent.click(within(ui.panel()).getByRole("button", { name: ui.text.cancel }));
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(2));
  await release(first, answer("第一次"));
  expect(screen.queryByText("第一次")).toBeNull();
  expect(within(ui.panel()).getByRole("button", { name: ui.text.cancel })).toBeTruthy();
  await release(held[1], answer("第二次"));
  await screen.findByText("第二次");
});

it("c: sending again after the outdated hint hides it at once; the new answer is current", async () => {
  const { held } = openTrade(rows());
  await outdated(held);
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(2));
  expect(hint()).toBeNull();
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(held[1]?.body.scope.revision).toBe(2);
  await release(held[1], answer("新回答"));
  await screen.findByText("新回答");
  expect(hint()).toBeNull();
});

it("d: a failed resend after the hint shows the error only, and ✦ is usable again", async () => {
  const { held } = openTrade(rows());
  await outdated(held);
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(2));
  await release(held[1], conflict());
  await within(ui.panel()).findByRole("alert");
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(ui.star("V1").getAttribute("aria-disabled")).toBeNull();
});

it("e: an answer arriving while the editor has focus does not take focus back", async () => {
  const { held } = openTrade(rows());
  const pending = await sendFor(ui, held, "V1");
  fireEvent.click(ui.edit("V2"));
  const name = document.getElementById("trade-name") as HTMLInputElement;
  name.focus();
  await release(pending, answer("回答 e"));
  await screen.findByText("回答 e");
  expect(document.activeElement).toBe(name);
});

it("f: closing and reopening the same row starts blank, with no hint and no request", async () => {
  const { held } = openTrade(rows());
  await outdated(held);
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  fireEvent.click(ui.star("V1"));
  await ui.findSend();
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(held).toHaveLength(1);
});

it("g: switching company in the app bar aborts the pending request and leaves no panel", async () => {
  const { held } = openTrade(rows());
  const pending = await sendFor(ui, held, "V1");
  const shell = document.getElementById("workspace-company") as HTMLSelectElement;
  fireEvent.change(shell, { target: { value: "AI" } });
  await ui.findStar("AIPARTY");
  await waitFor(() => expect(pending?.signal.aborted).toBe(true));
  await release(pending, answer("旧公司回答"));
  expect(ui.panels()).toEqual([]);
  expect(screen.queryByText("旧公司回答")).toBeNull();
});

it("i: loading more keeps the answered panel, with no request and no hint", async () => {
  const pages = { [listKey("DEFAULT", "tradeParty")]: [rows().slice(0, 2), [party("V3")]] };
  const { held } = openTrade([], "zh", pages);
  await release(await sendFor(ui, held, "V1"), answer("回答 i"));
  await screen.findByText("回答 i");
  const more = screen.getAllByRole("button", { name: ui.t("master.loadMore") });
  fireEvent.click(more[more.length - 1] as HTMLElement);
  await ui.findStar("V3");
  expect(within(ui.panel()).getByText("回答 i")).toBeTruthy();
  expect(held).toHaveLength(1);
  expect(hint()).toBeNull();
});
