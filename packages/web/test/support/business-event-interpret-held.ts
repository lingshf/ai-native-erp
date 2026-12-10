// AI-30 (D1122 §5): the events page with every interpret reply held back and the queued journal's
// status set by the test, shared by the events ✦ race and refresh tests.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { eventInterpretWords } from "../../src/business-events/event-interpret.tsx";
import { label } from "../../src/ui/index.ts";
import { opener, openEvents, view } from "./business-event-interpret-api.tsx";
import { heldReplies, settle } from "./interpret-hold.ts";

export const text = interpretLabels.zh;
export const changed = () => screen.queryByText(eventInterpretWords.zh.changed);
export const panel = () => screen.queryByRole("complementary", { name: text.title });
export const toggle = () => screen.getByRole<HTMLButtonElement>("button", { name: opener("zh") });
const inPanel = (name: string) => within(panel() as HTMLElement).getByRole("button", { name });

/**
 * QUEUED-1 open in the queue view, its status `pending` until `refresh`, interpret replies held;
 * `onCommit` hears each commit of the page.
 */
export async function openQueued(otherCompany = false, onCommit?: () => void) {
  const held = heldReplies();
  let status: "pending" | "withdrawn" = "pending";
  const { fetchMock } = openEvents("zh", true, {
    interpret: held.reply,
    queuedStatus: () => status,
    otherCompany,
    onCommit,
  });
  await view("QUEUED-1");
  return {
    held,
    fetchMock,
    /** The status the next read of QUEUED-1 returns. */
    setStatus: (next: typeof status) => {
      status = next;
    },
  };
}

/** Clicks QUEUED-1's "view" in the queue list again, which reads its detail anew. */
export function reread() {
  const row = screen
    .getAllByRole("row")
    .find((node) => within(node).queryByText("QUEUED-1")) as HTMLElement;
  fireEvent.click(within(row).getByRole("button", { name: label("zh", "journal.view") }));
}

/** Reads QUEUED-1 anew with `status` and waits until the page is no longer busy. */
export async function refresh(queued: Awaited<ReturnType<typeof openQueued>>, status: "withdrawn") {
  queued.setStatus(status);
  await act(async () => {
    reread();
    await settle();
  });
  await waitFor(() => expect(toggle().matches(":disabled")).toBe(false));
}

/** Opens the panel from ✦ and waits for its Send button. */
export async function openPanel() {
  fireEvent.click(toggle());
  await screen.findByRole("button", { name: `✦ ${text.demoSend}` });
}

/** Sends from the open panel and waits until the `count`th request is out. */
export async function send(held: ReturnType<typeof heldReplies>, count: number) {
  fireEvent.click(inPanel(`✦ ${text.demoSend}`));
  await waitFor(() => expect(held.sent()).toBe(count));
}

export const cancel = () => fireEvent.click(inPanel(text.cancel));
