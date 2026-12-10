// FAMA-41 (D1103): helpers shared by the revenue recognition page tests: the page in the app with
// two companies and a stubbed ✦ endpoint whose answers can be held back, the fields and ✦.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import type { revenueRecognitionEn } from "../src/revenue/revenue-recognition-labels-en.ts";
import { revenueRecognitionZh as zh } from "../src/revenue/revenue-recognition-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { company, response } from "./trade-orders-fixtures.ts";

export type Text = typeof zh | typeof revenueRecognitionEn;
type Reply = () => Promise<Response>;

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

/** An answer that arrives only when released. */
export function held(text: string) {
  let release = () => {};
  const reply: Reply = () =>
    new Promise<Response>((resolve) => {
      release = () => resolve(response({ status: "answer", text }));
    });
  return { reply, release: () => release() };
}

/** Lets held answers arrive and the page settle. */
export async function settle(release: () => void) {
  await act(async () => {
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Renders the app on the page; `query` such as `?sample=FA-21`. */
export async function open(query = "", replies: Reply[] = [], t: Text = zh) {
  window.history.replaceState(null, "", `/#/revenue-recognition${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<App />);
  await screen.findByRole("heading", { name: t["revenue.title"] });
  return fetcher;
}

export const field = (t: Text, key: "transactionPrice" | "received") =>
  screen.getByLabelText(t[`revenue.field.${key}`]) as HTMLInputElement;
export const rowField = (index: number, key: "name" | "ssp" | "method" | "progress") =>
  document.getElementById(`revenue-${index}-${key}`) as HTMLInputElement;
export const satisfiedBox = (index: number) =>
  document
    .querySelectorAll(".revenue-row")
    [index]?.querySelector('input[type="checkbox"]') as HTMLInputElement;
export const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: `✦ ${t["revenue.explain"]}` }) as HTMLButtonElement;
export const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
export const stale = () => document.querySelector(".revenue-stale")?.textContent ?? "";
export const answer = (text: string) => screen.queryByText(text);
const sendName = `✦ ${interpretLabels.zh.demoSend}`;

/** Sends from the open panel, focus first as a click does in a browser; waits for the request. */
export async function send(fetcher: Fetcher) {
  const count = sentBodies(fetcher).length;
  const button = (await screen.findByRole("button", { name: sendName })) as HTMLButtonElement;
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  button.focus();
  fireEvent.click(button);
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
