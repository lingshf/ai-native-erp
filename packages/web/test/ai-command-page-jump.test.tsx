// NAV-01e (D1218): the command bar lists the menu pages matching its prompt and opens them, with or
// without AI; ✦ stays the way on when nothing matches.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { aiCommandLabels } from "../src/ai-command/ai-command-labels.ts";
import { AskAiButton } from "../src/ai-command/ask-ai-button.tsx";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { linkKeep } from "../src/app/nav-href.ts";
import { matchNav } from "../src/app/nav-match.ts";
import { groupId, navLinks } from "../src/app/nav-state.ts";
import { labelOf, navigation } from "../src/app/navigation.ts";
import { Sidebar } from "../src/app/Sidebar.tsx";
import { useOrderLeaveGuard } from "../src/trade-orders/use-order-leave-guard.ts";
import { label } from "../src/ui/index.ts";

const text = aiCommandLabels.zh;

// jsdom lacks modal dialogs; the command bar only needs `open` to follow showModal / close.
const { showModal, close } = HTMLDialogElement.prototype;
beforeAll(() => {
  const setOpen = (open: boolean) =>
    function (this: HTMLDialogElement) {
      this.open = open;
    };
  Object.assign(HTMLDialogElement.prototype, { showModal: setOpen(true), close: setOpen(false) });
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, { showModal, close }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const company = {
  code: "B",
  name: "B Co",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
};
const aiStatus = {
  ready: () => json({ provider: "demo", modes: ["intent"] }),
  off: () => json({ provider: "off", modes: [] }),
  failed: () => json({}, 500),
  loading: () => new Promise<Response>(() => {}),
};
type AiStatus = keyof typeof aiStatus;

/** Stubs the API; returns the intent request bodies and the hook that answers them. */
function stubApi(status: AiStatus) {
  const asked: unknown[] = [];
  let answer = (_: Response) => {};
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url, init) => {
      const path = new URL(String(url), "http://localhost").pathname;
      if (path === "/api/v1/ai/status") return aiStatus[status]();
      if (path === "/api/v1/companies") return json({ items: [company], nextCursor: null });
      if (path === "/api/v1/ai/intent") {
        asked.push(JSON.parse(String(init?.body)));
        return new Promise<Response>((resolve) => {
          answer = resolve;
        });
      }
      return json({}, 404);
    }),
  );
  return { asked, answer: (response: Response) => act(() => answer(response)) };
}

function Address() {
  const { pathname, search, key } = useLocation();
  return (
    <p data-testid="address" data-key={key}>
      {pathname + search}
    </p>
  );
}

/** The sidebar as the workspace renders it, every group expanded so each menu link is there. */
function WorkspaceSidebar() {
  const { pathname, search } = useLocation();
  const { keep, reportSearch } = linkKeep(pathname, search);
  const expanded = navigation.filter(({ heading }) => heading).map(groupId);
  return (
    <Sidebar
      language="zh"
      pathname={pathname}
      keep={keep}
      reportSearch={reportSearch}
      nav={{ expanded, favorites: [], recent: [] }}
      onNav={() => {}}
    />
  );
}

function UnsavedPage() {
  useOrderLeaveGuard({ busy: false, unsaved: true }, "leave?");
  return null;
}

type Setup = { status: AiStatus; at?: string; unsaved?: boolean };
function workspace({ status, at = "/journals?company=B", unsaved = false }: Setup) {
  const api = stubApi(status);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <AskAiButton language="zh" />
        <WorkspaceSidebar />
        <main id="workspace-main" tabIndex={-1} />
        {unsaved && <UnsavedPage />}
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return api;
}

const address = () => screen.getByTestId("address");
const bar = () => screen.getByRole("dialog", { name: text.title });
const prompt = () => within(bar()).getByLabelText<HTMLInputElement>(text.prompt);
const pageRegion = { name: text.pages };
const pages = () => within(bar()).getByRole("region", pageRegion);
const pagesShown = () => within(bar()).queryByRole("region", pageRegion) !== null;
const pageLinks = () => within(pages()).getAllByRole("link");
const firstPage = () => pageLinks()[0] as HTMLAnchorElement;
const type = (value: string) => fireEvent.change(prompt(), { target: { value } });
const pressEnter = () => fireEvent.keyDown(prompt(), { key: "Enter" });

/** Opens the bar with `typed` and waits until the AI status has been read. */
async function openBar(status: AiStatus, typed = "") {
  act(() => void dispatchEvent(new CustomEvent("ask-ai", { detail: typed })));
  await screen.findByRole("dialog", { name: text.title });
  if (status === "loading") return;
  await waitFor(() => expect(prompt().disabled).toBe(false));
}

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
