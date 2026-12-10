// AI-30 (D1122 §5): the events detail's ✦ through `onToggle`/`onPanel` against the async events ×
// state table, rows a, a′, b, d, e, f and g. A status refresh while a request is out is in
// business-events-interpret-refresh.test.tsx (i, k); row c is in business-events-interpret.test.tsx;
// row h in business-events-interpret-loading.test.tsx.
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  answerReply,
  failedReply,
  lastInterpretSignal,
  switchCompany,
} from "./support/interpret-hold.ts";
import {
  cancel,
  changed,
  openPanel,
  openQueued,
  panel,
  refresh,
  send,
  text,
  toggle,
} from "./support/business-event-interpret-held.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

describe("events ✦ on panel reports (AI-30, D1122 §5)", () => {
  it("a: a refresh while the request is out: the answer shows, marked against the status sent", async () => {
    const queued = await openQueued();
    await openPanel();
    await send(queued.held, 1);
    await refresh(queued, "withdrawn");
    await queued.held.arrive(0, answerReply("在途解读"));
    expect(within(panel() as HTMLElement).getByText("在途解读")).toBeTruthy();
    expect(changed()).toBeTruthy();
  });

  it("a′: a refresh with the panel open and nothing sent marks it (E1)", async () => {
    const queued = await openQueued();
    await openPanel();
    await refresh(queued, "withdrawn");
    expect(panel()).toBeTruthy();
    expect(changed()).toBeTruthy();
    expect(queued.held.sent()).toBe(0);
  });

  it("b: sent, cancelled, refreshed and sent again: only the second answer, against its status", async () => {
    const queued = await openQueued();
    await openPanel();
    await send(queued.held, 1);
    cancel();
    await refresh(queued, "withdrawn");
    expect(changed()).toBeTruthy();
    await send(queued.held, 2);
    expect(changed()).toBeNull();
    await queued.held.arrive(0, answerReply("第一次解读"));
    expect(screen.queryByText("第一次解读")).toBeNull();
    await queued.held.arrive(1, answerReply("第二次解读"));
    expect(screen.getByText("第二次解读")).toBeTruthy();
    expect(changed()).toBeNull();
  });

  it("d: marked, then sent again and failed: the mark goes as it is sent, an error bar, ✦ usable", async () => {
    const queued = await openQueued();
    await openPanel();
    await send(queued.held, 1);
    await queued.held.arrive(0, answerReply("旧解读"));
    await refresh(queued, "withdrawn");
    expect(changed()).toBeTruthy();
    await send(queued.held, 2);
    expect(changed()).toBeNull();
    expect(screen.queryByText("旧解读")).toBeNull();
    await queued.held.arrive(1, failedReply());
    expect(within(panel() as HTMLElement).getByRole("alert")).toBeTruthy();
    expect(changed()).toBeNull();
    expect(toggle().matches(":disabled")).toBe(false);
  });

  it("e: focus moved to a page input while waiting stays there when the answer arrives (FOCUS-03)", async () => {
    const queued = await openQueued();
    await openPanel();
    await send(queued.held, 1);
    const filter = document.querySelector<HTMLSelectElement>(".jv-status select");
    expect(filter).not.toBeNull();
    act(() => filter?.focus());
    await queued.held.arrive(0, answerReply("焦点解读"));
    expect(screen.getByText("焦点解读")).toBeTruthy();
    expect(document.activeElement).toBe(filter);
  });

  it("f: answered, collapsed and reopened: an empty panel, no mark, nothing sent", async () => {
    const queued = await openQueued();
    await openPanel();
    await send(queued.held, 1);
    await queued.held.arrive(0, answerReply("收起前解读"));
    act(() => toggle().click());
    expect(panel()).toBeNull();
    await openPanel();
    expect(within(panel() as HTMLElement).getByText(text.empty)).toBeTruthy();
    expect(screen.queryByText("收起前解读")).toBeNull();
    expect(changed()).toBeNull();
    expect(queued.held.sent()).toBe(1);
  });

  it("g: another company chosen while out: no panel or answer there, the request aborted", async () => {
    const queued = await openQueued(true);
    await openPanel();
    await send(queued.held, 1);
    switchCompany("OTHER");
    await waitFor(() => expect(lastInterpretSignal(queued.fetchMock).aborted).toBe(true));
    expect(panel()).toBeNull();
    await queued.held.arrive(0, answerReply("旧公司解读"));
    expect(screen.queryByText("旧公司解读")).toBeNull();
    expect(panel()).toBeNull();
  });
});
