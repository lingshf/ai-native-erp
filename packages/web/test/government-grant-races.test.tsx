// FAMA-52 (D1173 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2, c–g
// and i). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is n 10 → 7; the invalid ones G → 1,200,000.01 (`grant_exceeds`) and
// C → 1.234 (`invalid`). Row h (the panel module still loading) is in -loading.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { governmentGrantZh as zh } from "../src/government-grant/government-grant-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  cancel,
  collapse,
  explain,
  field,
  held,
  holdReply,
  mendGrant,
  open,
  openAndSend,
  overGrant,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  shorten,
  signals,
  stale,
  switchCompany,
  type,
  usable,
  yearCount,
  yearOf,
} from "./government-grant-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-26 answered once by the default demo answer, then n moved to 7: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-26", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  shorten();
  expect(stale()).toBe(zh["gg.stale"]);
  return fetcher;
}

/** FA-26 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-26", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["gg.stale"]);
  expect(yearCount()).toBe(0);
  return fetcher;
}

/** ✦ is blocked by the problem again and a click opens nothing. */
function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["gg.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

describe("FAMA-52 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-26", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["gg.pending"]);
    shorten();
    expect(field("life").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["gg.stale"]);
    expect(yearCount()).toBe(7);
    expect(yearOf(1)?.[0]).toBe("171,428.57");
    expect(usable()).toBe(true);
  });

  it("a′: grant_exceeds made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(overGrant);
    expect(field("grant").disabled).toBe(false);
    mendGrant();
    expect(stale()).toBe("");
    overGrant();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // "10.00" and "01200000.00" read as the answered value but are refused: still stale (QA #940).
  it.each([
    ["cost", "1.234"],
    ["life", "10.00"],
    ["cost", "01200000.00"],
  ] as const)(
    "a′: resending %s %s is refused with an error bar; the old answer hides at once",
    async (name, text) => {
      const refused = holdReply(refusal);
      const fetcher = await invalidWhilePending(() => type(field(name), text), [refused.reply]);
      await send(fetcher);
      expect(answer("回答 A")).toBeNull();
      expect(stale()).toBe("");
      await settle(refused.release);
      expect((await panelAlert()).textContent).toBeTruthy();
      expect(answer("回答 A")).toBeNull();
      const resent = sentBodies(fetcher).at(-1)?.scope as { input: Record<string, string> };
      expect(resent.input[name]).toBe(text);
    },
  );

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-26", [a.reply, b.reply]);
    await openAndSend(fetcher);
    cancel();
    await send(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    expect(busy()).toBe(true);
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });

  it("b2: collapsing aborts A; after a changed input only B's answer ever shows", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-26", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    shorten();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });

  it("c: resending after a change hides the notice and the old answer from the start", async () => {
    const c = held("回答 C");
    const fetcher = await staleAnswer([demo, c.reply]);
    await send(fetcher);
    expect(stale()).toBe("");
    expect(answer("演示解读")).toBeNull();
    await settle(c.release);
    expect(await screen.findByText("回答 C")).toBeTruthy();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { life: "7" } });
  });

  it("d: a failed resend after a change shows the error, no answer, no notice; ✦ usable", async () => {
    const fetcher = await staleAnswer([demo, async () => response({}, 500)]);
    await send(fetcher);
    expect(await panelAlert()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("e: focus moved to a field while pending stays there when the answer lands", async () => {
    const e = held("回答 E");
    const fetcher = await open("?sample=FA-26", [e.reply]);
    await openAndSend(fetcher);
    field("grant").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("grant"));
  });

  it("f: collapsing and reopening leaves an empty panel, no notice and no request", async () => {
    const fetcher = await staleAnswer([]);
    collapse();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher)).toHaveLength(1);
  });

  it("g: switching company while pending aborts the request and shows no panel or answer", async () => {
    const g = held("回答 G");
    const fetcher = await open("?sample=FA-26", [g.reply]);
    await openAndSend(fetcher);
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    expect(panel()).toBeNull();
    await settle(g.release);
    expect(answer("回答 G")).toBeNull();
    expect(panel()).toBeNull();
    expect(usable()).toBe(true);
  });

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    // A real click focuses the button first; jsdom's click does not.
    [
      "✦",
      () => {
        explain().focus();
        fireEvent.click(explain());
      },
    ],
  ])(
    "i: closing the panel with %s after grant_exceeds blocks ✦ again until it is mended",
    async (_how, close) => {
      const fetcher = await open("?sample=FA-26");
      await openAndSend(fetcher);
      await screen.findByText("演示解读");
      overGrant();
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked();
      mendGrant();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
