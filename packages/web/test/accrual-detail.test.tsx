// FG32-B (D1208, D1209) §9: an accrual's detail — its two journals, the teaching two-period
// table (AC11) and [Generate reversal] / [Void] with their async rules (AC11c).
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { json, writesOf } from "./support/ai-origin.ts";
import {
  detail,
  detailPath,
  fingerprint,
  held,
  lostResponse,
  openPage,
  pathOf,
  receipt,
  refused,
  settlePreview,
} from "./support/accruals.tsx";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const shown = `/accruals/${detail().id}`;

describe("the accrual detail (§9)", () => {
  it("links both journals and names the accrual as the reversal's source", async () => {
    const { t } = openPage(
      shown,
      (url) => (pathOf(url) === detailPath ? json(detail("reversed")) : undefined),
      "zh",
    );
    expect(await screen.findByText(t("accrual.reversalSource"))).toBeTruthy();
    expect(screen.getByRole("link", { name: "entry-a" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "entry-r" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("accrual.reverse") })).toBeNull();
  });

  it("(AC11) shows the two-period effect only while teaching is on", async () => {
    const answer = (url: string) => (pathOf(url) === detailPath ? json(detail()) : undefined);
    const { t } = openPage(shown, answer, "en", true);
    const impact = await screen.findByRole("table", { name: t("accrual.impact.title") });
    expect(within(impact).getByText("2026-01")).toBeTruthy();
    expect(
      within(impact).getByText(t("accrual.impact.reversal", { date: "2026-02-01" })),
    ).toBeTruthy();
    cleanup();
    openPage(shown, answer, "en", false);
    await screen.findByRole("heading", { name: "Utilities January" });
    expect(screen.queryByRole("table", { name: t("accrual.impact.title") })).toBeNull();
  });

  it("refuses an id that is not an accrual id before any request", async () => {
    const { t, fetchMock } = openPage("/accruals/not-an-id", () => undefined, "en");
    expect(await screen.findByText(t("accrual.invalidId"))).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/accruals/"))).toBe(false);
  });
});

/** The period list before and after 2026-01's open-next. */
const periods = (advanced: boolean) =>
  json({
    items: [
      { month: "2026-01", status: "closed", revision: 2, modules: [] },
      ...(advanced ? [{ month: "2026-02", status: "open", revision: 1, modules: [] }] : []),
    ],
    nextCursor: null,
  });

describe("the accrual detail after open-next (D1221)", () => {
  it("shows the reversal open-next generated when the same tab returns to it", async () => {
    let advanced = false;
    const { t } = openPage(
      shown,
      (url, init) => {
        const path = pathOf(url);
        if (path === detailPath) return json(detail(advanced ? "reversed" : "pending"));
        if (path === "/api/v1/periods") return periods(advanced);
        if (path === "/api/v1/periods/2026-01/open-next" && init?.method === "POST") {
          advanced = true;
          return json({ month: "2026-02", status: "open", revision: 1 });
        }
        return undefined;
      },
      "zh",
    );
    await screen.findByRole("button", { name: t("accrual.reverse") });
    await act(async () => {
      window.location.hash = "/period-close?company=DEFAULT&month=2026-01";
    });
    fireEvent.click(await screen.findByRole("button", { name: "打开下一期间" }));
    await waitFor(() => expect(screen.getByLabelText("期间")).toHaveProperty("value", "2026-02"));
    await act(async () => {
      window.location.hash = `/deferral-schedules${shown}`;
    });
    expect(await screen.findByText(t("accrual.reversalSource"))).toBeTruthy();
    expect(screen.getByRole("link", { name: "entry-r" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("accrual.reverse") })).toBeNull();
  });
});

/** Answers the detail and the action's preview and confirm; `confirmed` answers each confirm. */
function settleHandler(
  action: "reverse" | "void",
  confirmed: (attempt: number) => Response | Promise<Response>,
  prints: readonly string[] = [fingerprint],
) {
  const outcome = action === "reverse" ? "reversed" : "voided";
  let previews = 0;
  let confirms = 0;
  return (url: string, init?: RequestInit) => {
    const path = pathOf(url);
    if (path === `${detailPath}/${action}/preview`)
      return json(settlePreview(outcome, prints[Math.min(previews++, prints.length - 1)]));
    if (path === `${detailPath}/${action}` && init?.method === "POST") return confirmed(++confirms);
    if (path === detailPath) return json(detail(confirms > 0 ? outcome : "pending"));
    return undefined;
  };
}

const sentTo = (fetchMock: ReturnType<typeof openPage>["fetchMock"], action: string) =>
  writesOf(fetchMock, `${detailPath}/${action}`).map((write) => write.body);

describe.each(["reverse", "void"] as const)("[%s] on a pending accrual (AC11c)", (action) => {
  const outcome = action === "reverse" ? "reversed" : "voided";
  const open = async (handler: ReturnType<typeof settleHandler>) => {
    const opened = openPage(shown, handler, "en");
    fireEvent.click(await screen.findByRole("button", { name: opened.t(`accrual.${action}`) }));
    await screen.findByRole("table", {
      name: opened.t(action === "reverse" ? "accrual.reversalEntry" : "accrual.voidEntry"),
    });
    return opened;
  };

  it("sends one confirm for a double click", async () => {
    const answer = held();
    const { t, fetchMock } = await open(settleHandler(action, () => answer.reply));
    fireEvent.click(button(t("accrual.confirm")));
    fireEvent.click(button(t("accrual.confirm")));
    answer.release(json(receipt(outcome)));
    expect(await screen.findByText(t("accrual.reversalSource"))).toBeTruthy();
    expect(sentTo(fetchMock, action)).toHaveLength(1);
  });

  it("clears the preview on a 409; the next confirm has a new key and the latest fingerprint", async () => {
    const latest = "d".repeat(64);
    const { t, fetchMock } = await open(
      settleHandler(
        action,
        (attempt) => (attempt === 1 ? refused(409, { reason: "stale" }) : json(receipt(outcome))),
        [fingerprint, latest],
      ),
    );
    fireEvent.click(button(t("accrual.confirm")));
    expect(await screen.findByText(t("accrual.error.stale"))).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(button(t("accrual.confirm")).disabled).toBe(true);
    fireEvent.click(button(t("accrual.previewAgain")));
    await waitFor(() => expect(button(t("accrual.confirm")).disabled).toBe(false));
    fireEvent.click(button(t("accrual.confirm")));
    expect(await screen.findByText(t("accrual.reversalSource"))).toBeTruthy();
    const [first, second] = sentTo(fetchMock, action);
    expect(second?.fingerprint).toBe(latest);
    expect(second?.commandKey).not.toBe(first?.commandKey);
  });

  it("retries a lost answer with the same key and fingerprint", async () => {
    const { t, fetchMock } = await open(
      settleHandler(action, (attempt) => (attempt === 1 ? lostResponse() : json(receipt(outcome)))),
    );
    fireEvent.click(button(t("accrual.confirm")));
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    expect(await screen.findByText(t("accrual.reversalSource"))).toBeTruthy();
    const [first, again] = sentTo(fetchMock, action);
    expect(again).toEqual(first);
  });
});
