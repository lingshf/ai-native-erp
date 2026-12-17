import { afterEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InterpretButton } from "../src/ai-interpret/interpret-button.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import type { InterpretTarget, PanelState } from "../src/ai-interpret/use-interpret.ts";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";

// AI-27a (D1106 ⑤): the shared panel's state callback, driven by replies the test releases.
const text = interpretLabels.en;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const demo = { provider: "demo", modes: ["interpret"] };
const failure = (code: string) => ({
  code,
  messageKey: "api.error.ai.unavailable",
  params: {},
  fieldErrors: [],
  requestId: "00000000-0000-4000-8000-000000000099",
  retryable: false,
});
const targetFor = (stage: string) =>
  ({ company: "AI", month: "2026-02", scope: { kind: "statements", stage } }) as InterpretTarget;
const first = targetFor("adjusted");

/** Each interpret request waits until the test releases it with `reply(index, response)`. */
function serveHeld() {
  const held: ((response: Response) => void)[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (path) =>
      String(path) === "/api/v1/ai/status"
        ? json(demo)
        : new Promise<Response>((resolve) => held.push(resolve)),
    ),
  );
  return (index: number, response: Response) => held[index]?.(response);
}

function renderButton(target = first) {
  const seen: PanelState[] = [];
  const onPanel = (state: PanelState) => seen.push(state);
  const button = (next: InterpretTarget) => (
    <InterpretButton target={next} teaching={false} language="en" onPanel={onPanel} />
  );
  const view = render(button(target));
  return {
    last: () => seen.at(-1),
    retarget: (next: InterpretTarget) => view.rerender(button(next)),
  };
}

async function openReady() {
  fireEvent.click(screen.getByRole("button", { name: /✦ AI interpret$/u }));
  await screen.findAllByText(aiStatusLabels.en.demo);
}
const send = () => fireEvent.click(screen.getByRole("button", { name: `✦ ${text.demoSend}` }));
const findCancel = () => screen.findByRole("button", { name: text.cancel });
const findAnswer = () => screen.findByRole("article", { name: text.answer });
const answer = (words: string) => json({ status: "answer", text: words });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("reports an open idle panel and a pending send", async () => {
  serveHeld();
  const panel = renderButton();
  expect(panel.last()).toBeUndefined();
  await openReady();
  expect(panel.last()).toEqual({ open: true, pending: false, answered: null, error: null });
  send();
  await findCancel();
  expect(panel.last()).toEqual({ open: true, pending: true, answered: null, error: null });
});

it("does not adopt a late reply for the same target after cancel and resend", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  fireEvent.click(await findCancel());
  expect(panel.last()).toEqual({ open: true, pending: false, answered: null, error: null });
  send();
  await findCancel();
  expect(panel.last()).toEqual({ open: true, pending: true, answered: null, error: null });
  // The cancelled request's reply settles first; only the current request may be adopted.
  reply(0, answer("late"));
  reply(1, answer("current"));
  expect((await findAnswer()).textContent).toContain("current");
  expect(screen.queryByText("late")).toBeNull();
  expect(panel.last()).toEqual({ open: true, pending: false, answered: first, error: null });
});

it("reports the target captured at send even when the page target changed meanwhile", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  const second = targetFor("unadjusted");
  panel.retarget(second);
  reply(0, answer("ok"));
  await findAnswer();
  expect(panel.last()?.answered).toEqual(first);
  expect(panel.last()?.answered).not.toEqual(second);
});

it.each([
  ["conflict", 409, "CONFLICT"],
  ["other", 503, "AI_UNAVAILABLE"],
] as const)("keeps answered null and reports a %s failure", async (error, status, code) => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  reply(0, json(failure(code), status));
  await screen.findByRole("alert");
  expect(panel.last()).toEqual({ open: true, pending: false, answered: null, error });
});

it("reports an invalid reply as other and never as answered, even after a target change", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  panel.retarget(targetFor("unadjusted"));
  reply(0, json({ status: "invalid", issues: [{ path: [], code: "scope_too_large" }] }));
  expect((await screen.findByRole("alert")).textContent).toContain(text.invalid);
  expect(screen.queryByRole("article", { name: text.answer })).toBeNull();
  expect(panel.last()).toEqual({ open: true, pending: false, answered: null, error: "other" });
});

