// FAMA-56 (D1195 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2 and
// c–g). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is g → 3.00 (CAPM now higher); the invalid ones Rm → 2.00
// (`below_risk_free`) and β → 5.01 (`out_of_range`). Row h is in -loading; row i (P0 cleared,
// `required`) in -state.
import type { CostOfCapitalField } from "@erp/core/contracts/cost-of-capital";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { costOfCapitalZh as zh } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  betaTooHigh,
  cancel,
  collapse,
  estimates,
  expectReblocked,
  explain,
  field,
  held,
  holdReply,
  lowerGrowth,
  marketBelowRiskFree,
  mendMarket,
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
} from "./cost-of-capital-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-23 answered once by the default demo answer, then g lowered: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-23", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  lowerGrowth();
  expect(stale()).toBe(zh["coc.stale"]);
  return fetcher;
}

/** MA-23 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-23", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["coc.stale"]);
  expect(estimates()).toEqual([]);
  return fetcher;
}

/** MA-23 with `field` typed as `text` first, answered once by the default demo answer. */
async function answeredWith(name: CostOfCapitalField, text: string) {
  const fetcher = await open("?sample=MA-23");
  type(field(name), text);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-56 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-23", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["coc.pending"]);
    lowerGrowth();
    expect(field("growth").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["coc.stale"]);
    expect(estimates()[1]).toEqual([zh["coc.ddmRow"], "9.00%", "7.20%"]);
    expect(screen.getByText(/CAPM 估计 10\.20% 高于股利增长模型估计 9\.00%/u)).toBeTruthy();
    expect(usable()).toBe(true);
  });

  it("a′: Rm 2.00 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(marketBelowRiskFree);
    expect(field("marketReturn").disabled).toBe(false);
    mendMarket();
    expect(stale()).toBe("");
    marketBelowRiskFree();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: β 1.20 → 1.200 is the same number but invalid: stale, result hidden, ✦ still collapses", async () => {
    await answeredWith("beta", "1.20");
    type(field("beta"), "1.200");
    expect(stale()).toBe(zh["coc.stale"]);
    expect(estimates()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each([
    ["beta", "1.2", "1.20"],
    ["debtValue", "4000000", "4000000.00"],
  ] as const)(
    "a′: %s %s → %s is the same valid value: the answer is not stale",
    async (name, before, after) => {
      await answeredWith(name, before);
      type(field(name), after);
      expect(stale()).toBe("");
      expect(estimates()).toHaveLength(2);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it.each([
    ["Rm", marketBelowRiskFree, { marketReturn: "2.00" }],
    ["β", betaTooHigh, { beta: "5.01" }],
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
    const fetcher = await open("?sample=MA-23", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-23", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    lowerGrowth();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { growth: "3.00" } });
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
    const fetcher = await open("?sample=MA-23", [e.reply]);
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
    const fetcher = await open("?sample=MA-23", [g.reply]);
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
