import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { accountInterpretWords } from "../src/accounts/account-interpret.tsx";
import { label, type Language } from "../src/ui/index.ts";
import {
  account,
  accountsUi,
  answer,
  conflict,
  type Held,
  openAccounts,
} from "./support/account-interpret-api.tsx";

// AI-27 AC5 (D1104 ⑤⑥): the accounts page's row ✦ — one test per state-table row and per async
// event a–g. Interpret replies are held until the test releases them.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = accountInterpretWords.zh;
const ui = accountsUi();
const rows = () => [account("1500"), account("1600"), account("1000", { builtin: true })];
const hint = () => screen.queryByText(zh.changed);

/** Opens `code`'s panel and sends; resolves once the request is held. */
async function sendFor(held: Held[], code: string) {
  fireEvent.click(await ui.findStar(code));
  const count = held.length;
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(count + 1));
  return held[count];
}
const release = async (request: Held | undefined, response: Response) => {
  await act(async () => request?.release(response));
};
/** Saves `code` from the editor with a new name, bumping its revision. */
async function saveEdit(code: string, name: string) {
  fireEvent.click(screen.getByRole("button", { name: `编辑 ${code}` }));
  fireEvent.change(screen.getByLabelText(label("zh", "master.name")), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: label("zh", "master.save") }));
  await screen.findByText(name);
}
/** Interprets 1500, then saves it: the state "已更新" (answer on revision 1, row on 2). */
async function outdated(held: Held[]) {
  await release(await sendFor(held, "1500"), answer("旧回答"));
  await screen.findByText("旧回答");
  await saveEdit("1500", "Renamed");
  await waitFor(() => expect(hint()).not.toBeNull());
}

describe.each(["zh", "en"] as const)("rendered list in %s", (language: Language) => {
  it("names each row's ✦, keeps the privacy line equal to the disclosure and returns focus on Esc", async () => {
    const held = openAccounts(rows(), language);
    const page = accountsUi(language);
    const star = await page.findStar("1500");
    for (const code of ["1600", "1000"])
      expect(page.star(code).getAttribute("aria-disabled")).toBeNull();
    const privacy = accountInterpretWords[language].privacy;
    expect(screen.getByText(privacy)).toBeTruthy();
    star.focus();
    fireEvent.click(star);
    const summary = within(await page.findPanel()).getByText(page.text.scopes.chartAccount.summary);
    expect(summary.textContent?.startsWith(privacy)).toBe(true);
    expect(held).toEqual([]);
    fireEvent.click(await page.findSend());
    await waitFor(() => expect(held).toHaveLength(1));
    expect(held[0]?.body).toEqual({
      ...{ company: "DEFAULT", month: "2026-01" },
      ...{ scope: { kind: "chartAccount", code: "1500", revision: 1 } },
      ...{ teaching: language === "en", language },
    });
    fireEvent.keyDown(page.panel(), { key: "Escape" });
    expect(page.panels()).toEqual([]);
    expect(document.activeElement).toBe(star);
  });
});

it("an open panel blocks the other rows until it closes; the same row's ✦ closes it", async () => {
  openAccounts(rows());
  fireEvent.click(await ui.findStar("1500"));
  await ui.findSend();
  for (const code of ["1600", "1000"]) {
    expect(ui.star(code).getAttribute("aria-disabled")).toBe("true");
    expect(ui.star(code).title).toBe(zh.other);
    fireEvent.click(ui.star(code));
  }
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("1500").getAttribute("aria-disabled")).toBeNull();
  fireEvent.click(ui.star("1500"));
  expect(ui.panels()).toEqual([]);
  expect(ui.star("1600").getAttribute("aria-disabled")).toBeNull();
});

it("while sending, its own ✦ waits too, and the panel's Cancel still works", async () => {
  const held = openAccounts(rows());
  await sendFor(held, "1500");
  expect(ui.star("1500").getAttribute("aria-disabled")).toBe("true");
  expect(ui.star("1500").title).toBe(zh.busy);
  fireEvent.click(ui.star("1500"));
  expect(ui.panels()).toHaveLength(1);
  fireEvent.click(within(ui.panel()).getByRole("button", { name: ui.text.cancel }));
  await waitFor(() => expect(ui.star("1500").getAttribute("aria-disabled")).toBeNull());
});

