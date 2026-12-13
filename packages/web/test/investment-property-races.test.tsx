// FAMA-54 (D1183 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2 and
// c–g). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is FV_3 → 7,000,000.00; the invalid ones m → 21 (`out_of_range`) and
// FV_1 → 1.234 (`invalid`). Row h is in -loading; row i (n → 2, `years_exceed_life`) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { investmentPropertyZh as zh } from "../src/investment-property/investment-property-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  cancel,
  collapse,
  explain,
  type Field,
  fairValue,
  field,
  held,
  holdReply,
  lowerEnd,
  mendYears,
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
  tooManyYears,
  type,
  usable,
  yearCount,
  yearOf,
} from "./investment-property-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-27 answered once by the default demo answer, then FV_3 lowered: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-27", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  lowerEnd();
  expect(stale()).toBe(zh["ip.stale"]);
  return fetcher;
}

/** FA-27 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-27", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["ip.stale"]);
  expect(yearCount()).toBe(0);
  return fetcher;
}

/** ✦ is blocked by the problem again and a click opens nothing. */
function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["ip.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** FA-27 with FV_1 typed as `1.5`, answered once by the default demo answer. */
async function answeredWithShortFairValue() {
  const fetcher = await open("?sample=FA-27");
  type(fairValue(1), "1.5");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-54 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-27", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ip.pending"]);
    lowerEnd();
    expect(fairValue(3).disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["ip.stale"]);
    expect(yearCount()).toBe(3);
    expect(yearOf(3)?.slice(3)).toEqual(["−3,300,000.00", "−2,800,000.00", "−1,500,000.00"]);
    expect(usable()).toBe(true);
  });

  it("a′: m = 21 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(tooManyYears);
    expect(field("years").disabled).toBe(false);
    mendYears();
    expect(stale()).toBe("");
    tooManyYears();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it("a′: n 20 → 20.00 is the same number but invalid: stale, result hidden, ✦ still collapses", async () => {
    await answeredWithShortFairValue();
    type(field("life"), "20.00");
    expect(stale()).toBe(zh["ip.stale"]);
    expect(yearCount()).toBe(0);
    expect(answer("演示解读")).toBeTruthy();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each([
    ["fairValues.0", "1.50"],
    ["cost", "010000000.00"],
  ] as const)(
    "a′: %s → %s is the same valid value: the answer is not stale",
    async (name, text) => {
      await answeredWithShortFairValue();
      type(field(name), text);
      expect(stale()).toBe("");
      expect(yearCount()).toBe(3);
      expect(answer("演示解读")).toBeTruthy();
    },
  );

  it.each([
    ["fairValues.0", "1.234", { fairValues: ["1.234", "10300000.00", "11200000.00"] }],
    ["life", "20.00", { life: "20.00" }],
    // m is not on the wire: while it is wrong no fair value is sent, so the server refuses too.
    ["years", "21", { fairValues: [] }],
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
    const fetcher = await open("?sample=FA-27", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-27", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    lowerEnd();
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
    const fairValues = ["10600000.00", "10300000.00", "7000000.00"];
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { fairValues } });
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
    const fetcher = await open("?sample=FA-27", [e.reply]);
    await openAndSend(fetcher);
    fairValue(2).focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(fairValue(2));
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
    const fetcher = await open("?sample=FA-27", [g.reply]);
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
