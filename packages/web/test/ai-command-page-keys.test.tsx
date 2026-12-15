// NAV-01e (D1218): keys, focus and leave guards of the command bar's page matches, and the clicks
// that leave the browser to open a page elsewhere.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { label } from "../src/ui/index.ts";
import {
  address,
  bar,
  firstPage,
  installDialogStubs,
  openBar,
  pageLinks,
  pages,
  pressEnter,
  prompt,
  text,
  workspace,
} from "./support/command-bar-workspace.tsx";

installDialogStubs();

describe("keys and focus (e5)", () => {
  const focusable = (dialog: HTMLElement) =>
    Array.from(
      dialog.querySelectorAll("a[href],button:not(:disabled),input:not(:disabled),summary"),
    );

  it("tabs through close, guide, prompt and pages with AI not set up; ↓ moves to the first page", async () => {
    workspace({ status: "off" });
    await openBar("off", "银行");
    const dialog = bar();
    expect(focusable(dialog)).toEqual([
      within(dialog).getByRole("button", { name: text.close }),
      within(dialog).getByRole("link", { name: aiStatusLabels.zh.off }),
      prompt(),
      ...pageLinks(),
    ]);
    fireEvent.keyDown(prompt(), { key: "ArrowDown" });
    expect(document.activeElement).toBe(firstPage());
  });

  it("tabs through close, scope, month, prompt, examples, pages and ✦ with AI ready", async () => {
    workspace({ status: "ready" });
    await openBar("ready", "银行");
    const dialog = bar();
    expect(focusable(dialog)).toEqual([
      within(dialog).getByRole("button", { name: text.close }),
      dialog.querySelector("summary"),
      within(dialog).getByLabelText(text.month),
      prompt(),
      ...dialog.querySelectorAll(".ai-command-examples button"),
      ...pageLinks(),
      within(dialog).getByRole("button", { name: /✦/ }),
    ]);
  });

  it("closes on opening a page and focuses the main area; Esc returns to the opener", async () => {
    workspace({ status: "ready" });
    const opener = screen.getByRole("button", { name: /✦/ });
    opener.focus();
    await openBar("ready", "银行");
    fireEvent.keyDown(bar(), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(opener);
    await openBar("ready", "银行");
    fireEvent.click(firstPage());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(address().textContent).toMatch(/^\/bank-statements/);
    expect(document.activeElement).toBe(document.getElementById("workspace-main"));
  });

  it("does not open the open page again", async () => {
    workspace({ status: "off", at: "/bank-statements?company=B" });
    const before = address().dataset.key;
    await openBar("off", "银行对账单");
    fireEvent.click(
      within(pages()).getByRole("link", { name: label("zh", "shell.bankStatements") }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(address().dataset.key).toBe(before);
  });
});

describe("leave guards (e6)", () => {
  const jumps = {
    click: () => fireEvent.click(firstPage()),
    Enter: pressEnter,
  };
  it.each(Object.keys(jumps) as (keyof typeof jumps)[])("asks first on %s", async (way) => {
    workspace({ status: "off", unsaved: true });
    await openBar("off", "银行");
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    jumps[way]();
    expect(confirm).toHaveBeenCalledOnce();
    expect(address().textContent).toBe("/journals?company=B");
    expect(prompt().value).toBe("银行");
    confirm.mockReturnValue(true);
    jumps[way]();
    expect(address().textContent).toMatch(/^\/bank-statements/);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("clicks that open a page elsewhere", () => {
  /** jsdom cannot open a tab: note whether the page cancelled the click, then stop jsdom's own. */
  function watchClicks() {
    const cancelled: boolean[] = [];
    const watch = (event: MouseEvent) => {
      cancelled.push(event.defaultPrevented);
      event.preventDefault();
    };
    addEventListener("click", watch);
    onTestFinished(() => removeEventListener("click", watch));
    return cancelled;
  }

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["⌘", { metaKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["middle", { button: 1 }],
  ])("leaves the bar, focus and address alone on a %s click", async (_, modifiers) => {
    workspace({ status: "off", at: "/bank-statements?company=B" });
    await openBar("off", "银行");
    const cancelled = watchClicks();
    const focused = document.activeElement;
    for (const link of pageLinks()) fireEvent.click(link, modifiers);
    expect(cancelled).toEqual(pageLinks().map(() => false));
    expect(screen.queryByRole("dialog")).not.toBeNull();
    expect(document.activeElement).toBe(focused);
    expect(address().textContent).toBe("/bank-statements?company=B");
  });
});