it("clears the answer and error when a new send starts", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  reply(0, json(failure("CONFLICT"), 409));
  await screen.findByRole("alert");
  expect(panel.last()?.error).toBe("conflict");
  send();
  await findCancel();
  expect(panel.last()).toEqual({ open: true, pending: true, answered: null, error: null });
});

it("reports a closed panel with no answer on collapse", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  reply(0, answer("ok"));
  await findAnswer();
  expect(panel.last()?.answered).toEqual(first);
  fireEvent.click(screen.getByRole("button", { name: text.collapse }));
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(panel.last()).toEqual({ open: false, pending: false, answered: null, error: null });
});

it("reports a closed panel when the button unmounts while sending", async () => {
  serveHeld();
  const panel = renderButton();
  await openReady();
  send();
  await findCancel();
  cleanup();
  expect(panel.last()).toEqual({ open: false, pending: false, answered: null, error: null });
});

// FOCUS-03 (D907) unchanged with onPanel: a click is preceded by focus, as in the browser.
function pressSend() {
  const button = screen.getByRole("button", { name: `✦ ${text.demoSend}` });
  button.focus();
  fireEvent.click(button);
}

it("moves focus to the answer when the panel still owns focus", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  pressSend();
  const cancel = await findCancel();
  expect(document.activeElement).toBe(cancel);
  reply(0, answer("ok"));
  const shown = await findAnswer();
  expect(document.activeElement).toBe(shown);
  expect(panel.last()?.answered).toEqual(first);
});

it("leaves focus outside the panel when the user moved it there while waiting", async () => {
  const reply = serveHeld();
  const panel = renderButton();
  await openReady();
  render(<button type="button">Outside</button>);
  pressSend();
  await findCancel();
  const outside = screen.getByRole("button", { name: "Outside" });
  outside.focus();
  reply(0, answer("ok"));
  await findAnswer();
  expect(document.activeElement).toBe(outside);
  expect(panel.last()?.answered).toEqual(first);
});

