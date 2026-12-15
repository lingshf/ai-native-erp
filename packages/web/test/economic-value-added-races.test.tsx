// FAMA-57 (D1213 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2 and
// c–g). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is W → 15.00 (value now destroyed); the invalid ones
// C → 100,000,000.00 (`capital_not_positive`) and T → 50.01 (`out_of_range`). Row h is in
// -loading; row i (NI cleared, `required`) in -state.
import type { EconomicValueAddedField } from "@erp/core/contracts/economic-value-added";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { economicValueAddedZh as zh } from "../src/economic-value-added/economic-value-added-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  taxTooHigh,
  cancel,
  collapse,
  figures,
  expectReblocked,
  explain,
  field,
  figureOf,
  held,
  holdReply,
  raiseRate,
  capitalNotPositive,
  mendConstruction,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  type,
  usable,
} from "./economic-value-added-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-24 answered once by the default demo answer, then W raised: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-24", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  raiseRate();
  expect(stale()).toBe(zh["eva.stale"]);
  return fetcher;
}

/** MA-24 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-24", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["eva.stale"]);
  expect(figures()).toEqual([]);
  return fetcher;
}

/** MA-24 with `field` typed as `text` first, answered once by the default demo answer. */
async function answeredWith(name: EconomicValueAddedField, text: string) {
  const fetcher = await open("?sample=MA-24");
  type(field(name), text);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-57 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-24", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eva.pending"]);
    raiseRate();
    expect(field("costRate").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["eva.stale"]);
    expect(figureOf(zh["eva.evaRow"])).toBe("−1,000,000.00");
    expect(screen.getByText(/有会计利润但没有创造价值/u)).toBeTruthy();
    expect(usable()).toBe(true);
  });

  it("a′: C 100,000,000.00 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(capitalNotPositive);
    expect(field("construction").disabled).toBe(false);
    mendConstruction();
    expect(stale()).toBe("");
    capitalNotPositive();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: T 25.00 → 25.000 is the same number but invalid: stale, result hidden, ✦ still collapses", async () => {
    await answeredWith("taxRate", "25.00");
    type(field("taxRate"), "25.000");
    expect(stale()).toBe(zh["eva.stale"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each([
    ["taxRate", "25", "25.00"],
    ["equity", "60000000", "60000000.00"],
  ] as const)(
    "a′: %s %s → %s is the same valid value: the answer is not stale",
    async (name, before, after) => {
      await answeredWith(name, before);
      type(field(name), after);
      expect(stale()).toBe("");
      expect(figures()).toHaveLength(6);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it.each([
    ["C", capitalNotPositive, { construction: "100000000.00" }],
    ["T", taxTooHigh, { taxRate: "50.01" }],
  ] as const)(
    "a′: resending with %s wrong is refused with an error bar; the old answer hides at once",
    async (_name, change, sent) => {
      const refused = holdReply(refusal);
      const fetcher = await invalidWhilePending(change, [refused.reply]);
      await send(fetcher);
      expect(answer("回答 A")).toBeNull();
      expect(stale()).toBe("");
      await settle(refused.release);
      expect((await panelAlert()).textContent).toBeTruthy();
      expect(answer("回答 A")).toBeNull();
      expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: sent });
    },
  );

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-24", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-24", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    raiseRate();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { costRate: "15.00" } });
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
    const fetcher = await open("?sample=MA-24", [e.reply]);
    await openAndSend(fetcher);
    field("taxRate").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("taxRate"));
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
    const fetcher = await open("?sample=MA-24", [g.reply]);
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
