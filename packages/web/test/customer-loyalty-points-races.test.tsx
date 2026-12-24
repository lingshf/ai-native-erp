// FAMA-92 (D1347): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g),
// plus the whole-set rule made while pending. Each answer is held back and released by the test,
// so every ordering is exercised on purpose. The valid change is P 120,000 (case f, a premium);
// the invalid ones P "100,000" and N "10000.0" (`invalid`); the rule E 10,001 (x1,
// expected_exceeds_granted), recovered by E 9,500. Row h is in -loading; row i (Q cleared) in
// -state-paths.
import { fa45Contrasts, fa45CustomerLoyaltyPoints as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  cancel,
  collapse,
  commaPrice,
  decimalPoints,
  expectReblocked,
  explain,
  fixReason,
  held,
  input,
  mendExpected,
  open,
  openAndSend,
  overExpected,
  panel,
  panelAlert,
  premiumPrice,
  type Reply,
  resetPage,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  tables,
  tablesOf,
  type,
  usable,
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const premiumTables = tablesOf(fa45Contrasts.f ?? sample);

/** FA-45 answered once by the default demo answer, then case f: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-45", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  premiumPrice();
  expect(stale()).toBe(zh["clp.stale"]);
  return fetcher;
}

/** FA-45 sent with answer `text` held; returns the hold and the endpoint. */
async function pending(text: string, replies: Reply[] = []) {
  const hold = held(text);
  const fetcher = await open("?sample=FA-45", [hold.reply, ...replies]);
  await openAndSend(fetcher);
  return { hold, fetcher };
}

/**
 * FA-45 sent with answer A held, `change` (an invalid input or a whole-set rule) made while
 * pending, then A released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const { hold, fetcher } = await pending("回答 A");
  change();
  expect(explain().title).toBe(zh["clp.pending"]);
  await settle(hold.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(tables()).toEqual([]);
  return fetcher;
}

describe("FAMA-92 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const { hold } = await pending("回答 A");
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["clp.pending"]);
    premiumPrice();
    expect(input("contractPrice").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(hold.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["clp.stale"]);
    expect(tables()).toEqual(premiumTables);
    expect(usable()).toBe(true);
  });

  it('a′: P "100,000" made while pending closes the panel once A lands; ✦ waits for the mend', async () => {
    const fetcher = await blockedWhilePending(commaPrice);
    expect(input("contractPrice").disabled).toBe(false);
    expectReblocked(fixReason("contractPrice"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    type(input("contractPrice"), "100000.00");
    expect(usable()).toBe(true);
  });

  it('a′: N "10000.0" made while pending closes the panel once A lands; ✦ names 授予积分数', async () => {
    const fetcher = await blockedWhilePending(decimalPoints);
    expectReblocked("先修正“授予积分数”。");
    expect(sentBodies(fetcher)).toHaveLength(1);
    type(input("pointsGranted"), "10000");
    expect(usable()).toBe(true);
  });

  it("rule (x1): E 10,001 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(overExpected);
    expect(rules()).toEqual([zh["clp.rule.expected_exceeds_granted"]]);
    expectReblocked(zh["clp.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendExpected();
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
    premiumPrice();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-92 ✦ async events: resends, focus and switching", () => {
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
      kind: "customerLoyaltyPoints",
      input: { contractPrice: "120000" },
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
    input("pointsRedeemed").focus();
    await settle(hold.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("pointsRedeemed"));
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
