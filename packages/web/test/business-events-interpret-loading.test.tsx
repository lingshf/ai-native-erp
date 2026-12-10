// AI-30 (D1122 §5 row h): the events detail's ✦ while the panel's code is still loading. The panel
// module is held until the test releases it; once loaded it stays cached, so the whole first load
// is one test: ③ leave the page, ② open and collapse, ① open and refresh the status, whose panel
// appears marked against the status ✦ was clicked on (E1) once the module arrives.
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { opener, view } from "./support/business-event-interpret-api.tsx";
import {
  changed,
  openQueued,
  panel,
  refresh,
  text,
  toggle,
} from "./support/business-event-interpret-held.ts";
import { settle, visit } from "./support/interpret-hold.ts";

const gate = vi.hoisted(() => {
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { loaded, release: () => release() };
});
vi.mock("../src/ai-interpret/interpret-panel.tsx", async (importOriginal) => {
  await gate.loaded;
  return importOriginal();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const click = () => act(() => toggle().click());

it("h: while the panel first loads, only a refresh after ✦ leaves a panel, and it is marked", async () => {
  const queued = await openQueued();

  click();
  visit("#/journals");
  await waitFor(() => expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull());
  visit("#/events?view=queue");
  await view("QUEUED-1");

  click();
  click();
  expect(toggle().getAttribute("aria-expanded")).toBe("false");
  expect(changed()).toBeNull();

  click();
  await refresh(queued, "withdrawn");
  expect(changed()).toBeTruthy();

  await act(async () => {
    gate.release();
    await settle();
  });
  const aside = await screen.findByRole("complementary", { name: text.title });
  expect(aside).toBe(panel());
  expect(within(aside).getByText(text.empty)).toBeTruthy();
  expect(changed()).toBeTruthy();
  expect(queued.held.sent()).toBe(0);
});
