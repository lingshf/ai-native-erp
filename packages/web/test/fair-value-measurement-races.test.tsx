// FAMA-82 (D1321): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g),
// plus the whole-set rule made while pending (as MA-37's). Each answer is held back and released by
// the test, so every ordering is exercised on purpose. The valid change is market A as the
// principal market (case a: 24.00 replaces 23.00); the invalid one PA 26.001 (`invalid`, three
// decimal places); the rule TA 2 (case d, markets_tied). Row h is in -loading; row i (PB cleared)
// in -state-paths.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import {
  answer,
  cancel,
  choosePrincipalA,
  collapse,
  comparison,
  expectReblocked,
  explain,
  fixReason,
  fractionalPrice,
  held,
  input,
  measurement,
  mendPrice,
  open,
  openAndSend,
  panel,
  panelAlert,
  principalMeasurement,
  type Reply,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  tieMarkets,
  usable,
} from "./fair-value-measurement-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-40 answered once by the default demo answer, then case a: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-40", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  choosePrincipalA();
  expect(stale()).toBe(zh["fvm.stale"]);
  return fetcher;
}

/**
 * FA-40 sent with answer A held, `change` (an invalid amount or the whole-set rule) made while
 * pending, then A released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-40", [a.reply]);
  await openAndSend(fetcher);
  change();
  expect(explain().title).toBe(zh["fvm.pending"]);
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(comparison()).toEqual([]);
  return fetcher;
}

describe("FAMA-82 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-40", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["fvm.pending"]);
    choosePrincipalA();
    expect(input("principalMarket").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["fvm.stale"]);
    expect(measurement()).toEqual(principalMeasurement);
    expect(usable()).toBe(true);
  });

  it("a′: PA 26.001 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await blockedWhilePending(fractionalPrice);
    expect(input("priceA").disabled).toBe(false);
    expectReblocked(fixReason("priceA"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendPrice();
    expect(usable()).toBe(true);
  });

  it("rule (case d): TA 2 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(tieMarkets);
    expect(rules()).toEqual([zh["fvm.rule.markets_tied"]]);
    expectReblocked(zh["fvm.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    choosePrincipalA();
    expect(rules()).toEqual([]);
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-40", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-40", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    choosePrincipalA();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-82 ✦ async events: resends, focus and switching", () => {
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
      input: { principalMarket: "A" },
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
    const fetcher = await open("?sample=FA-40", [e.reply]);
    await openAndSend(fetcher);
    input("priceB").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("priceB"));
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
    const fetcher = await open("?sample=FA-40", [g.reply]);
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
