// FAMA-61 (D1233): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is C0 → 30,000.00 (now below); the invalid one K → 0 (`out_of_range`). Row h
// is in -loading; row i (C0 cleared, `required`) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { optimalCashBalanceZh as zh } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import {
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  field,
  figures,
  halveBalance,
  held,
  holdReply,
  mendRate,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  shown,
  signals,
  stale,
  switchCompany,
  type,
  usable,
  zeroRate,
} from "./optimal-cash-balance-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-26 answered once by the default demo answer, then C0 halved: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-26", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  halveBalance();
  expect(stale()).toBe(zh["ocb.stale"]);
  return fetcher;
}

/** MA-26 sent with answer A held, K → 0 made while pending, then A released. */
async function invalidWhilePending(replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-26", [a.reply, ...replies]);
  await openAndSend(fetcher);
  zeroRate();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["ocb.stale"]);
  expect(figures()).toEqual([]);
  return fetcher;
}

/** MA-26 with T typed as `text` first, answered once by the default demo answer. */
async function answeredWithRequirement(text: string) {
  const fetcher = await open("?sample=MA-26");
  type(field("cashRequirement"), text);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-61 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-26", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ocb.pending"]);
    halveBalance();
    expect(field("currentBalance").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ocb.stale"]);
    expect(figures().at(3)?.at(-1)).toBe("4,500.00");
    expect(shown()).toContain("低于最佳现金持有量");
    expect(usable()).toBe(true);
  });

  it("a′: K → 0 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending();
    expect(field("opportunityRate").disabled).toBe(false);
    mendRate();
    expect(stale()).toBe("");
    zeroRate();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: T 360000 → 360000.000 is the same number but invalid: stale, result hidden", async () => {
    await answeredWithRequirement("360000");
    type(field("cashRequirement"), "360000.000");
    expect(stale()).toBe(zh["ocb.stale"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each(["360000.00", "0360000"])(
    "a′: T 360000 → %s is the same valid value: the answer is not stale",
    async (after) => {
      await answeredWithRequirement("360000");
      type(field("cashRequirement"), after);
      expect(stale()).toBe("");
      expect(figures()).toHaveLength(5);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it("a′: resending with K wrong is refused with an error bar; the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const fetcher = await invalidWhilePending([refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { opportunityRate: "0" } });
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-26", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-26", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    halveBalance();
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
      input: { currentBalance: "30000" },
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
    const fetcher = await open("?sample=MA-26", [e.reply]);
    await openAndSend(fetcher);
    field("conversionCost").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("conversionCost"));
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
    const fetcher = await open("?sample=MA-26", [g.reply]);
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
