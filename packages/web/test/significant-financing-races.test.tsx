// FAMA-98 (D1364): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid changes are n 1 (case b, the expedient) and advance payment of K 1,000,000 (case a);
// the invalid ones K "1,210,000" (`invalid`) and n 2.5 (n3). There is no whole-set rule to break.
// Row h is in -loading; row i (K cleared) in -state-paths.
import { fa48Contrasts, fa48SignificantFinancing as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import {
  answer,
  cancel,
  collapse,
  commaConsideration,
  expectReblocked,
  explain,
  fixReason,
  halfYear,
  held,
  input,
  noFinancing,
  open,
  openAndSend,
  panel,
  panelAlert,
  radio,
  type Reply,
  resetPage,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  tables,
  tablesOf,
  toAdvance,
  type,
  usable,
} from "./significant-financing-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(resetPage);

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-48 answered once by the default demo answer, then case b: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-48", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  noFinancing();
  expect(stale()).toBe(zh["sfc.stale"]);
  return fetcher;
}

/** FA-48 sent with answer `text` held; returns the hold and the endpoint. */
async function pending(text: string, replies: Reply[] = []) {
  const hold = held(text);
  const fetcher = await open("?sample=FA-48", [hold.reply, ...replies]);
  await openAndSend(fetcher);
  return { hold, fetcher };
}

/** A valid `change` while A is pending: A lands late, as stale, beside `expected` tables. */
async function staleWhilePending(change: () => void, expected: ReturnType<typeof tablesOf>) {
  const { hold } = await pending("回答 A");
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["sfc.pending"]);
  change();
  expect(answer("回答 A")).toBeNull();
  await settle(hold.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["sfc.stale"]);
  expect(tables()).toEqual(expected);
  expect(usable()).toBe(true);
}

/**
 * FA-48 sent with answer A held, an invalid `change` made while pending, then A released: the
 * panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const { hold, fetcher } = await pending("回答 A");
  change();
  expect(explain().title).toBe(zh["sfc.pending"]);
  await settle(hold.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(tables()).toEqual([]);
  return fetcher;
}

describe("FAMA-98 ✦ async events", () => {
  it("a: a valid change (n 1) while pending shows the late answer as stale", async () => {
    await staleWhilePending(noFinancing, tablesOf(fa48Contrasts.b ?? sample));
    expect(input("years").disabled).toBe(false);
  });

  it("a: switching to advance (case a) while pending shows the late answer as stale", async () => {
    await staleWhilePending(toAdvance, tablesOf(fa48Contrasts.a ?? sample));
    expect(radio("advance").checked).toBe(true);
    expect(radio("advance").disabled).toBe(false);
  });

  it('a′: K "1,210,000" while pending closes the panel once A lands; ✦ waits', async () => {
    const fetcher = await blockedWhilePending(commaConsideration);
    expect(input("consideration").disabled).toBe(false);
    expectReblocked(fixReason("consideration"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    type(input("consideration"), "1210000");
    expect(usable()).toBe(true);
  });

  it("a′: n 2.5 made while pending closes the panel once A lands; ✦ names 间隔年数", async () => {
    const fetcher = await blockedWhilePending(halfYear);
    expectReblocked("先修正“间隔年数”。");
    expect(sentBodies(fetcher)).toHaveLength(1);
    type(input("years"), "2");
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const b = held("回答 B");
    const { hold: a, fetcher } = await pending("回答 A", [b.reply]);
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
    const b = held("回答 B");
    const { hold: a, fetcher } = await pending("回答 A", [b.reply]);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    noFinancing();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-98 ✦ async events: resends, focus and switching", () => {
  it("c: resending after a change hides the notice and the old answer from the start", async () => {
    const c = held("回答 C");
    const fetcher = await staleAnswer([demo, c.reply]);
    await send(fetcher);
    expect(stale()).toBe("");
    expect(answer("演示解读")).toBeNull();
    await settle(c.release);
    expect(await screen.findByText("回答 C")).toBeTruthy();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      kind: "significantFinancing",
      input: { years: "1" },
    });
  });

  it("d: a failed resend after a change shows the error, no answer or notice", async () => {
    const fetcher = await staleAnswer([demo, async () => response({}, 500)]);
    await send(fetcher);
    expect(await panelAlert()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("e: focus moved to a field while pending stays there when the answer lands", async () => {
    const { hold } = await pending("回答 E");
    input("discountRate").focus();
    await settle(hold.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("discountRate"));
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

  it("g: switching company while pending aborts; no panel or answer", async () => {
    const { hold, fetcher } = await pending("回答 G");
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    expect(panel()).toBeNull();
    await settle(hold.release);
    expect(answer("回答 G")).toBeNull();
    expect(panel()).toBeNull();
    expect(usable()).toBe(true);
  });
});
