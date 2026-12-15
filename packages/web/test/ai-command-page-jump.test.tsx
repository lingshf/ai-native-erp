// NAV-01e (D1218): the command bar lists the menu pages matching its prompt and opens them, with or
// without AI; ✦ stays the way on when nothing matches. Keys, focus and leave guards are in
// ai-command-page-keys.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { matchNav } from "../src/app/nav-match.ts";
import { navLinks } from "../src/app/nav-state.ts";
import { labelOf } from "../src/app/navigation.ts";
import { label } from "../src/ui/index.ts";
import {
  address,
  bar,
  firstPage,
  installDialogStubs,
  json,
  openBar,
  pageLinks,
  pages,
  pagesShown,
  pressEnter,
  prompt,
  text,
  type,
  workspace,
} from "./support/command-bar-workspace.tsx";

installDialogStubs();

describe("AI not set up (e1)", () => {
  it.each(["off", "failed"] as const)("finds and opens pages, status %s", async (status) => {
    workspace({ status });
    await openBar(status, "银行");
    expect(within(bar()).getByLabelText<HTMLInputElement>(text.month).disabled).toBe(true);
    expect(bar().querySelector(".ai-command-examples")).toBeNull();
    expect(within(bar()).getByText(text.offJump, { exact: false })).toBeTruthy();
    expect(within(bar()).getByRole("link", { name: aiStatusLabels.zh.off })).toBeTruthy();
    expect(pageLinks().map((link) => link.textContent)).toContain(
      label("zh", "shell.bankStatements"),
    );
    const first = firstPage().getAttribute("href");
    pressEnter();
    expect(address().textContent).toBe(first);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says no page matches and Enter does nothing", async () => {
    workspace({ status: "off" });
    await openBar("off", "zzqx");
    expect(within(pages()).getByRole("status").textContent).toBe(text.pagesNone);
    expect(pressEnter()).toBe(true);
    expect(address().textContent).toBe("/journals?company=B");
    expect(document.activeElement).toBe(prompt());
  });
});

describe("AI ready (e2) and loading (e3)", () => {
  it("lists pages, yet Enter and ✦ still send the prompt as before", async () => {
    const api = workspace({ status: "ready" });
    await openBar("ready", "银行");
    expect(pageLinks().length).toBeGreaterThan(0);
    expect(pressEnter()).toBe(true);
    expect(address().textContent).toBe("/journals?company=B");
    fireEvent.click(within(bar()).getByRole("button", { name: /✦/ }));
    await waitFor(() =>
      expect(api.asked).toEqual([{ company: "B", month: expect.any(String), prompt: "银行" }]),
    );
    expect(pagesShown()).toBe(false);
    await api.answer(json({ status: "unsupported", reason: "no" }));
    await waitFor(() => expect(prompt().disabled).toBe(false));
    expect(pagesShown()).toBe(false);
  });

  it("keeps ✦ as the way on when no page matches", async () => {
    workspace({ status: "ready" });
    await openBar("ready", "zzqx");
    expect(within(pages()).getByRole("status").textContent).toBe(text.pagesNone);
    expect(within(bar()).getByRole<HTMLButtonElement>("button", { name: /✦/ }).disabled).toBe(
      false,
    );
  });

  it("disables the prompt and lists no pages while the status loads", async () => {
    workspace({ status: "loading" });
    await openBar("loading", "银行");
    expect(prompt().disabled).toBe(true);
    expect(pagesShown()).toBe(false);
  });
});

describe("the same pages and addresses as the sidebar (e4)", () => {
  it("lists the first five matches in order and counts the rest", async () => {
    workspace({ status: "off" });
    await openBar("off");
    const query = "报表";
    const matches = matchNav(query);
    expect(matches.length).toBeGreaterThan(5);
    type(query);
    expect(pageLinks().map((link) => link.textContent)).toEqual(
      matches.slice(0, 5).map(({ item }) => label("zh", labelOf(item))),
    );
    expect(within(bar()).getByText(text.pagesMore.replace("{n}", `${matches.length - 5}`)));
  });

  it.each([
    ["no company", "/journals"],
    ["a company", "/journals?company=B"],
    ["a snapshot report", "/reports/trial?company=B&asOf=2026-01-31"],
  ])("links every menu page as the sidebar does, at %s", async (_, at) => {
    workspace({ status: "off", at });
    await openBar("off");
    const hrefOf = (links: Iterable<HTMLAnchorElement>, name: string) =>
      Array.from(links)
        .find((link) => link.textContent === name)
        ?.getAttribute("href");
    const sidebarLinks = screen.getByRole("navigation").querySelectorAll("a");
    const names = navLinks().map((item) => label("zh", labelOf(item)));
    const inBar = names.map((name) => {
      type(name);
      return hrefOf(document.querySelectorAll<HTMLAnchorElement>(".ai-command-pages a"), name);
    });
    expect(inBar).toEqual(names.map((name) => hrefOf(sidebarLinks, name)));
    expect(inBar).not.toContain(undefined);
  });
});