it("the editor and the panel stay open together; Edit follows the read-only rule, ✦ does not", async () => {
  openAccounts(rows());
  fireEvent.click(await ui.findStar("1000"));
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "编辑 1000" }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "编辑 1500" }));
  expect(screen.getByLabelText(label("zh", "master.name"))).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
});

it("a1: saving the account while its answer is pending shows the answer marked outdated", async () => {
  const held = openAccounts(rows());
  const pending = await sendFor(held, "1500");
  await saveEdit("1500", "Renamed");
  expect(screen.queryByText("回答 1")).toBeNull();
  await release(pending, answer("回答 1"));
  await screen.findByText("回答 1");
  expect(hint()).not.toBeNull();
});

it("a2: after closing X and sending Y, only Y's answer ever shows", async () => {
  const held = openAccounts(rows());
  const first = await sendFor(held, "1500");
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  expect(first?.signal.aborted).toBe(true);
  const second = await sendFor(held, "1600");
  expect(second?.body.scope.code).toBe("1600");
  await release(first, answer("X 的回答"));
  expect(screen.queryByText("X 的回答")).toBeNull();
  await release(second, answer("Y 的回答"));
  await screen.findByText("Y 的回答");
  expect(screen.queryByText("X 的回答")).toBeNull();
});

it("b: a cancelled request's late answer is dropped; the resent one is shown", async () => {
  const held = openAccounts(rows());
  const first = await sendFor(held, "1500");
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
  const held = openAccounts(rows());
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
  const held = openAccounts(rows());
  await outdated(held);
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(2));
  await release(held[1], conflict());
  await within(ui.panel()).findByRole("alert");
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(ui.star("1500").getAttribute("aria-disabled")).toBeNull();
});

it("e: an answer arriving while the editor has focus does not take focus back", async () => {
  const held = openAccounts(rows());
  const pending = await sendFor(held, "1500");
  fireEvent.click(screen.getByRole("button", { name: "编辑 1600" }));
  const name = screen.getByLabelText<HTMLInputElement>(label("zh", "master.name"));
  name.focus();
  await release(pending, answer("回答 e"));
  await screen.findByText("回答 e");
  expect(document.activeElement).toBe(name);
});

it("f: closing and reopening the same row starts blank, with no hint and no request", async () => {
  const held = openAccounts(rows());
  await outdated(held);
  fireEvent.keyDown(ui.panel(), { key: "Escape" });
  fireEvent.click(ui.star("1500"));
  await ui.findSend();
  expect(screen.queryByText("旧回答")).toBeNull();
  expect(hint()).toBeNull();
  expect(held).toHaveLength(1);
});

it("g: switching company in the app bar aborts the pending request and leaves no panel", async () => {
  const held = openAccounts(rows());
  const pending = await sendFor(held, "1500");
  const shell = document.getElementById("workspace-company") as HTMLSelectElement;
  fireEvent.change(shell, { target: { value: "AI" } });
  await ui.findStar("1001");
  await waitFor(() => expect(pending?.signal.aborted).toBe(true));
  await release(pending, answer("旧公司回答"));
  expect(ui.panels()).toEqual([]);
  expect(screen.queryByText("旧公司回答")).toBeNull();
});

it("keeps the open row mounted when it scrolls out of a virtual list", async () => {
  const many = Array.from({ length: 150 }, (_, index) => account(String(6000 + index)));
  openAccounts(many);
  fireEvent.click(await ui.findStar("6000"));
  await ui.findSend();
  const region = screen.getByRole("region", { name: label("zh", "master.title") });
  Object.defineProperty(region, "scrollTop", { configurable: true, value: 140 * 44 });
  fireEvent.scroll(region);
  await screen.findByText("6140");
  expect(screen.queryByText("6001")).toBeNull();
  expect(ui.star("6000")).toBeTruthy();
  expect(ui.panels()).toHaveLength(1);
  const body = region.querySelector("tbody") as HTMLTableSectionElement;
  const heights = [...body.rows].map((row) =>
    parseFloat(row.style.height || row.cells[0].style.height),
  );
  expect(heights.reduce((sum, height) => sum + height, 0)).toBe(150 * 44);
  const pinned = [...body.rows].findIndex((row) => row.cells[0].textContent === "6000");
  const first = Number(body.rows[pinned + 2].getAttribute("aria-rowindex")) - 2;
  expect(heights[pinned + 1]).toBe((first - 1) * 44);
});
