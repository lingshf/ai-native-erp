// AI-30 (D1122): interpret replies held back in sending order, shared by the ✦ race tests of the
// business events, variable costing and depreciation pages.
import { act, fireEvent } from "@testing-library/react";
import type { Mock } from "vitest";
import { company, response } from "../trade-orders-fixtures.ts";

/** Lets pending fetches, their parsing and the renders they cause finish. */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

export const answerReply = (text: string) => response({ status: "answer", text });
export const failedReply = () => response({}, 500);

/** Each interpret request waits until the test lets its reply arrive, by sending order. */
export function heldReplies() {
  const waiting: ((reply: Response) => void)[] = [];
  return {
    /** The fake API's interpret reply: a promise the test resolves later. */
    reply: () => new Promise<Response>((resolve) => waiting.push(resolve)),
    sent: () => waiting.length,
    /** Lets the `index`th request's reply arrive, then lets the page settle. */
    arrive: (index: number, reply: Response) =>
      act(async () => {
        waiting[index]?.(reply);
        await settle();
      }),
  };
}

/** Routes the cvp-stub fetcher's interpret requests through `held`; every other path as before. */
export function holdInterpret(fetcher: Mock<typeof fetch>, held: ReturnType<typeof heldReplies>) {
  const served = fetcher.getMockImplementation() as typeof fetch;
  fetcher.mockImplementation((path, init) =>
    String(path) === "/api/v1/ai/interpret" ? held.reply() : served(path, init),
  );
}

/** The signal of the last interpret request the fetcher saw. */
export const lastInterpretSignal = (fetcher: Mock<typeof fetch>) =>
  fetcher.mock.calls.filter(([path]) => String(path).includes("/api/v1/ai/interpret")).at(-1)?.[1]
    ?.signal as AbortSignal;

/** Moves the app to `hash` as typing an address would. */
export const visit = (hash: string) =>
  act(() => {
    window.location.hash = hash;
  });

/** Picks another company in the shell's company switch. */
export const switchCompany = (code: string) =>
  fireEvent.change(document.getElementById("workspace-company") as HTMLSelectElement, {
    target: { value: code },
  });

/** Adds the company OTHER to the cvp-stub fetcher's company list; call before rendering. */
export function withOtherCompany(fetcher: Mock<typeof fetch>) {
  const served = fetcher.getMockImplementation() as typeof fetch;
  const companies = [company, { ...company, code: "OTHER", name: "Other" }];
  fetcher.mockImplementation(async (path, init) =>
    new URL(String(path), "http://localhost").pathname === "/api/v1/companies"
      ? response({ items: companies, nextCursor: null })
      : served(path, init),
  );
}
