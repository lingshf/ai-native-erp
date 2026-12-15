// FAMA-60 (D1232): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is proposed C → 1,964,000.01 (now keep); the invalid one current p → 50 with no
// discount (`share_without_discount`). Row h is in -loading; row i (current S cleared,
// `required`) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { creditPolicyZh as zh } from "../src/credit-policy/credit-policy-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  field,
  figures,
  held,
  holdReply,
  mendShare,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  raiseCost,
  refusal,
  send,
  sentBodies,
  settle,
  shareWithoutDiscount,
  shown,
  signals,
  stale,
  switchCompany,
  type,
  usable,
} from "./credit-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-25 answered once by the default demo answer, then C raised: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-25", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  raiseCost();
  expect(stale()).toBe(zh["cp.stale"]);
  return fetcher;
}

/** MA-25 sent with answer A held, p → 50 made while pending, then A released. */
async function invalidWhilePending(replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-25", [a.reply, ...replies]);
  await openAndSend(fetcher);
  shareWithoutDiscount();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["cp.stale"]);
  expect(figures()).toEqual([]);
  return fetcher;
}

/** MA-25 with current S typed as `text` first, answered once by the default demo answer. */
async function answeredWithSales(text: string) {
  const fetcher = await open("?sample=MA-25");
  type(field("current.sales"), text);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-60 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-25", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["cp.pending"]);
    raiseCost();
    expect(field("proposed.collectionCost").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["cp.stale"]);
    expect(figures().at(-1)?.at(-1)).toBe("−0.01");
    expect(shown()).toContain("应维持现行信用政策");
    expect(usable()).toBe(true);
  });

  it("a′: p → 50 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending();
    expect(field("current.discountShare").disabled).toBe(false);
    mendShare();
    expect(stale()).toBe("");
    shareWithoutDiscount();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: S 24000000 → 24000000.000 is the same number but invalid: stale, result hidden", async () => {
    await answeredWithSales("24000000");
    type(field("current.sales"), "24000000.000");
    expect(stale()).toBe(zh["cp.stale"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each(["24000000.00", "024000000"])(
    "a′: S 24000000 → %s is the same valid value: the answer is not stale",
    async (after) => {
      await answeredWithSales("24000000");
      type(field("current.sales"), after);
      expect(stale()).toBe("");
      expect(figures()).toHaveLength(6);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it("a′: resending with p wrong is refused with an error bar; the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const fetcher = await invalidWhilePending([refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      input: { current: { discountShare: "50" } },
    });
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-25", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-25", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    raiseCost();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      input: { proposed: { collectionCost: "1964000.01" } },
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
    const fetcher = await open("?sample=MA-25", [e.reply]);
    await openAndSend(fetcher);
    field("capitalCostRate").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("capitalCostRate"));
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
    const fetcher = await open("?sample=MA-25", [g.reply]);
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
