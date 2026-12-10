// AI-30 (D1122 §5): depreciation's ✦ through `onPanel` and `abortKey` against the async events ×
// state table, for the rows not already covered by fixed-asset-depreciation-races.test.tsx and
// -units.test.tsx (a′, b, f, g). Row h is in fixed-asset-depreciation-interpret-loading.test.tsx.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import { at, comparisonTable, explain, field } from "./fixed-asset-depreciation-support.ts";
import {
  changed,
  choose,
  enter,
  panel,
  sendName,
  usedUp,
} from "./fixed-asset-depreciation-units-support.tsx";
import {
  answerReply,
  heldReplies,
  holdInterpret,
  lastInterpretSignal,
  switchCompany,
  withOtherCompany,
} from "./support/interpret-hold.ts";

beforeEach(() => at("?sample=FA-20"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const text = interpretLabels.zh;

/** Opens FA-20 with valid units of production, every interpret reply held; DEFAULT and OTHER. */
async function open() {
  const fetcher = serve();
  withOtherCompany(fetcher);
  const held = heldReplies();
  holdInterpret(fetcher, held);
  prefer("zh", false, "red");
  render(<App />);
  await comparisonTable(zh);
  enter(usedUp, ["1000", "900", "100"]);
  return { fetcher, held };
}

/** Sends from the open panel; resolves once the request is out. */
async function send(held: ReturnType<typeof heldReplies>, count: number) {
  fireEvent.click(await screen.findByRole("button", { name: sendName }));
  await vi.waitFor(() => expect(held.sent()).toBe(count));
}

describe("depreciation ✦ on panel reports (AI-30, D1122 §5)", () => {
  it("a′: with the panel open and nothing sent, an edit closes it; leaving keeps it, marked (F2)", async () => {
    const { held } = await open();
    fireEvent.click(explain(zh));
    await screen.findByRole("button", { name: sendName });
    fireEvent.change(field(zh, "periodUnits"), { target: { value: "50" } });
    expect(panel()).toBeNull();
    expect(changed()).toBeNull();

    fireEvent.click(explain(zh));
    await screen.findByRole("button", { name: sendName });
    choose("straightLine");
    expect(panel()).toBeTruthy();
    expect(changed()).toBeTruthy();
    expect(held.sent()).toBe(0);
  });

  it("b: sent, cancelled and sent again; first released first: only the second answer shows", async () => {
    const { held } = await open();
    fireEvent.click(explain(zh));
    await send(held, 1);
    fireEvent.click(within(panel() as HTMLElement).getByRole("button", { name: text.cancel }));
    await send(held, 2);
    await held.arrive(0, answerReply("第一次解读"));
    expect(screen.queryByText("第一次解读")).toBeNull();
    await held.arrive(1, answerReply("第二次解读"));
    expect(screen.getByText("第二次解读")).toBeTruthy();
    expect(screen.queryByText("第一次解读")).toBeNull();
  });

  it("f: answered, collapsed and reopened: an empty panel, nothing sent, the notice as it was", async () => {
    const { held } = await open();
    fireEvent.click(explain(zh));
    await send(held, 1);
    await held.arrive(0, answerReply("工作量法解读"));
    choose("straightLine");
    expect(changed()).toBeTruthy();
    fireEvent.click(explain(zh));
    expect(panel()).toBeNull();
    expect(changed()).toBeTruthy();
    fireEvent.click(explain(zh));
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.empty)).toBeTruthy();
    expect(screen.queryByText("工作量法解读")).toBeNull();
    expect(changed()).toBeTruthy();
    expect(held.sent()).toBe(1);
  });

  // The app bar's switch remounts the whole page (D842, `onSwitch`), so the notice goes with it,
  // as on main b7e81ce.
  it("g: another company chosen while out: no panel, answer or notice there, aborted", async () => {
    const { fetcher, held } = await open();
    fireEvent.click(explain(zh));
    await send(held, 1);
    choose("straightLine");
    expect(changed()).toBeTruthy();
    await send(held, 2);
    switchCompany("OTHER");
    await vi.waitFor(() => expect(lastInterpretSignal(fetcher).aborted).toBe(true));
    expect(panel()).toBeNull();
    expect(changed()).toBeNull();
    await held.arrive(1, answerReply("旧解读"));
    expect(screen.queryByText("旧解读")).toBeNull();
    expect(panel()).toBeNull();
    expect(changed()).toBeNull();
  });
});
