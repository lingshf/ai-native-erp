// AI-30 (D1122 §5): variable costing's ✦ through `onToggle`, `onPanel` and `blocked` against the
// async events × state table, one test per row this page has. Each test holds the interpret reply
// and lets it arrive when the row says. Rows h (panel code loading) are in
// variable-costing-interpret-loading.test.tsx.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { variableCostingZh as zh } from "../src/management/variable-costing-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  answerReply,
  failedReply,
  heldReplies,
  holdInterpret,
  lastInterpretSignal,
  switchCompany,
  withOtherCompany,
} from "./support/interpret-hold.ts";
import {
  at,
  explain,
  field,
  fill,
  panel,
  sendButton,
  staleNotice,
  variableTable,
} from "./variable-costing-support.ts";

beforeEach(() => at("?sample=MA-16"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const text = interpretLabels.zh;
const stale = () => staleNotice()?.textContent;
const blocked = () => explain(zh).getAttribute("aria-disabled");

/** Opens MA-16 with every interpret reply held; DEFAULT and OTHER in the company switch. */
async function open() {
  const fetcher = serve();
  withOtherCompany(fetcher);
  const held = heldReplies();
  holdInterpret(fetcher, held);
  prefer("zh", false, "red");
  render(<App />);
  await variableTable(zh);
  return { fetcher, held };
}

/** Sends from the open panel; resolves once the request is out and ✦ is blocked. */
async function send(held: ReturnType<typeof heldReplies>, count: number) {
  fireEvent.click(await sendButton());
  await vi.waitFor(() => expect(held.sent()).toBe(count));
  await vi.waitFor(() => expect(blocked()).toBe("true"));
}

/** Opens ✦ and sends with the reply held. */
async function opened() {
  const page = await open();
  fireEvent.click(explain(zh));
  await send(page.held, 1);
  return page;
}

describe("variable costing ✦ on panel reports (AI-30, D1122 §5)", () => {
  it("a: an input changed while out remounts ✦, aborts the request; nothing arrives, the page asks again", async () => {
    const { fetcher, held } = await opened();
    fill(zh, { salesUnits: "9000" });
    expect(panel()).toBeNull();
    expect(lastInterpretSignal(fetcher).aborted).toBe(true);
    expect(blocked()).toBeNull();
    await held.arrive(0, answerReply("旧解读"));
    expect(screen.queryByText("旧解读")).toBeNull();
    expect(panel()).toBeNull();
    expect(stale()).toBe(zh["variableCosting.stale"]);
  });

  it("a′: an input changed with the panel open and nothing sent closes it and asks again (V1)", async () => {
    const { fetcher } = await open();
    fireEvent.click(explain(zh));
    await sendButton();
    fill(zh, { salesUnits: "9000" });
    expect(panel()).toBeNull();
    expect(stale()).toBe(zh["variableCosting.stale"]);
    expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([]);
  });

  it("b: sent, cancelled and sent again: only the second answer shows", async () => {
    const { held } = await opened();
    fireEvent.click(within(panel() as HTMLElement).getByRole("button", { name: text.cancel }));
    expect(blocked()).toBeNull();
    await send(held, 2);
    await held.arrive(0, answerReply("第一次解读"));
    expect(screen.queryByText("第一次解读")).toBeNull();
    await held.arrive(1, answerReply("第二次解读"));
    expect(screen.getByText("第二次解读")).toBeTruthy();
    expect(screen.queryByText("第一次解读")).toBeNull();
  });

  it("c: asked again, ✦ clears the notice and the new answer brings none back", async () => {
    const { held } = await open();
    fireEvent.click(explain(zh));
    fill(zh, { salesUnits: "9000" });
    expect(stale()).toBe(zh["variableCosting.stale"]);
    fireEvent.click(explain(zh));
    expect(stale()).toBe("");
    await send(held, 1);
    await held.arrive(0, answerReply("新解读"));
    expect(screen.getByText("新解读")).toBeTruthy();
    expect(stale()).toBe("");
  });

  it("d: asked again and failed: the notice went on ✦, an error bar, ✦ unblocked", async () => {
    const { held } = await open();
    fireEvent.click(explain(zh));
    fill(zh, { salesUnits: "9000" });
    expect(stale()).toBe(zh["variableCosting.stale"]);
    fireEvent.click(explain(zh));
    expect(stale()).toBe("");
    await send(held, 1);
    await held.arrive(0, failedReply());
    expect(within(panel() as HTMLElement).getByRole("alert")).toBeTruthy();
    expect(stale()).toBe("");
    await vi.waitFor(() => expect(blocked()).toBeNull());
  });

  it("e: focus moved to an input while out stays there when the answer arrives", async () => {
    const { held } = await opened();
    const units = field(zh, "salesUnits");
    units.focus();
    await held.arrive(0, answerReply("新解读"));
    expect(screen.getByText("新解读")).toBeTruthy();
    expect(document.activeElement).toBe(units);
  });

  it("f: answered, collapsed and reopened: an empty panel, no notice, nothing sent", async () => {
    const { held } = await opened();
    await held.arrive(0, answerReply("新解读"));
    fireEvent.click(explain(zh));
    expect(panel()).toBeNull();
    fireEvent.click(explain(zh));
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.empty)).toBeTruthy();
    expect(within(aside).queryByText("新解读")).toBeNull();
    expect(stale()).toBe("");
    expect(held.sent()).toBe(1);
  });

  it("g: another company chosen while out: no panel or answer there, the request aborted", async () => {
    const { fetcher, held } = await opened();
    switchCompany("OTHER");
    await vi.waitFor(() => expect(lastInterpretSignal(fetcher).aborted).toBe(true));
    expect(panel()).toBeNull();
    await held.arrive(0, answerReply("旧解读"));
    expect(panel()).toBeNull();
    expect(screen.queryByText("旧解读")).toBeNull();
  });

  it("j: ✦ while out says why by its title and does nothing; Cancel and Esc still work", async () => {
    const { held } = await opened();
    expect(explain(zh).title).toBe(zh["variableCosting.explain"]);
    fireEvent.click(explain(zh));
    expect(panel()).not.toBeNull();
    fireEvent.click(within(panel() as HTMLElement).getByRole("button", { name: text.cancel }));
    expect(blocked()).toBeNull();
    expect(explain(zh).title).toBe("");
    await send(held, 2);
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(blocked()).toBeNull();
  });
});
