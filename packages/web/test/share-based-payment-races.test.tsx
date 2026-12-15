// FAMA-58 (D1217 AC 7): the async events × states table (S59 shared table rows a, a′, b, b2 and
// c–g). Each answer is held back and released by the test, so every ordering is exercised on
// purpose. The valid change is case a's leavers (year 2 reverses); the invalid ones M 127
// (`exercised_over_vested`) and n 6 (`out_of_range`, the rows disappear). Row h is in -loading;
// row i (FV cleared, `required`) in -state.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shareBasedPaymentZh as zh } from "../src/share-based-payment/share-based-payment-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import {
  answer,
  cancel,
  collapse,
  expectReblocked,
  explain,
  held,
  holdReply,
  input,
  mendExercise,
  moreLeave,
  open,
  openAndSend,
  overExercise,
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
  usable,
  years,
} from "./share-based-payment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const busy = () => panel()?.getAttribute("aria-busy") === "true";
const demo: Reply = async () => response({ status: "answer", text: "演示解读" });

/** FA-29 answered once by the default demo answer, then case a's leavers: the answer is stale. */
async function staleAnswer(replies: Reply[]) {
  const fetcher = await open("?sample=FA-29", replies);
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  moreLeave();
  expect(stale()).toBe(zh["sbp.stale"]);
  return fetcher;
}

/** FA-29 sent with answer A held, `change` made while pending, then A released. */
async function invalidWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const fetcher = await open("?sample=FA-29", [a.reply, ...replies]);
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["sbp.stale"]);
  expect(years()).toEqual([]);
  return fetcher;
}

describe("FAMA-58 ✦ async events", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new result", async () => {
    const a = held("回答 A");
    const fetcher = await open("?sample=FA-29", [a.reply]);
    await openAndSend(fetcher);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["sbp.pending"]);
    moreLeave();
    expect(input("left.1").disabled).toBe(false);
    expect(answer("回答 A")).toBeNull();
    await settle(a.release);
    expect(await screen.findByText("回答 A")).toBeTruthy();
    expect(stale()).toBe(zh["sbp.stale"]);
    expect(years()[1]?.[3]).toBe("−4,000.00");
    expect(usable()).toBe(true);
  });

  it("a′: M 127 made while pending hides the result; mending it clears the notice", async () => {
    await invalidWhilePending(overExercise);
    expect(input("exercisedPersons").disabled).toBe(false);
    mendExercise();
    expect(stale()).toBe("");
    overExercise();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it.each([
    ["M 127", overExercise, { exercisedPersons: "127" }],
    ["n 6", tooManyYears, { vestingYears: "6" }],
  ] as const)(
    "a′: resending with %s is refused with an error bar; the old answer hides at once",
    async (_name, change, sent) => {
      const refused = holdReply(refusal);
      const fetcher = await invalidWhilePending(change, [refused.reply]);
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
    const fetcher = await open("?sample=FA-29", [a.reply, b.reply]);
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
    const fetcher = await open("?sample=FA-29", [a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    moreLeave();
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
      input: { left: ["10", "70", "95"], expected: ["25", "90"], exercisedPersons: "55" },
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
    const fetcher = await open("?sample=FA-29", [e.reply]);
    await openAndSend(fetcher);
    input("left.1").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(input("left.1"));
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
    const fetcher = await open("?sample=FA-29", [g.reply]);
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
