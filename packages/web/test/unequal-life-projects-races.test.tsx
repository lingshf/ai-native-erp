// FAMA-97 (D1362): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is b (IB 140,000: project B is chosen); the invalid one the cost of capital
// "10%" (`invalid`, no sign); case x1, nB 3, breaks the whole-set rule while pending: the
// waiting reason comes first, the out-of-scope reason once the answer lands. Row h is in
// -loading; row i (IA cleared) in -state-paths. As FAMA-95's gradual-supply-races.test.tsx.
import { ma45Contrasts } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import {
  answer,
  breakRule,
  cancel,
  collapse,
  choiceChange,
  expectReblocked,
  explain,
  fixReason,
  held,
  input,
  mendRate,
  mendRule,
  open,
  openAndSend,
  panel,
  panelAlert,
  percentRate,
  type Reply,
  resultTable,
  rowsOf,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  tables,
  usable,
} from "./unequal-life-projects-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const { agreesB } = ma45Contrasts;

/** MA-45 answered once by the default demo answer, then b: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-45", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  choiceChange();
  expect(stale()).toBe(zh["ulp.stale"]);
  return fetcher;
}

/**
 * MA-45 sent with answer A held, `change` made while pending — ✦ still says it is waiting — then A
 * released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-45", [a.reply]);
  await openAndSend(fetcher);
  change();
  expect(explain().title).toBe(zh["ulp.pending"]);
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(tables()).toEqual([]);
  return fetcher;
}

describe("FAMA-97 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-45", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ulp.pending"]);
    choiceChange();
    expect(input("investmentB").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ulp.stale"]);
    expect(resultTable()).toEqual(rowsOf(agreesB));
    expect(usable()).toBe(true);
  });

  it("a′: k 10% made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await blockedWhilePending(percentRate);
    expect(input("discountRate").disabled).toBe(false);
    expectReblocked(fixReason("discountRate"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("rule (case x1): nB 3 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(breakRule);
    expect(rules()).toEqual([zh["ulp.rule.same_life"]]);
    expectReblocked(zh["ulp.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRule();
    expect(rules()).toEqual([]);
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-45", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-45", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    choiceChange();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-97 ✦ async events: resends, focus and switching", () => {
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
      input: { investmentB: agreesB.inputs.investmentB },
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
    const fetcher = await open("?sample=MA-45", [e.reply]);
    await openAndSend(fetcher);
    input("lifeB").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("lifeB"));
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
    const fetcher = await open("?sample=MA-45", [g.reply]);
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
