import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import {
  appliedNotice,
  chooseParty,
  ids,
  mockApi,
  stored,
  suggest,
  t,
  tick,
  zh,
} from "./support/settlement-ai.ts";

// AI-08 (D866) review 6162152584: an answer only reaches the draft scope it was asked for, the
// draft lock covers Replace, and the page-top notice lives exactly as long as the suggested items.
function gate() {
  let open = () => {};
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}
const party = (code: string) =>
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: code } });
const panelOf = () => screen.getByRole("region", { name: `✦ ${zh.title}` });

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-settlements");
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("AI settlement suggestion guards (AI-08)", () => {
  it("drops V1's answer once the draft moves to V2, whether it came before or after", async () => {
    const late = gate();
    mockApi(undefined, ["match"], { suggest: late.promise });
    render(<App />);
    await chooseParty();
    late.open();
    const panel = await suggest();
    party("V2");
    expect(within(panel).queryByRole("button", { name: zh.apply })).toBeNull();
    expect(within(panel).queryByText("先到期先核")).toBeNull();
    expect(stored().items).toEqual([]);

    vi.unstubAllGlobals();
    const held = gate();
    mockApi(undefined, ["match"], { suggest: held.promise });
    party("V1");
    fireEvent.click(within(panel).getByRole("button", { name: `✦ ${zh.send}` }));
    await within(panel).findByText(t("ai.pending"));
    party("V2");
    await act(async () => held.open());
    await waitFor(() => expect(within(panel).queryByText(t("ai.pending"))).toBeNull());
    expect(within(panel).queryByRole("button", { name: zh.apply })).toBeNull();
    expect(stored()).toMatchObject({ party: "V2", items: [] });
  });

  it("keeps Replace behind the draft lock while a manual preview runs, then clears busy", async () => {
    const running = gate();
    mockApi(undefined, ["match"], { preview: running.promise });
    render(<App />);
    await chooseParty();
    tick(0);
    const before = stored();
    const panel = await suggest();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    const confirm = within(panel).getByRole("alertdialog", { name: zh.replace });
    fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
    const replace = within(confirm).getByRole("button", { name: t("journal.replace") });
    await waitFor(() => expect(replace.matches(":disabled")).toBe(true));
    fireEvent.click(replace);
    expect(stored()).toEqual(before);
    await act(async () => running.open());
    const save = screen.getByRole("button", { name: t("tset.confirm") });
    await waitFor(() => expect(save.matches(":disabled")).toBe(false));
    expect(stored()).toEqual(before);
    fireEvent.click(within(panelOf()).getByRole("button", { name: t("journal.replace") }));
    expect(stored().items.map((line) => line.itemId)).toEqual(ids);
  });

  it("keeps the page-top notice after Esc until the suggested items change", async () => {
    mockApi();
    render(<App />);
    await chooseParty();
    const panel = await suggest();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    const notice = screen.getByText(appliedNotice);
    expect(panel.contains(notice)).toBe(false);
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("region", { name: `✦ ${zh.title}` })).toBeNull();
    expect(screen.getByText(appliedNotice)).not.toBeNull();
    expect(stored().items.map((line) => line.itemId)).toEqual(ids);
    tick(0);
    expect(screen.queryByText(appliedNotice)).toBeNull();
  });
});
