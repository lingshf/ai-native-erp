// FAMA-78 (D1312): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is K 40 (case a: the call is in the money, C 21.17); the invalid one r 3.001
// (`invalid`, three decimal places); case x, r 25, breaks the whole-set rule while pending: the
// waiting reason comes first, the out-of-scope reason once the answer lands. Row h is in -loading;
// row i (K cleared) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import {
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  fixReason,
  fractionalRate,
  held,
  input,
  mendRate,
  open,
  openAndSend,
  panel,
  panelAlert,
  rateAtUpMove,
  type Reply,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  strikeInTheMoney,
  switchCompany,
  usable,
  valuation,
  valueAt,
} from "./option-valuation-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-35 answered once by the default demo answer, then case a: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-35", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  strikeInTheMoney();
  expect(stale()).toBe(zh["ov.stale"]);
  return fetcher;
}

/**
 * MA-35 sent with answer A held, `change` made while pending — ✦ still says it is waiting — then A
 * released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-35", [a.reply]);
  await openAndSend(fetcher);
  change();
  expect(explain().title).toBe(zh["ov.pending"]);
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(valuation()).toEqual([]);
  return fetcher;
}

describe("FAMA-78 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-35", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ov.pending"]);
    strikeInTheMoney();
    expect(input("strikePrice").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ov.stale"]);
    expect(valueAt(6)).toBe("21.17");
    expect(usable()).toBe(true);
  });

  it("a′: r 3.001 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await blockedWhilePending(fractionalRate);
    expect(input("riskFreeRate").disabled).toBe(false);
    expectReblocked(fixReason("riskFreeRate"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("x: r 25 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(rateAtUpMove);
    expect(rules()).toEqual([zh["ov.rule.rate_not_below_up_move"]]);
    expectReblocked(zh["ov.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRate();
    expect(rules()).toEqual([]);
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-35", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-35", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    strikeInTheMoney();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-78 ✦ async events: resends, focus and switching", () => {
  it("c: resending after a change hides the notice and the old answer from the start", async () => {
    const c = held("回答 C");
    const fetcher = await staleAnswer([demo, c.reply]);
    await send(fetcher);
    expect(stale()).toBe("");
    expect(answer("演示解读")).toBeNull();
    await settle(c.release);
    expect(await screen.findByText("回答 C")).toBeTruthy();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { strikePrice: "40" } });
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
    const fetcher = await open("?sample=MA-35", [e.reply]);
    await openAndSend(fetcher);
    input("strikePrice").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("strikePrice"));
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
    const fetcher = await open("?sample=MA-35", [g.reply]);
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
