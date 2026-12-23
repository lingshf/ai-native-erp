// FAMA-84 (D1326): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g),
// plus the whole-set rule made while pending (as FA-40's). Each answer is held back and released
// by the test, so every ordering is exercised on purpose. The valid change is A1 930 (case a, a
// gain: the net liability ends at 220.00); the invalid one A1 870.001 (`invalid`, three decimal
// places); the rule A1 1,200 (case d, plan_surplus). Row h is in -loading; row i (SC cleared) in
// -state-paths.
import { fa41Contrasts } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import {
  amountsOf,
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  fixReason,
  fractionalAssets,
  fundedAssets,
  gainAssets,
  held,
  input,
  mendAssets,
  netLiability,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  resetPage,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  surplusAssets,
  switchCompany,
  tables,
  tablesOf,
  usable,
} from "./defined-benefit-plan-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(resetPage);

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const gainNetLiability = tablesOf(amountsOf(fa41Contrasts.gain))[2];

/** FA-41 answered once by the default demo answer, then case a: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-41", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  gainAssets();
  expect(stale()).toBe(zh["dbp.stale"]);
  return fetcher;
}

/** FA-41 sent with answer `text` held; returns the hold and the endpoint. */
async function pending(text: string, replies: Reply[] = []) {
  const hold = held(text);
  const fetcher = await open("?sample=FA-41", [hold.reply, ...replies]);
  await openAndSend(fetcher);
  return { hold, fetcher };
}

/**
 * FA-41 sent with answer A held, `change` (an invalid amount or the whole-set rule) made while
 * pending, then A released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const { hold, fetcher } = await pending("回答 A");
  change();
  expect(explain().title).toBe(zh["dbp.pending"]);
  await settle(hold.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(tables()).toEqual([[], [], []]);
  return fetcher;
}

describe("FAMA-84 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const { hold } = await pending("回答 A");
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["dbp.pending"]);
    gainAssets();
    expect(input("closingAssets").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(hold.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["dbp.stale"]);
    expect(netLiability()).toEqual(gainNetLiability);
    expect(usable()).toBe(true);
  });

  it("a′: A1 870.001 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await blockedWhilePending(fractionalAssets);
    expect(input("closingAssets").disabled).toBe(false);
    expectReblocked(fixReason("closingAssets"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendAssets();
    expect(usable()).toBe(true);
  });

  it("rule (case d): A1 1,200 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(surplusAssets);
    expect(rules()).toEqual([zh["dbp.rule.plan_surplus"]]);
    expectReblocked(zh["dbp.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    fundedAssets();
    expect(rules()).toEqual([]);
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
    gainAssets();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-84 ✦ async events: resends, focus and switching", () => {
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
      kind: "definedBenefitPlan",
      input: { closingAssets: "930" },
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
    const { hold } = await pending("回答 E");
    input("contributions").focus();
    await settle(hold.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("contributions"));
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
