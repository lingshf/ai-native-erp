// AI-30 (D1122 §5 rows i and k): the events detail's status refreshed while ✦'s request is out.
// While a request is out the panel's Send is off, so a re-send goes either ① through Cancel or ②
// after the first answer; k sends and refreshes in one commit, where the mark must still be judged
// against the status the user clicked on (`shownStatus`), not the one the commit brought.
import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { label } from "../src/ui/index.ts";
import {
  cancel,
  changed,
  openPanel,
  openQueued,
  panel,
  refresh,
  reread,
  send,
  text,
} from "./support/business-event-interpret-held.ts";
import { answerReply, settle } from "./support/interpret-hold.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

it("i①: refreshed while out, then Cancel takes the new status and a re-send answers unmarked", async () => {
  const queued = await openQueued();
  await openPanel();
  await send(queued.held, 1);
  await refresh(queued, "withdrawn");
  expect(changed()).toBeTruthy();
  cancel();
  expect(changed()).toBeNull();
  await send(queued.held, 2);
  await queued.held.arrive(0, answerReply("取消前解读"));
  expect(screen.queryByText("取消前解读")).toBeNull();
  await queued.held.arrive(1, answerReply("重发解读"));
  expect(screen.getByText("重发解读")).toBeTruthy();
  expect(changed()).toBeNull();
});

it("i②: refreshed while out, the answer arrives marked; a re-send hides the mark for good", async () => {
  const queued = await openQueued();
  await openPanel();
  await send(queued.held, 1);
  await refresh(queued, "withdrawn");
  expect(changed()).toBeTruthy();
  await queued.held.arrive(0, answerReply("第一次解读"));
  expect(screen.getByText("第一次解读")).toBeTruthy();
  expect(changed()).toBeTruthy();
  await send(queued.held, 2);
  expect(changed()).toBeNull();
  await queued.held.arrive(1, answerReply("第二次解读"));
  expect(screen.getByText("第二次解读")).toBeTruthy();
  expect(changed()).toBeNull();
});

/** What a commit put on screen: the detail heading's status, and whether ✦'s request is out. */
function frame() {
  const status = document.querySelector(".jv-detail h3")?.textContent?.split(" · ")[1];
  const out =
    panel() && within(panel() as HTMLElement).queryByRole("button", { name: text.cancel });
  return `${status} ${out ? "out" : "idle"}`;
}

/**
 * Sends as the panel's own submit handler does, but outside a DOM event, so React gives the update
 * the default lane the refreshed detail took. Inside `act` default-lane work waits for the scope to
 * end, so both render in one commit; a DOM click takes the sync lane and always commits apart.
 */
function sendAtDefaultPriority() {
  const form = within(panel() as HTMLElement)
    .getByRole("button", { name: `✦ ${text.demoSend}` })
    .closest("form") as HTMLFormElement;
  const key = Object.keys(form).find((name) => name.startsWith("__reactProps$")) as string;
  const props = (form as unknown as Record<string, { onSubmit: (event: object) => void }>)[key];
  props?.onSubmit({ preventDefault() {} });
}

it("k: Send and a refresh in one commit: the answer arrives marked against the status clicked on", async () => {
  const frames: string[] = [];
  const queued = await openQueued(false, () => frames.push(frame()));
  await openPanel();
  const before = frame();
  frames.length = 0;
  queued.setStatus("withdrawn");
  await act(async () => {
    reread();
    await settle();
    sendAtDefaultPriority();
  });
  expect(before).toBe(`${label("zh", "business.pending")} idle`);
  // The first commit that changed the screen brought both the new status and the request out.
  expect(frames.find((shown) => shown !== before)).toBe(`${label("zh", "business.withdrawn")} out`);
  expect(queued.held.sent()).toBe(1);
  await queued.held.arrive(0, answerReply("同一提交解读"));
  expect(screen.getByText("同一提交解读")).toBeTruthy();
  expect(changed()).toBeTruthy();
});
