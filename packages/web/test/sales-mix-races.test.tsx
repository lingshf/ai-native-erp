// FAMA-53 (D1174): the async events × states table (S59 shared table rows a, a′, b, b2, c–g and
// i). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is C's mix 5 → 2; the invalid one product 1's mix → 0 or product 2's
// price → 1.234. Row h (the panel module still loading) is in -loading.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  badPrice,
  breakEvenRevenue,
  cancel,
  collapse,
  explain,
  field,
  figure,
  held,
  holdReply,
  mendMix,
  moveMix,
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
  zeroMix,
} from "./sales-mix-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
const movedMix = { products: [{ mix: "2" }, { mix: "3" }, { mix: "2" }] };

/** MA-22 answered once by the default demo answer, then C's mix moved to 2: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-22", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  moveMix();
  expect(stale()).toBe(zh["sm.stale"]);
  return fetcher;
}

/** MA-22 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-22", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["sm.stale"]);
  expect(breakEvenRevenue()).toBeUndefined();
  return fetcher;
}

/** ✦ is blocked by the problem again and a click opens nothing. */
function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["sm.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

describe("FAMA-53 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-22", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["sm.pending"]);
    moveMix();
    expect(field("products.2.mix").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["sm.stale"]);
    expect(figure(zh["sm.figure.compositeMargin"])).toBe("200.00");
    expect(figure(zh["sm.figure.breakEvenComposite"])).toBe("735.00");
    expect(usable()).toBe(true);
  });

  it("a′: a mix of 0 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(zeroMix);
    expect(field("products.0.mix").disabled).toBe(false);
    mendMix();
    expect(stale()).toBe("");
    zeroMix();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  // TL ruling on #938: stale iff some field's validity or normalised value (cents) changes.
  it.each([
    ["147000.00", "0147000.00", "invalid at the same value", zh["sm.stale"]],
    ["0", "-0.00", "valid at the same value", ""],
    ["147000.00", "147000", "valid at the same value", ""],
  ])(
    "a′: fixed costs %s → %s while pending (%s) gives the notice %j",
    async (from, to, _, notice) => {
      const a = held("回答 A");
      const fetcher = await open("?sample=MA-22", [a.reply]);
      type(field("fixedCosts"), from);
      await openAndSend(fetcher);
      type(field("fixedCosts"), to);
      await settle(a.release);
      expect(await screen.findByText("回答 A")).toBeTruthy();
      expect(stale()).toBe(notice);
      expect(breakEvenRevenue() === undefined).toBe(notice !== "");
    },
  );

  it("a′: resending a bad price is refused with an error bar; the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const fetcher = await invalidWhilePending(badPrice, [refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      input: { products: [{}, { price: "1.234" }, {}] },
    });
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-22", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-22", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    moveMix();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: movedMix });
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
    const fetcher = await open("?sample=MA-22", [e.reply]);
    await openAndSend(fetcher);
    field("products.1.variableCost").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("products.1.variableCost"));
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
    const fetcher = await open("?sample=MA-22", [g.reply]);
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

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    // A real click focuses the button first; jsdom's click does not.
    [
      "a ✦ click",
      () => {
        explain().focus();
        fireEvent.click(explain());
      },
    ],
  ])("i: closing the panel with %s after a mix of 0 blocks ✦ until mended", async (_how, close) => {
    const fetcher = await open("?sample=MA-22");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    zeroMix();
    close();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked();
    mendMix();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
