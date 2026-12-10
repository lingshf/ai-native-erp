// AI-28 (D1105 §6) page tests: the FX-03 stand-in plus held interpret requests the test answers.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import type { FxRateDto } from "@erp/core/contracts";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../src/ai-panel/ai-status-labels.ts";
import { rateInterpretWords } from "../../src/fx/rate-interpret-words.ts";
import { currency, world } from "../fx-rates-fixtures.ts";
import { start } from "../fx-rates-steps.tsx";
import { response } from "../trade-orders-fixtures.ts";

export const text = interpretLabels.zh;
export const words = rateInterpretWords.zh;
type Body = { company: string; scope: { correctedByShown: number | null; version: number } };
export type Held = { body: Body; signal: AbortSignal; reply: (answer: Response) => void };

export const answer = (words: string) => response({ status: "answer", text: words });
export const failure = (status: number, code: string) =>
  response(
    {
      code,
      messageKey: "api.error.internal",
      params: {},
      fieldErrors: [],
      requestId: "00000000-0000-4000-8000-000000000002",
      retryable: false,
    },
    status,
  );

/**
 * Opens `/fx-rates` on USD spot over `rates`; interpret requests wait in `held` until answered
 * (an abort rejects them, as fetch does), and rate-list reads wait while `lists.hold` is set.
 */
export function startInterpret(rates: FxRateDto[], codes = [currency("USD")]) {
  const held: Held[] = [];
  const lists = { hold: null as Promise<unknown> | null };
  const requests = start("?currency=USD", codes, () => {
    world.rates = rates;
  });
  const inner = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const { pathname } = new URL(input, "http://localhost");
    if (pathname === "/api/v1/ai/status")
      return Promise.resolve(response({ provider: "demo", modes: ["interpret"] }));
    if (pathname === "/api/v1/ai/interpret")
      return new Promise<Response>((reply, reject) => {
        const signal = init?.signal as AbortSignal;
        signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        held.push({ body: JSON.parse(String(init?.body)), signal, reply });
      });
    const list = pathname.endsWith("/fx-rates") && (init?.method ?? "GET") === "GET";
    return (list && lists.hold ? lists.hold : Promise.resolve()).then(() => inner(input, init));
  });
  return { requests, held, lists };
}

export const star = (validFrom: string, version: number) =>
  screen.findByRole("button", { name: words.name(validFrom, version) });
export const panel = () => screen.queryByRole("complementary", { name: text.title });
export const shownAnswer = () => screen.queryByRole("article", { name: text.answer });

/** Presses the row's ✦ and waits for the panel to know it may send. */
export async function openRow(validFrom: string, version: number) {
  fireEvent.click(await star(validFrom, version));
  const aside = await screen.findByRole("complementary", { name: text.title });
  await within(aside).findAllByText(aiStatusLabels.zh.demo);
  return aside;
}

/** Sends from the open panel and waits for the request to be held. */
export async function send(held: Held[]) {
  const count = held.length;
  const aside = panel() as HTMLElement;
  fireEvent.click(within(aside).getByRole("button", { name: `✦ ${text.demoSend}` }));
  await waitFor(() => expect(held).toHaveLength(count + 1));
  return held[count] as Held;
}

/** Opens the row, sends and returns the held request. */
export async function interpret(held: Held[], validFrom: string, version: number) {
  await openRow(validFrom, version);
  return send(held);
}

export const notice = (words: string) => screen.queryByText(words);
