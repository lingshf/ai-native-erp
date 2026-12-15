// NAV-01e (D1218): a workspace with the ✦ command bar, the sidebar and the main area, for the page
// matches tests (ai-command-page-jump, ai-command-page-keys).
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, beforeAll, expect, vi } from "vitest";
import { aiCommandLabels } from "../../src/ai-command/ai-command-labels.ts";
import { AskAiButton } from "../../src/ai-command/ask-ai-button.tsx";
import { linkKeep } from "../../src/app/nav-href.ts";
import { groupId } from "../../src/app/nav-state.ts";
import { navigation } from "../../src/app/navigation.ts";
import { Sidebar } from "../../src/app/Sidebar.tsx";
import { useOrderLeaveGuard } from "../../src/trade-orders/use-order-leave-guard.ts";

export const text = aiCommandLabels.zh;

/** jsdom lacks modal dialogs; the command bar only needs `open` to follow showModal / close. */
export function installDialogStubs() {
  const { showModal, close } = HTMLDialogElement.prototype;
  beforeAll(() => {
    const setOpen = (open: boolean) =>
      function (this: HTMLDialogElement) {
        this.open = open;
      };
    Object.assign(HTMLDialogElement.prototype, { showModal: setOpen(true), close: setOpen(false) });
  });
  afterAll(() => Object.assign(HTMLDialogElement.prototype, { showModal, close }));
}

export const json = (body: unknown, status = 200) =>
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
export function workspace({ status, at = "/journals?company=B", unsaved = false }: Setup) {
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

export const address = () => screen.getByTestId("address");
export const bar = () => screen.getByRole("dialog", { name: text.title });
export const prompt = () => within(bar()).getByLabelText<HTMLInputElement>(text.prompt);
const pageRegion = { name: text.pages };
export const pages = () => within(bar()).getByRole("region", pageRegion);
export const pagesShown = () => within(bar()).queryByRole("region", pageRegion) !== null;
export const pageLinks = () => within(pages()).getAllByRole("link");
export const firstPage = () => pageLinks()[0] as HTMLAnchorElement;
export const type = (value: string) => fireEvent.change(prompt(), { target: { value } });
export const pressEnter = () => fireEvent.keyDown(prompt(), { key: "Enter" });

/** Opens the bar with `typed` and waits until the AI status has been read. */
export async function openBar(status: AiStatus, typed = "") {
  act(() => void dispatchEvent(new CustomEvent("ask-ai", { detail: typed })));
  await screen.findByRole("dialog", { name: text.title });
  if (status === "loading") return;
  await waitFor(() => expect(prompt().disabled).toBe(false));
}
