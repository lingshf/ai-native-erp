// FG27-A (D1185): the cash forecast's ✦ async events × states (S59 shared table rows a–g and i,
// with i once by click and once by Esc). The valid change is AR delay 0 → 7 (use case 1 → 2), the
// invalid one weeks → 14; answers are held back and released by the test. Reads in flight (g′, h′)
// and the panel module's first load (row h) are in cash-forecast-reads.test.tsx.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cashForecastZh as zh } from "../src/cash-forecast/cash-forecast-labels.ts";
import {
  answer,
  balances,
  cancel,
  collapse,
  explain,
  field,
  held,
  holdReply,
  issueOf,
  panel,
  panelAlert,
  type Reply,
  readNotice,
  refresh,
  refusal,
  send,
  sentBodies,
  settle,
  shown,
  signals,
  snapshotB,
  stale,
  switchCompany,
  type,
  usable,
  weeksTable,
} from "./cash-forecast-support.tsx";
import { response } from "./trade-orders-fixtures.ts";
import {
  breakWeeks,
  demo,
  expectReblocked,
  gapBalance,
  openAndSend,
  ready,
  toSeven,
} from "./cash-forecast-steps.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
  window.localStorage.clear();
});

/** Use case 1 answered once, then `change` made: the answer is stale. */
async function staleAnswer(replies: Reply[], change = toSeven) {
  const opened = await ready([demo, ...replies]);
  await openAndSend(opened.fetcher);
  await screen.findByText("演示解读");
  change();
  expect(stale()).toBe(zh["cf.staleAnswer"]);
  return opened;
}
/** Use case 1 sent with answer A held, `change` made while pending, then A released. */
async function changedWhilePending(change: () => void, replies: Reply[] = []) {
  const a = held("回答 A");
  const opened = await ready([a.reply, ...replies]);
  await openAndSend(opened.fetcher);
  expect(explain().title).toBe(zh["cf.pending"]);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  expect(stale()).toBe(zh["cf.staleAnswer"]);
  return opened;
}

describe("FG27-A ✦ async events (S59 a–g, i)", () => {
  it("a: a valid change while pending shows the late answer as stale beside the new forecast", async () => {
    await changedWhilePending(toSeven);
    await vi.waitFor(() => expect(balances()[0]).toBe(gapBalance));
    expect(usable()).toBe(true);
  });

  it("a′: weeks 14 while pending leaves only the field issue; ✦ collapses, then blocks", async () => {
    const { books } = await changedWhilePending(breakWeeks);
    expect(issueOf("weeks")).toBe(
      zh["cf.issue.range"].replace("{min}", "1").replace("{max}", "13"),
    );
    expect(weeksTable()).toBeNull();
    const reads = books.reads.length;
    type(field("weeks"), "8");
    expect(stale()).toBe("");
    expect(weeksTable()).toBeTruthy();
    expect(books.reads).toHaveLength(reads);
    breakWeeks();
    explain().focus();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it("a′: resending with weeks 14 is refused: error bar, the old answer hides at once", async () => {
    const refused = holdReply(refusal);
    const { fetcher } = await changedWhilePending(breakWeeks, [refused.reply]);
    await send(fetcher);
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
    await settle(refused.release);
    expect((await panelAlert()).textContent).toBeTruthy();
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ snapshot: "" });
  });

  it("a′: weeks 8 → 8.0 is invalid and stale; 08 is the same value and not stale", async () => {
    const { books } = await staleAnswer([], () => type(field("weeks"), "8.0"));
    expect(issueOf("weeks")).toBe(zh["cf.issue.integer"]);
    expect(weeksTable()).toBeNull();
    type(field("weeks"), "08");
    expect(stale()).toBe("");
    expect(weeksTable()).toBeTruthy();
    expect(books.reads).toHaveLength(1);
  });

  it("a′: a refresh whose snapshot changed says the data was updated and the answer is stale", async () => {
    const { fetcher, books } = await ready();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    books.snapshot = snapshotB;
    fireEvent.click(refresh());
    await vi.waitFor(() => expect(readNotice()).toBe(zh["cf.updated"]));
    expect(stale()).toBe(zh["cf.staleAnswer"]);
    expect(answer("演示解读")).toBeTruthy();
  });

  it("b: a cancelled answer arriving late is ignored; the resend's answer is taken", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const { fetcher } = await ready([a.reply, b.reply]);
    await openAndSend(fetcher);
    cancel();
    await send(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(answer("回答 A")).toBeNull();
    expect(stale()).toBe("");
  });

  it("b2: collapsing aborts A; after a changed assumption only B's answer ever shows", async () => {
    const a = held("回答 A");
    const b = held("回答 B");
    const { fetcher } = await ready([a.reply, b.reply]);
    await openAndSend(fetcher);
    collapse();
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    toSeven();
    await vi.waitFor(() => expect(balances()[0]).toBe(gapBalance));
    await openAndSend(fetcher);
    await settle(a.release);
    expect(answer("回答 A")).toBeNull();
    await settle(b.release);
    expect(await screen.findByText("回答 B")).toBeTruthy();
    expect(stale()).toBe("");
  });

  it("c: resending after a change hides the notice and the old answer from the start", async () => {
    const c = held("回答 C");
    const { fetcher } = await staleAnswer([c.reply]);
    await vi.waitFor(() => expect(usable()).toBe(true));
    await send(fetcher);
    expect(stale()).toBe("");
    expect(answer("演示解读")).toBeNull();
    await settle(c.release);
    expect(await screen.findByText("回答 C")).toBeTruthy();
    expect(stale()).toBe("");
    expect(sentBodies(fetcher).at(-1)?.scope).toMatchObject({ arDelay: 7 });
  });

  it("d: a failed resend after a change shows the error, no answer, no notice; ✦ usable", async () => {
    const { fetcher } = await staleAnswer([async () => response({}, 500)]);
    await vi.waitFor(() => expect(balances()[0]).toBe(gapBalance));
    await send(fetcher);
    expect(await panelAlert()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("e: focus moved to a field while pending stays there when the answer lands", async () => {
    const e = held("回答 E");
    const { fetcher } = await ready([e.reply]);
    await openAndSend(fetcher);
    field("apDelay").focus();
    await settle(e.release);
    expect(await screen.findByText("回答 E")).toBeTruthy();
    expect(document.activeElement).toBe(field("apDelay"));
  });

  it("f: collapsing and reopening leaves an empty panel, no notice and no request", async () => {
    const { fetcher } = await staleAnswer([]);
    collapse();
    expect(stale()).toBe("");
    await shown();
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(answer("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });

  it("g: switching company while pending aborts the request and shows no panel or answer", async () => {
    const g = held("回答 G");
    const { fetcher } = await ready([g.reply]);
    await openAndSend(fetcher);
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    expect(signals(fetcher)[0]?.aborted).toBe(true);
    await settle(g.release);
    expect(answer("回答 G")).toBeNull();
    expect(panel()).toBeNull();
    await shown();
    expect(usable()).toBe(true);
  });

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    ["collapse", () => collapse()],
  ])("i: closing the panel by %s after weeks 14 blocks ✦ until mended", async (_how, close) => {
    const { fetcher } = await ready();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    breakWeeks();
    close();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked();
    type(field("weeks"), "8");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
