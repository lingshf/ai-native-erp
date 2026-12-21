// FAMA-75 (D1309): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is L 7 (case a: the term test fails, still a finance lease); the invalid one
// r 6.001 (`invalid`, three decimal places). Row h is in -loading; row i (U cleared) and n4 in
// -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import {
  answer,
  cancel,
  classification,
  collapse,
  expectReblocked,
  explain,
  fixReason,
  fractionalRate,
  held,
  input,
  longLife,
  mendRate,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  switchCompany,
  usable,
} from "./lessor-lease-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const termTest = () => classification()[2]?.[1];

/** FA-38 answered once by the default demo answer, then case a: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-38", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  longLife();
  expect(stale()).toBe(zh["ll.stale"]);
  return fetcher;
}

/**
 * FA-38 sent with answer A held, r 6.001 typed while pending, then A released: the panel closes
 * (D1273 ②), so A never shows.
 */
async function invalidWhilePending() {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-38", [a.reply]);
  await openAndSend(fetcher);
  fractionalRate();
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(classification()).toEqual([]);
  return fetcher;
}

describe("FAMA-75 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-38", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ll.pending"]);
    longLife();
    expect(input("usefulLife").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ll.stale"]);
    expect(termTest()).toBe("不满足");
    expect(usable()).toBe(true);
  });

  it("a′: r 6.001 made while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await invalidWhilePending();
    expect(input("ratePercent").disabled).toBe(false);
    expectReblocked(fixReason("ratePercent"));
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-38", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-38", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    longLife();
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });
});

describe("FAMA-75 ✦ async events: resends, focus and switching", () => {
  it("c: resending after a change hides the notice and the old answer from the start", async () => {
    const c = held("回答 C");
    const fetcher = await staleAnswer([demo, c.reply]);
    await send(fetcher);
    expect(stale()).toBe("");
    expect(answer("演示解读")).toBeNull();
    await settle(c.release);
    expect(await screen.findByText("回答 C")).toBeTruthy();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { usefulLife: "7" } });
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
    const fetcher = await open("?sample=FA-38", [e.reply]);
    await openAndSend(fetcher);
    input("unguaranteedResidual").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("unguaranteedResidual"));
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
    const fetcher = await open("?sample=FA-38", [g.reply]);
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
