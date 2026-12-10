// D1124: the shared ✦'s `abortKey`. A changed value cancels the open panel's request still out, as
// its Cancel button does, and the panel stays; the first mount and an unchanged value do nothing.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { InterpretButton } from "../src/ai-interpret/interpret-button.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import type { InterpretTarget, PanelState } from "../src/ai-interpret/use-interpret.ts";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { answerReply, heldReplies } from "./support/interpret-hold.ts";
import { response } from "./trade-orders-fixtures.ts";

const text = interpretLabels.en;
const target = {
  company: "AI",
  month: "2026-02",
  scope: { kind: "statements", stage: "adjusted" },
} as InterpretTarget;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** The button with `abortKey` (or none), its interpret replies held; a rerender changes the key. */
function renderHeld(abortKey?: number) {
  const held = heldReplies();
  const fetcher = vi.fn<typeof fetch>(async (path) =>
    String(path) === "/api/v1/ai/status"
      ? response({ provider: "demo", modes: ["interpret"] })
      : held.reply(),
  );
  vi.stubGlobal("fetch", fetcher);
  const seen: PanelState[] = [];
  const button = (key?: number) => (
    <InterpretButton
      target={target}
      teaching={false}
      language="en"
      abortKey={key}
      onPanel={(state) => seen.push(state)}
    />
  );
  const view = render(button(abortKey));
  return {
    held,
    last: () => seen.at(-1),
    signal: () =>
      fetcher.mock.calls.find(([path]) => String(path).includes("interpret"))?.[1]?.signal,
    rekey: (key?: number) => view.rerender(button(key)),
  };
}

async function openAndSend() {
  fireEvent.click(screen.getByRole("button", { name: /✦ AI interpret$/u }));
  await screen.findAllByText(aiStatusLabels.en.demo);
  fireEvent.click(screen.getByRole("button", { name: `✦ ${text.demoSend}` }));
  await screen.findByRole("button", { name: text.cancel });
}

it("cancels the pending request when the key changes, and keeps the panel open", async () => {
  const button = renderHeld(0);
  await openAndSend();
  button.rekey(1);
  expect(button.signal()?.aborted).toBe(true);
  expect(button.last()).toEqual({ open: true, pending: false, answered: null, error: null });
  expect(screen.getByRole("complementary", { name: text.title })).toBeTruthy();
  await button.held.arrive(0, answerReply("late"));
  expect(screen.queryByText("late")).toBeNull();
});

it.each([
  ["the same key again", 0, 0],
  ["no key at all", undefined, undefined],
])("leaves the request alone with %s", async (_, first, next) => {
  const button = renderHeld(first);
  await openAndSend();
  button.rekey(next);
  expect(button.signal()?.aborted).toBe(false);
  expect(button.last()?.pending).toBe(true);
  await button.held.arrive(0, answerReply("kept"));
  expect(await screen.findByText("kept")).toBeTruthy();
});

it("does not cancel on the panel's first mount, even with a key already non-zero", async () => {
  const button = renderHeld(3);
  await openAndSend();
  expect(button.signal()?.aborted).toBe(false);
  expect(button.last()?.pending).toBe(true);
});
