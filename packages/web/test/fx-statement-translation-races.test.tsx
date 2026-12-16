// FAMA-63 (D1251): the async events × states table (S59 shared table rows a, a′, b, b2 and c–g).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// The valid change is the closing rate 6.9 (case a: Δ −75,000.00, loss); the invalid one 7.10000
// (`invalid`). Row h is in -loading; row i (A cleared) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fxStatementTranslationZh as zh } from "../src/fx-statement-translation/fx-statement-translation-labels.ts";
import {
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  fivePlaceRate,
  held,
  holdReply,
  input,
  lowerClosingRate,
  mendRate,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  refusal,
  rmb,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  statement,
  switchCompany,
  usable,
} from "./fx-statement-translation-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-32 answered once by the default demo answer, then the closing rate 6.9: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-32", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  lowerClosingRate();
  expect(stale()).toBe(zh["fst.stale"]);
  return fetcher;
}

/** FA-32 sent with answer A held, the closing rate 7.10000 typed while pending, then A released. */
async function invalidWhilePending(replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-32", [a.reply, ...replies]);
  await openAndSend(fetcher);
  fivePlaceRate();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["fst.stale"]);
  expect(statement()).toEqual([]);
  return fetcher;
}

describe("FAMA-63 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-32", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["fst.pending"]);
    lowerClosingRate();
    expect(input("closingRate").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["fst.stale"]);
    expect(rmb(4)).toBe("77,500.00");
    expect(usable()).toBe(true);
  });

  it("a′: 7.10000 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending();
    mendRate();
    expect(stale()).toBe("");
    fivePlaceRate();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked(zh["fst.fixFields"]);
  });

  it("a′: resending with 7.10000 is refused with an error bar; the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const fetcher = await invalidWhilePending([refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      input: { closingRate: "7.10000" },
    });
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=FA-32", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-32", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    lowerClosingRate();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { closingRate: "6.9" } });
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
    const fetcher = await open("?sample=FA-32", [e.reply]);
    await openAndSend(fetcher);
    input("averageRate").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("averageRate"));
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
    const fetcher = await open("?sample=FA-32", [g.reply]);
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
