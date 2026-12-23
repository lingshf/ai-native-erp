// FAMA-91 (D1341): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is b (EQ 3,000,000: the trough ratio falls to 0.75, an aggressive strategy);
// the invalid one EQ "4,000,000" (`invalid`, a group separator); case x1, LA 7,500,000.01, breaks
// the whole-set rule while pending: the waiting reason comes first, the out-of-scope reason once
// the answer lands. Row h is in -loading; row i (EQ cleared) in -state-paths. As FAMA-89's
// managerial-statement-analysis-races.test.tsx.
import { ma42Contrasts } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  aggressiveChange,
  answer,
  breakRule,
  cancel,
  collapse,
  commaEquity,
  expectReblocked,
  explain,
  fixReason,
  held,
  input,
  mendEquity,
  mendRule,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  rules,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  tables,
  troughRatio,
  usable,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const { aggressive } = ma42Contrasts;

/** MA-42 answered once by the default demo answer, then b: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-42", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  aggressiveChange();
  expect(stale()).toBe(zh["wcf.stale"]);
  return fetcher;
}

/**
 * MA-42 sent with answer A held, `change` made while pending — ✦ still says it is waiting — then A
 * released: the panel closes (D1273 ②), so A never shows.
 */
async function blockedWhilePending(change: () => void) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-42", [a.reply]);
  await openAndSend(fetcher);
  change();
  expect(explain().title).toBe(zh["wcf.pending"]);
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(tables()).toEqual([]);
  return fetcher;
}

describe("FAMA-91 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-42", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["wcf.pending"]);
    aggressiveChange();
    expect(input("equity").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["wcf.stale"]);
    expect(troughRatio()).toBe(aggressive.expected.trough.ratio);
    expect(usable()).toBe(true);
  });

  it("a′: EQ 4,000,000 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await blockedWhilePending(commaEquity);
    expect(input("equity").disabled).toBe(false);
    expectReblocked(fixReason("equity"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendEquity();
    expect(usable()).toBe(true);
  });

  it("rule (case x1): LA 7,500,000.01 made while pending waits first, then shows only the rule and is out of scope", async () => {
    const fetcher = await blockedWhilePending(breakRule);
    expect(rules()).toEqual([zh["wcf.rule.long_term_assets_not_covered"]]);
    expectReblocked(zh["wcf.outOfScope"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRule();
    expect(rules()).toEqual([]);
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-42", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-42", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    aggressiveChange();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-91 ✦ async events: resends, focus and switching", () => {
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
      input: { equity: aggressive.inputs.equity },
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
    const fetcher = await open("?sample=MA-42", [e.reply]);
    await openAndSend(fetcher);
    input("longTermDebt").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("longTermDebt"));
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
    const fetcher = await open("?sample=MA-42", [g.reply]);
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
