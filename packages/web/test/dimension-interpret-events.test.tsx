import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { dimensionInterpretWords } from "../src/dimensions/dimension-interpret.tsx";
import { answer, conflict, type Held } from "./support/account-interpret-api.tsx";
import {
  definition,
  dimensionsUi,
  listKey,
  openDimensions,
  release,
  rename,
  sendFor,
  value,
} from "./support/dimension-interpret-api.tsx";

// AI-29 AC4 (D1121 ⑥): one test per async event a1–g and i; h is in dimension-interpret-loading.
// Interpret replies are held until the test releases them.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = dimensionInterpretWords.zh;
const ui = dimensionsUi();
const rows = () => ["DEPT", "SITE", "PROJ"].map(definition);
const hint = () => screen.queryByText(zh.changed);

/** Interprets DEPT, then saves it: the state "已更新" (answer on revision 1, row on 2). */
async function outdated(held: Held[]) {
  await release(await sendFor(ui, held, "DEPT"), answer("旧回答"));
  await screen.findByText("旧回答");
  await rename(ui, "DEPT", "Renamed");
  await waitFor(() => expect(hint()).not.toBeNull());
}

it("a1: saving the row while its answer is pending shows the answer marked outdated", async () => {
  const { held } = openDimensions(rows());
  const pending = await sendFor(ui, held, "DEPT");
  await rename(ui, "DEPT", "Renamed");
  expect(screen.queryByText("回答 1")).toBeNull();
  await release(pending, answer("回答 1"));
  await screen.findByText("回答 1");
  expect(hint()).not.toBeNull();
});

it("a2: after closing X and sending Y, only Y's answer ever shows", async () => {
  const { held } = openDimensions(rows());
  const first = await sendFor(ui, held, "DEPT");
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  expect(first?.signal.aborted).toBe(true);
  const second = await sendFor(ui, held, "SITE");
  expect(second?.body.scope.code).toBe("SITE");
  await release(first, answer("X 的回答"));
  expect(screen.queryByText("X 的回答")).toBeNull();
  await release(second, answer("Y 的回答"));
  await screen.findByText("Y 的回答");
  expect(screen.queryByText("X 的回答")).toBeNull();
});

it("a3: switching kind or parent dimension aborts X; its answer never shows, and no panel returns", async () => {
  const values = {
    [listKey("DEFAULT", "value", "DEPT")]: [[value("DEPT", "D01")]],
    [listKey("DEFAULT", "value", "SITE")]: [[value("SITE", "S01")]],
  };
  const { held } = openDimensions(rows(), "zh", values);
  const byKind = await sendFor(ui, held, "DEPT");
  fireEvent.change(ui.kind(), { target: { value: "structure" } });
  await waitFor(() => expect(byKind?.signal.aborted).toBe(true));
  await release(byKind, answer("X 的回答"));
  fireEvent.change(ui.kind(), { target: { value: "dimension" } });
  await ui.findStar("DEPT");
  expect(ui.panels()).toEqual([]);

  fireEvent.change(ui.kind(), { target: { value: "value" } });
  await screen.findByRole("option", { name: "SITE" });
  fireEvent.change(await ui.parent(), { target: { value: "DEPT" } });
  const byParent = await sendFor(ui, held, "D01");
  fireEvent.change(await ui.parent(), { target: { value: "SITE" } });
  await waitFor(() => expect(byParent?.signal.aborted).toBe(true));
  await release(byParent, answer("X 的回答"));
  fireEvent.change(await ui.parent(), { target: { value: "DEPT" } });
  await ui.findStar("D01");
  expect(ui.panels()).toEqual([]);
  expect(screen.queryByText("X 的回答")).toBeNull();
});

it("b: a cancelled request's late answer is dropped; the resent one is shown", async () => {
  const { held } = openDimensions(rows());
  const first = await sendFor(ui, held, "DEPT");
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
  const { held } = openDimensions(rows());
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
  const { held } = openDimensions(rows());
  await outdated(held);
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(2));
  await release(held[1], conflict());
  await within(ui.panel()).findByRole("alert");
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(ui.star("DEPT").getAttribute("aria-disabled")).toBeNull();
});

it("e: an answer arriving while the editor has focus does not take focus back", async () => {
  const { held } = openDimensions(rows());
  const pending = await sendFor(ui, held, "DEPT");
  fireEvent.click(ui.edit("SITE"));
  const name = screen.getByLabelText<HTMLInputElement>(ui.t("dim.name"));
  name.focus();
  await release(pending, answer("回答 e"));
  await screen.findByText("回答 e");
  expect(document.activeElement).toBe(name);
});

it("f: closing and reopening the same row starts blank, with no hint and no request", async () => {
  const { held } = openDimensions(rows());
  await outdated(held);
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  fireEvent.click(ui.star("DEPT"));
  await ui.findSend();
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(held).toHaveLength(1);
});

it("g: switching company in the app bar aborts the pending request and leaves no panel", async () => {
  const { held } = openDimensions(rows());
  const pending = await sendFor(ui, held, "DEPT");
  const shell = document.getElementById("workspace-company") as HTMLSelectElement;
  fireEvent.change(shell, { target: { value: "AI" } });
  await ui.findStar("AIDIM");
  await waitFor(() => expect(pending?.signal.aborted).toBe(true));
  await release(pending, answer("旧公司回答"));
  expect(ui.panels()).toEqual([]);
  expect(screen.queryByText("旧公司回答")).toBeNull();
});

it("i: loading more keeps the answered panel, with no request and no hint", async () => {
  const pages = { [listKey("DEFAULT", "dimension")]: [rows().slice(0, 2), [definition("PROJ")]] };
  const { held } = openDimensions([], "zh", pages);
  await release(await sendFor(ui, held, "DEPT"), answer("回答 i"));
  await screen.findByText("回答 i");
  fireEvent.click(screen.getByRole("button", { name: ui.t("master.loadMore") }));
  await ui.findStar("PROJ");
  expect(within(ui.panel()).getByText("回答 i")).toBeTruthy();
  expect(held).toHaveLength(1);
  expect(hint()).toBeNull();
});
