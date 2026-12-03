import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { settlementAiLabels } from "../src/trade-settlements/settlement-ai-labels.ts";
import { label, preferenceStorageKey } from "../src/ui/index.ts";
import {
  aiButton,
  appliedNotice,
  chooseParty,
  ids,
  mockApi,
  previewId,
  stored,
  suggest,
  t,
  tick,
  zh,
} from "./support/settlement-ai.ts";

// AI-08 (D866) AC7/AC8: putting a suggestion into the selection is the manual tick, in the same
// sessionStorage draft; a non-empty selection asks first; Esc returns focus to the button.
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

describe("AI settlement suggestion (AI-08)", () => {
  it("puts the candidate in as the manual tick would, keeps the draft's paymentId and survives a reload", async () => {
    const asked = mockApi();
    const view = render(<App />);
    expect(screen.queryByRole("button", { name: `✦ ${zh.title}` })).toBeNull();
    await chooseParty();
    tick(0);
    tick(1);
    const manual = stored();
    tick(0);
    tick(1);
    expect(stored().items).toEqual([]);
    const panel = await suggest();
    expect(asked).toEqual([
      {
        ...{ company: "DEFAULT", side: "AP", party: "V1", currency: "CNY" },
        ...{ date: manual.accountingDate, amount: "169.50", language: "zh" },
      },
    ]);
    expect(within(panel).getByText("169.50")).not.toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    expect(stored()).toEqual(manual);
    expect(stored().paymentId).not.toBe(previewId);
    expect(screen.getByText(appliedNotice)).not.toBeNull();
    expect(asked).toHaveLength(1);
    view.unmount();
    render(<App />);
    await screen.findByText("INV-1");
    expect(stored()).toEqual(manual);
    expect(screen.getByLabelText<HTMLInputElement>(`${t("tset.select")} INV-2`).checked).toBe(true);
  });

  it("asks before replacing a selection, keeps it on cancel, and Esc returns focus to the button", async () => {
    mockApi();
    render(<App />);
    await chooseParty();
    tick(0);
    const before = stored();
    const panel = await suggest();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    const confirm = within(panel).getByRole("alertdialog", { name: zh.replace });
    fireEvent.click(within(confirm).getByRole("button", { name: t("master.cancel") }));
    expect(stored()).toEqual(before);
    expect(within(panel).queryByRole("alertdialog")).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    fireEvent.click(within(panel).getByRole("button", { name: t("journal.replace") }));
    expect(stored().items.map((line) => line.itemId)).toEqual(ids);
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("region", { name: `✦ ${zh.title}` })).toBeNull();
    expect(document.activeElement).toBe(aiButton());
  });

  it("shows invalid reasons and the unconfigured state without changing the selection", async () => {
    const stale = "api.error.tradeDocument.stale";
    const issues = [
      { path: ["items", 1], code: "exceeds_remaining" },
      { path: [], code: stale },
    ];
    mockApi({ status: "invalid", issues });
    const view = render(<App />);
    await chooseParty();
    fireEvent.click(aiButton());
    const panel = await screen.findByRole("region", { name: `✦ ${zh.title}` });
    fireEvent.change(within(panel).getByLabelText(zh.amount), { target: { value: "1" } });
    const send = within(panel).getByRole("button", { name: `✦ ${zh.send}` });
    await waitFor(() => expect(send.matches(":disabled")).toBe(false));
    fireEvent.click(send);
    expect(await within(panel).findByText(zh.issues[stale] ?? "")).not.toBeNull();
    expect(within(panel).getByText(t("ai.response"))).not.toBeNull();
    expect(stored().items).toEqual([]);
    view.unmount();
    vi.unstubAllGlobals();
    mockApi(undefined, ["draft"]);
    render(<App />);
    await screen.findByText("INV-1");
    fireEvent.click(aiButton());
    const off = await screen.findByRole("region", { name: `✦ ${zh.title}` });
    await within(off).findByRole("link");
    expect(within(off).getByLabelText<HTMLInputElement>(zh.amount).disabled).toBe(true);
  });

  it("speaks English with the same keys in both languages", async () => {
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({ language: "en", theme: "green", teaching: false }),
    );
    mockApi();
    render(<App />);
    await screen.findByText("INV-1");
    fireEvent.change(screen.getByLabelText(label("en", "tinv.party")), { target: { value: "V1" } });
    const en = settlementAiLabels.en;
    fireEvent.click(screen.getByRole("button", { name: `✦ ${en.title}` }));
    const panel = await screen.findByRole("region", { name: `✦ ${en.title}` });
    expect(within(panel).getByLabelText(en.amount)).not.toBeNull();
    const keys = (value: object) => Object.keys(value).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(en.issues)).toEqual(keys(zh.issues));
  });
});
