// FAMA-55 (D1192 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2 and
// c–g). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is PV → 6,000,000.00 (no impairment); the invalid ones k → 6
// (`out_of_range`) and NF_1 → 1.234 (`invalid`). Row h is in -loading; row i (CA_2 cleared,
// `required`) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assetGroupImpairmentZh as zh } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  assetRow,
  cancel,
  carrying,
  collapse,
  expectReblocked,
  explain,
  type Field,
  field,
  held,
  higherValueInUse,
  holdReply,
  mendCount,
  netFairValue,
  open,
  openAndSend,
  panel,
  panelAlert,
  type Reply,
  refusal,
  rowCount,
  send,
  sentBodies,
  settle,
  signals,
  stale,
  summaryOf,
  switchCompany,
  tooManyAssets,
  type,
  usable,
} from "./asset-group-impairment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-28 answered once by the default demo answer, then PV raised: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-28", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  higherValueInUse();
  expect(stale()).toBe(zh["agi.stale"]);
  return fetcher;
}

/** FA-28 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-28", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["agi.stale"]);
  expect(rowCount()).toBe(0);
  return fetcher;
}

/** FA-28 with CA_1 typed as `1000000`, answered once by the default demo answer. */
async function answeredWithShortCarrying() {
  const fetcher = await open("?sample=FA-28");
  type(carrying(1), "1000000");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-55 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-28", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["agi.pending"]);
    higherValueInUse();
    expect(field("valueInUse").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["agi.stale"]);
    expect(summaryOf(zh["agi.loss"])).toBe("0.00");
    expect(assetRow(2)).toEqual(["1,500,000.00", "1,400,000.00", "0.00", "1,500,000.00", ""]);
    expect(usable()).toBe(true);
  });

  it("a′: k = 6 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(tooManyAssets);
    expect(field("count").disabled).toBe(false);
    mendCount();
    expect(stale()).toBe("");
    tooManyAssets();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: k 3 → 3.0 is the same number but invalid: stale, result hidden, ✦ still collapses", async () => {
    await answeredWithShortCarrying();
    type(field("count"), "3.0");
    expect(stale()).toBe(zh["agi.stale"]);
    expect(rowCount()).toBe(0);
    expect(answer("演示解读")).toBeTruthy();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each([
    ["assets.0.carrying", "1000000.00"],
    ["assets.0.netFairValue", " "],
  ] as const)(
    "a′: %s → %j is the same valid value: the answer is not stale",
    async (name: Field, text) => {
      await answeredWithShortCarrying();
      type(field(name), text);
      expect(stale()).toBe("");
      expect(rowCount()).toBe(3);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it.each([
    ["assets.0.netFairValue", "1.234", { assets: [{ netFairValue: "1.234" }, {}, {}] }],
    // k is not on the wire: while it is wrong no asset is sent, so the server refuses too.
    ["count", "6", { assets: [] }],
  ] as const)(
    "a′: resending %s %s is refused with an error bar; the old answer hides at once",
    async (name: Field, text, sent) => {
      const refused = holdReply(refusal);
      const fetcher = await invalidWhilePending(() => type(field(name), text), [refused.reply]);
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
    const fetcher = await open("?sample=FA-28", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-28", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    higherValueInUse();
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
    const input = { valueInUse: "6000000.00" };
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input });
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
    const fetcher = await open("?sample=FA-28", [e.reply]);
    await openAndSend(fetcher);
    netFairValue(2).focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(netFairValue(2));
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
    const fetcher = await open("?sample=FA-28", [g.reply]);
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
