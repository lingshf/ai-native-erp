// FAMA-46 (D1135): the async events × states table (S59 shared table rows a, a′, b–g and i).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// Row h (the panel module itself still loading) is in the -loading file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { earningsPerShareZh as zh } from "../src/earnings/earnings-per-share-labels.ts";
import {
  answer,
  breakShares,
  cancel,
  collapse,
  diluted,
  lowerAverage,
  explain,
  field,
  held,
  mendShares,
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
} from "./earnings-per-share-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-23 answered once by the default demo answer, then O1's average price lowered: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-23", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  lowerAverage();
  expect(stale()).toBe(zh["eps.stale"]);
  return fetcher;
}

/**
 * FA-23 sent with answer A held, C1's shares set to 0 while pending, then A released: the panel
 * closes (D1273 ②), so A never shows.
 */
async function invalidWhilePending() {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-23", [a.reply]);
  await openAndSend(fetcher);
  breakShares();
  await settle(a.release);
  expect(panel()).toBeNull();
  expect(answer("回答 A")).toBeNull();
  expect(stale()).toBe("");
  expect(diluted()).toBeUndefined();
  return fetcher;
}

/** ✦ is blocked by the field issue again and a click opens nothing. */
function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["eps.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

describe("FAMA-46 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-23", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eps.pending"]);
    lowerAverage();
    expect(field("options", 0, "averagePrice").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["eps.stale"]);
    expect(diluted()).toBe("0.90");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("a′: an invalid change while pending closes the panel once A lands; ✦ waits for the mend", async () => {
    const fetcher = await invalidWhilePending();
    expect(field("convertibles", 0, "shares").disabled).toBe(false);
    expectReblocked();
    expect(sentBodies(fetcher)).toHaveLength(1);
    mendShares();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-23", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-23", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    lowerAverage();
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
      input: { options: [{ averagePrice: "7.00" }] },
    });
  });

  it("d: a failed resend after a change shows the error, no answer, no notice; ✦ usable", async () => {
    const fetcher = await staleAnswer([demo, async () => response({}, 500)]);
    await send(fetcher);
    expect(await panelAlert()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("e: focus moved to a field while pending stays there when the answer lands", async () => {
    const e = held("回答 E");
    const fetcher = await open("?sample=FA-23", [e.reply]);
    await openAndSend(fetcher);
    field("changes", 1, "shares").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("changes", 1, "shares"));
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
    const fetcher = await open("?sample=FA-23", [g.reply]);
    await openAndSend(fetcher);
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    expect(panel()).toBeNull();
    await settle(g.release);
    expect(answer("回答 G")).toBeNull();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("i: C1's shares → 0 closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    const fetcher = await open("?sample=FA-23");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    field("convertibles", 0, "shares").focus();
    breakShares();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(field("convertibles", 0, "shares"));
    expectReblocked();
    mendShares();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
