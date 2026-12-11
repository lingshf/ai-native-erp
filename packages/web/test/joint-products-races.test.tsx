// FAMA-44 (D1130): the async events × states table (S59 shared table rows a, a′, b–g and i).
// Each answer is held back and released by the test, so every ordering is exercised on purpose.
// Row h (the panel module itself still loading) is in the -loading file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { jointProductsZh as zh } from "../src/management/joint-products-labels.ts";
import {
  answer,
  breakFurther,
  cancel,
  collapse,
  comparison,
  doubleCost,
  explain,
  field,
  held,
  holdReply,
  jointCost,
  mendFurther,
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
} from "./joint-products-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const j1Physical = () =>
  document.querySelector(".joint-table tbody tr td:nth-of-type(1)")?.textContent;
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** MA-18 answered once by the default demo answer, then the joint cost doubled: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=MA-18", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  doubleCost();
  expect(stale()).toBe(zh["joint.stale"]);
  return fetcher;
}

/** MA-18 sent with answer A held, J1's price after processing emptied while pending, then A released. */
async function invalidWhilePending(replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-18", [a.reply, ...replies]);
  await openAndSend(fetcher);
  breakFurther();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["joint.stale"]);
  expect(comparison()).toBeNull();
  return fetcher;
}

/** ✦ is blocked by the field issue again and a click opens nothing. */
function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["joint.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

describe("FAMA-44 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=MA-18", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["joint.pending"]);
    doubleCost();
    expect(jointCost().disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["joint.stale"]);
    expect(j1Physical()).toBe("144,000.00");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("a′: an invalid change while pending leaves only field errors; mending it clears the notice", async () => {
    await invalidWhilePending();
    expect(field(0, "finalPrice").disabled).toBe(false);
    mendFurther();
    expect(stale()).toBe("");
    breakFurther();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it("a′: resending the invalid input is refused with an error bar; the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const fetcher = await invalidWhilePending([refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({
      input: { products: [{ further: { cost: "30000.00", finalPrice: "" } }, {}] },
    });
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const fetcher = await open("?sample=MA-18", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=MA-18", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    doubleCost();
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
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ input: { jointCost: "240000" } });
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
    const fetcher = await open("?sample=MA-18", [e.reply]);
    await openAndSend(fetcher);
    field(1, "quantity").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field(1, "quantity"));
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
    const fetcher = await open("?sample=MA-18", [g.reply]);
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

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    ["the collapse button", collapse],
  ])(
    "i: closing the panel with %s on an invalid input blocks ✦ again until it is mended",
    async (_how, close) => {
      const fetcher = await open("?sample=MA-18");
      await openAndSend(fetcher);
      await screen.findByText("演示解读");
      breakFurther();
      close();
      expect(panel()).toBeNull();
      expectReblocked();
      mendFurther();
      expect(explain().getAttribute("aria-disabled")).toBeNull();
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