// D1110: a row's ✦ named by `ariaLabel` and held shut by `blocked`.
it("swallows clicks while blocked and opens once unblocked", async () => {
  serveHeld();
  const seen: PanelState[] = [];
  const button = (blocked?: string) => (
    <InterpretButton
      target={first}
      teaching={false}
      language="en"
      ariaLabel="AI interpret account 1001"
      blocked={blocked}
      onPanel={(state) => seen.push(state)}
    />
  );
  const view = render(button("Collapse the open interpretation first"));
  const opener = screen.getByRole("button", { name: "AI interpret account 1001" });
  expect(opener.getAttribute("aria-disabled")).toBe("true");
  expect(opener.getAttribute("title")).toBe("Collapse the open interpretation first");
  fireEvent.click(opener);
  expect(opener.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(seen).toEqual([]);
  expect(fetch).not.toHaveBeenCalled();
  view.rerender(button());
  expect(opener.hasAttribute("aria-disabled")).toBe(false);
  expect(opener.hasAttribute("title")).toBe(false);
  fireEvent.click(opener);
  await screen.findAllByText(aiStatusLabels.en.demo);
  expect(opener.getAttribute("aria-expanded")).toBe("true");
  expect(seen.at(-1)).toEqual({ open: true, pending: false, answered: null, error: null });
});

// D1115: `onToggle` hears each click at once, before the panel loads, and never while blocked.
it("reports each click's open state at once and nothing while blocked", () => {
  serveHeld();
  const toggles: boolean[] = [];
  const button = (blocked?: string) => (
    <InterpretButton
      target={first}
      teaching={false}
      language="en"
      blocked={blocked}
      onToggle={(open) => toggles.push(open)}
    />
  );
  const view = render(button("Collapse the open interpretation first"));
  const opener = screen.getByRole("button", { name: /AI interpret/ });
  fireEvent.click(opener);
  expect(toggles).toEqual([]);
  view.rerender(button());
  fireEvent.click(opener);
  expect(toggles).toEqual([true]);
  fireEvent.click(opener);
  expect(toggles).toEqual([true, false]);
});

// D1273 ②: a page that, as after ④d2, blocks ✦ with its waiting reason first, then on an empty input.
function BlockingPage({ toggles }: { toggles: boolean[] }) {
  const [amount, setAmount] = useState("10");
  const [pending, setPending] = useState(false);
  const blocked = pending ? "Waiting for the answer" : amount ? undefined : "Fill in the amount";
  return (
    <>
      <input
        aria-label="Amount"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <InterpretButton
        target={first}
        teaching={false}
        language="en"
        blocked={blocked}
        onPanel={(state) => setPending(state.pending)}
        onToggle={(open) => toggles.push(open)}
      />
    </>
  );
}

function renderBlockingPage() {
  const toggles: boolean[] = [];
  render(<BlockingPage toggles={toggles} />);
  const amount = screen.getByRole("textbox", { name: "Amount" });
  return {
    toggles,
    amount,
    opener: screen.getByRole("button", { name: /✦ AI interpret$/u }),
    edit(value: string) {
      amount.focus();
      fireEvent.change(amount, { target: { value } });
    },
  };
}
const interpretCalls = () =>
  vi.mocked(fetch).mock.calls.filter(([path]) => String(path) === "/api/v1/ai/interpret");

it("closes the open panel without taking focus once an input becomes invalid (f1)", async () => {
  serveHeld();
  const page = renderBlockingPage();
  await openReady();
  page.edit("");
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(page.toggles).toEqual([true, false]);
  expect(document.activeElement).toBe(page.amount);
  expect(page.opener.getAttribute("aria-disabled")).toBe("true");
  expect(page.opener.getAttribute("title")).toBe("Fill in the amount");
  fireEvent.click(page.opener);
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(interpretCalls()).toEqual([]);
});

it("keeps the panel open and the request alive behind the page's waiting reason (f2)", async () => {
  const reply = serveHeld();
  const page = renderBlockingPage();
  await openReady();
  send();
  await findCancel();
  expect(page.opener.getAttribute("title")).toBe("Waiting for the answer");
  expect(screen.getByRole("complementary")).toBeTruthy();
  reply(0, answer("ok"));
  expect((await findAnswer()).textContent).toContain("ok");
  expect(interpretCalls()[0]?.[1]?.signal?.aborted).toBe(false);
  expect(page.opener.hasAttribute("aria-disabled")).toBe(false);
  expect(page.toggles).toEqual([true]);
});

it("lets a request finish when an input fails while waiting, then closes (f8, f3)", async () => {
  const reply = serveHeld();
  const page = renderBlockingPage();
  await openReady();
  send();
  await findCancel();
  page.edit("");
  expect(screen.getByRole("complementary")).toBeTruthy();
  reply(0, answer("stale"));
  await waitFor(() => expect(screen.queryByRole("complementary")).toBeNull());
  expect(screen.queryByText("stale")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(interpretCalls()).toHaveLength(1);
  expect(interpretCalls()[0]?.[1]?.signal?.aborted).toBe(false);
  expect(page.toggles).toEqual([true, false]);
  page.edit("12");
  expect(page.opener.hasAttribute("aria-disabled")).toBe(false);
  await openReady();
  send();
  await findCancel();
  reply(1, answer("fresh"));
  expect((await findAnswer()).textContent).toContain("fresh");
  expect(page.toggles).toEqual([true, false, true]);
});

it("returns focus to ✦ when Cancel ends the wait behind an invalid input (S73 F1)", async () => {
  serveHeld();
  const page = renderBlockingPage();
  await openReady();
  send();
  const cancel = await findCancel();
  page.edit("");
  cancel.focus();
  fireEvent.click(cancel);
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(document.activeElement).toBe(page.opener);
  expect(interpretCalls()[0]?.[1]?.signal?.aborted).toBe(true);
  expect(page.toggles).toEqual([true, false]);
});
