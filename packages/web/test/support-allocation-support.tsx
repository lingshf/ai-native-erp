// FAMA-42 (D1120): helpers shared by the support allocation page tests: the page in the app with
// two companies and a stubbed ✦ endpoint whose answers can be held back, the fields and ✦.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import type { supportAllocationEn } from "../src/management/support-allocation-labels-en.ts";
import { supportAllocationZh as zh } from "../src/management/support-allocation-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { company, response } from "./trade-orders-fixtures.ts";

export type Text = typeof zh | typeof supportAllocationEn;
export type Reply = () => Promise<Response>;
type AppComponent = typeof App;

const interpretPath = "/api/v1/ai/interpret";
export const companies = [company, { ...company, code: "BRANCH", name: "Branch" }];

/** The app's API: two companies, ✦ ready, and each interpret answer taken from `replies` in turn. */
export function serve(replies: Reply[] = []) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: companies, nextCursor: null });
    if (url.pathname === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === interpretPath)
      return (replies.shift() ?? (async () => response({ status: "answer", text: "演示解读" })))();
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
export type Fetcher = ReturnType<typeof serve>;

/** What the page sent to ✦, in order. */
export const sentBodies = (fetcher: Fetcher) =>
  fetcher.mock.calls
    .filter(([url, init]) => String(url) === interpretPath && init?.method === "POST")
    .map(([, init]) => JSON.parse(String(init?.body)) as { company: string; scope: unknown });
export const signals = (fetcher: Fetcher) =>
  fetcher.mock.calls
    .filter(([url]) => String(url) === interpretPath)
    .map(([, init]) => init?.signal as AbortSignal);

/** A reply, made by `make`, that arrives only when released. */
export function holdReply(make: () => Response) {
  let release = () => {};
  const reply: Reply = () =>
    new Promise<Response>((resolve) => {
      release = () => resolve(make());
    });
  return { reply, release: () => release() };
}
/** An answer `text` that arrives only when released. */
export const held = (text: string) => holdReply(() => response({ status: "answer", text }));
/** The server's reply to input with field issues: 400, and no AI call. */
export const refusal = () =>
  response(
    {
      code: "INVALID_REQUEST",
      messageKey: "api.error.invalidRequest",
      params: {},
      fieldErrors: [],
      requestId: "00000000-0000-4000-8000-000000000042",
    },
    400,
  );
/** Lets held answers (or a held module) arrive and the page settle. */
export async function settle(release: () => void) {
  await act(async () => {
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Renders the app on the page; `query` such as `?sample=MA-17`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/support-allocation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["support.title"] });
  return fetcher;
}

/** Support department `s` (0-based): its cost, or its share to support `S{j+1}` or production `P{j+1}`. */
export const cost = (s: number) =>
  document.getElementById(`support-s${s}-cost`) as HTMLInputElement;
export const share = (s: number, kind: "toServices" | "toProduction", j: number) =>
  document.getElementById(`support-s${s}-${kind}-${j}`) as HTMLInputElement;
export const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
export const button = (name: string) =>
  screen.queryByRole("button", { name }) as HTMLButtonElement | null;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["support.explain"] }) as HTMLButtonElement;
export const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
export const panelAlert = () => within(panel() as HTMLElement).findByRole("alert");
export const stale = () => document.querySelector(".support-stale")?.textContent ?? "";
export const answer = (text: string) => screen.queryByText(text);
export const comparison = () => document.querySelector(".support-table");
export const shownText = () => document.querySelector(".support")?.textContent ?? "";
const sendName = `✦ ${interpretLabels.zh.demoSend}`;

/** Sends from the open panel, focus first as a click does in a browser; waits for the request. */
export async function send(fetcher: Fetcher) {
  const count = sentBodies(fetcher).length;
  const sendButton = (await screen.findByRole("button", { name: sendName })) as HTMLButtonElement;
  await vi.waitFor(() => expect(sendButton.disabled).toBe(false));
  sendButton.focus();
  fireEvent.click(sendButton);
  await vi.waitFor(() => expect(sentBodies(fetcher)).toHaveLength(count + 1));
}

/** Opens the panel with ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}

export const collapse = () =>
  fireEvent.click(screen.getByRole("button", { name: interpretLabels.zh.collapse }));
export const cancel = () =>
  fireEvent.click(screen.getByRole("button", { name: interpretLabels.zh.cancel }));
export const switchCompany = (code: string) =>
  fireEvent.change(document.getElementById("ledger-company") as HTMLSelectElement, {
    target: { value: code },
  });
/** Moves the support department labelled `label` (e.g. "S2 供电") up one place: a valid change. */
export const moveUp = (label: string) =>
  fireEvent.click(
    screen.getByRole("button", { name: zh["support.moveUpLabel"].replace("{code}", label) }),
  );
/** S1's share to P1 from 50 to 40: its row adds up to 90 %, a field issue. */
export const breakRow = () => type(share(0, "toProduction", 0), "40");
export const mendRow = () => type(share(0, "toProduction", 0), "50");
