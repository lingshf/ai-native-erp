// FAMA-40 (D1091, D1099): only the latest request for the current method and inputs may show an
// answer or clear the "result changed" notice; a request left behind is cancelled and its late
// answer dropped. Each case holds a request, moves on, then lets the old answer arrive.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { bodies } from "./cvp-stub.ts";
import { response } from "./trade-orders-fixtures.ts";
import { at, explain, field } from "./fixed-asset-depreciation-support.ts";
import {
  changed,
  choose,
  enter,
  type Fetcher,
  open,
  panel,
  resend,
  sendName,
  usedUp,
} from "./fixed-asset-depreciation-units-support.tsx";

beforeEach(() => at("?sample=FA-20"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const oldText = "旧请求的解读";
const sent = (fetcher: Fetcher) => bodies(fetcher, "/api/v1/ai/interpret").length;
const lastSignal = (fetcher: Fetcher) =>
  fetcher.mock.calls.filter(([path]) => String(path).includes("/api/v1/ai/interpret")).at(-1)?.[1]
    ?.signal as AbortSignal;
const busy = () => panel()?.getAttribute("aria-busy") ?? null;

/** Sends from the open panel with the answer held back; returns what lets it arrive. */
async function hold(fetcher: Fetcher, count: number) {
  let release = () => {};
  const reply = new Promise<Response>((resolve) => {
    release = () => resolve(response({ status: "answer", text: oldText }));
  });
  await resend(fetcher, reply, count);
  expect(busy()).toBe("true");
  return release;
}

/** Opens ✦ on the units of production inputs and sends with the answer held back. */
async function unitsHeld() {
  const fetcher = await open();
  enter(usedUp, ["1000", "900", "100"]);
  fireEvent.click(explain(zh));
  await screen.findByRole("button", { name: sendName });
  return { fetcher, release: await hold(fetcher, 1) };
}

/** Lets the held answer arrive and the page settle, then checks it is nowhere on the page. */
async function arriveDropped(release: () => void) {
  await act(async () => {
    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.queryByText(oldText)).toBeNull();
  expect(panel()?.querySelector("article") ?? null).toBeNull();
}

describe("a method switch drops the request left behind (FAMA-40, D1099)", () => {
  it("back to straight line while the units request is out: cancelled, the notice stays", async () => {
    const { fetcher, release } = await unitsHeld();
    choose("straightLine");
    expect(lastSignal(fetcher).aborted).toBe(true);
    expect(busy()).toBeNull();
    expect(changed()).toBeTruthy();
    await arriveDropped(release);
    expect(changed()).toBeTruthy();
    expect(sent(fetcher)).toBe(1);
    await resend(fetcher, response({ status: "answer", text: "直线法解读" }), 2);
    expect(await screen.findByText("直线法解读")).toBeTruthy();
    await vi.waitFor(() => expect(changed()).toBeNull());
  });

  it("back again to units of production while the straight line re-send is out: dropped, marked", async () => {
    const { fetcher } = await unitsHeld();
    choose("straightLine");
    const release = await hold(fetcher, 2);
    choose("unitsOfProduction");
    expect(lastSignal(fetcher).aborted).toBe(true);
    expect(busy()).toBeNull();
    await arriveDropped(release);
    expect(changed()).toBeTruthy();
    await resend(fetcher, response({ status: "answer", text: "工作量法新解读" }), 3);
    expect(await screen.findByText("工作量法新解读")).toBeTruthy();
    await vi.waitFor(() => expect(changed()).toBeNull());
  });

  it("back again to units of production after a straight line answer: marked as changed", async () => {
    const { fetcher } = await unitsHeld();
    choose("straightLine");
    await resend(fetcher, response({ status: "answer", text: "直线法解读" }), 2);
    await vi.waitFor(() => expect(changed()).toBeNull());
    choose("unitsOfProduction");
    expect(screen.getByText("直线法解读")).toBeTruthy();
    expect(changed()).toBeTruthy();
  });

  it("a straight line re-send left behind by another yearly method: dropped, no notice", async () => {
    const { fetcher } = await unitsHeld();
    choose("straightLine");
    const release = await hold(fetcher, 2);
    choose("doubleDeclining");
    expect(lastSignal(fetcher).aborted).toBe(true);
    expect(panel()).toBeNull();
    fireEvent.click(explain(zh));
    await arriveDropped(release);
    expect(changed()).toBeNull();
  });
});

describe("an edit, a collapse or a second click leave no stale answer (FAMA-40)", () => {
  it("a units field edited while out: the panel starts afresh, the old answer never shows", async () => {
    const { fetcher, release } = await unitsHeld();
    fireEvent.change(field(zh, "periodUnits"), { target: { value: "50" } });
    expect(panel()).toBeNull();
    expect(lastSignal(fetcher).aborted).toBe(true);
    fireEvent.click(explain(zh));
    await arriveDropped(release);
    expect(panel()).toBeTruthy();
    expect(changed()).toBeNull();
  });

  it("collapsed and reopened while out: aborted, the old answer never shows", async () => {
    const { fetcher, release } = await unitsHeld();
    fireEvent.click(screen.getByRole("button", { name: interpretLabels.zh.collapse }));
    expect(panel()).toBeNull();
    expect(lastSignal(fetcher).aborted).toBe(true);
    fireEvent.click(explain(zh));
    await arriveDropped(release);
    expect(panel()).toBeTruthy();
  });

  it("send clicked twice while out: one request, then its one answer", async () => {
    const { fetcher, release } = await unitsHeld();
    fireEvent.click(screen.getByRole("button", { name: sendName }));
    expect(sent(fetcher)).toBe(1);
    release();
    expect(await screen.findByText(oldText)).toBeTruthy();
    expect(sent(fetcher)).toBe(1);
  });
});
