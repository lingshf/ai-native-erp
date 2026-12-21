// FAMA-73 (D1299): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is w 30 and g 0 (case a: the forecast years dominate); the invalid one
// w 10.001 (`invalid`, three decimal places). Row h is in -loading; row i (ND cleared) and n4 in
// -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
import {
  amount,
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  fixReason,
  fractionalWacc,
  held,
  highWacc,
  input,
  mendWacc,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  usable,
  valuation,
} from "./enterprise-valuation-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-32 answered once by the default demo answer, then case a: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-32", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  highWacc();
  expect(stale()).toBe(zh["ev.stale"]);
  return fetcher;
}

/**
 * MA-32 sent with answer A held, w 10.001 typed while pending, then A released: the panel closes
 * (D1273 ②), so A never shows.
 */
async function invalidWhilePending() {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-32", [a.reply]);
  await openAndSend(fetcher);
  fractionalWacc();
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(valuation()).toEqual([]);
  return fetcher;
}

describe("FAMA-73 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-32", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ev.pending"]);
    highWacc();
    expect(input("wacc").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ev.stale"]);
    expect(amount(6)).toBe("2,453.65");
    expect(usable()).toBe(true);
  });

  it("a′: w 10.001 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await invalidWhilePending();
    expect(input("wacc").disabled).toBe(false);
    expectReblocked(fixReason("wacc"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendWacc();
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-32", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-32", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    highWacc();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-73 ✦ async events: resends, focus and switching", () => {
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
      input: { wacc: "30", growthRate: "0" },
    });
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
    const fetcher = await open("?sample=MA-32", [e.reply]);
    await openAndSend(fetcher);
    input("netDebt").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("netDebt"));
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
    const fetcher = await open("?sample=MA-32", [g.reply]);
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
});
