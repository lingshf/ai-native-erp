// FG32-A (D1197) §11: the `/deferral-schedules` page — the new schedule form with no method
// preselected, preview before confirm, the detail's period actions and refusals, and AC11's
// teaching comparison of both methods.
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { json, writesOf } from "./support/ai-origin.ts";
import {
  base,
  detail,
  detailPath,
  entry,
  fingerprint,
  openPage,
  pathOf,
  preview,
  refused,
  scheduleId,
  summary,
} from "./support/deferral-schedules.tsx";
import { stubModalDialogs } from "./support/bank-statements.tsx";

stubModalDialogs();
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const schedule =
  (states: Parameters<typeof detail>[0], overrides = {}) =>
  (url: string) =>
    pathOf(url) === detailPath ? json(detail(states, overrides)) : undefined;
/** The write reached the service but its answer never came back. */
const lostResponse = () => Promise.reject(new TypeError("Failed to fetch"));

describe("the schedule list (§11, NAV-01a reachedFromMenu)", () => {
  const listed = (url: string) =>
    pathOf(url) === base ? json({ items: [summary()], next: null }) : undefined;

  it("opens a schedule from its row link", async () => {
    const { t } = openPage("", (url) => listed(url) ?? schedule(["toPost"])(url), "en");
    await screen.findByRole("heading", { name: t("deferral.list") });
    fireEvent.click(await screen.findByRole("link", { name: "Office rent Q1" }));
    expect(await screen.findByRole("heading", { name: "Office rent Q1" })).toBeTruthy();
  });

  it("opens the new schedule form from its action", async () => {
    const { t } = openPage("", listed, "en");
    fireEvent.click(await screen.findByRole("link", { name: t("deferral.new") }));
    expect(await screen.findByRole("heading", { name: t("deferral.new") })).toBeTruthy();
  });
});

describe("the new schedule form (§2, OQ-08)", () => {
  it("starts with no method, previews the periods and confirms with the preview's fingerprint", async () => {
    const { t, fetchMock } = openPage(
      "/new",
      (url, init) => {
        if (pathOf(url) === `${base}/preview`) return json(preview);
        if (pathOf(url) === base && init?.method === "POST") return json({ scheduleId }, 201);
        return schedule(["toPost", "notDue", "notDue"])(url);
      },
      "en",
    );
    await screen.findByRole("heading", { name: t("deferral.new") });
    for (const method of ["monthly", "daily"] as const)
      expect(
        (screen.getByLabelText(t(`deferral.method.${method}`)) as HTMLInputElement).checked,
      ).toBe(false);
    fireEvent.click(screen.getByLabelText(t("deferral.kind.prepaid")));
    fireEvent.click(screen.getByLabelText(t("deferral.method.monthly")));
    fireEvent.change(screen.getByLabelText(t("deferral.field.totalMinor")), {
      target: { value: "1000.00" },
    });
    fireEvent.click(button(t("deferral.preview")));
    const periods = await screen.findByRole("table", { name: t("deferral.periods") });
    expect(within(periods).getByText("333.34")).toBeTruthy();
    expect(writesOf(fetchMock, `${base}/preview`)[0]?.body).toMatchObject({
      kind: "prepaid",
      method: "monthly",
      totalMinor: 100000,
    });
    fireEvent.click(button(t("deferral.confirm")));
    expect(await screen.findByRole("heading", { name: "Office rent Q1" })).toBeTruthy();
    expect(writesOf(fetchMock, base)[0]?.body).toMatchObject({ fingerprint, totalMinor: 100000 });
  });

  it("retries a confirm whose response was lost with the same command key", async () => {
    let creates = 0;
    const { t, fetchMock } = openPage(
      "/new",
      (url, init) => {
        if (pathOf(url) === `${base}/preview`) return json(preview);
        if (pathOf(url) === base && init?.method === "POST")
          return ++creates === 1 ? lostResponse() : json({ scheduleId });
        return schedule(["toPost", "notDue", "notDue"])(url);
      },
      "zh",
    );
    await screen.findByRole("heading", { name: t("deferral.new") });
    fireEvent.click(button(t("deferral.preview")));
    fireEvent.click(await screen.findByRole("button", { name: t("deferral.confirm") }));
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    expect(await screen.findByRole("heading", { name: "Office rent Q1" })).toBeTruthy();
    const [first, again] = writesOf(fetchMock, base).map((write) => write.body);
    expect(again).toEqual(first);
    expect(writesOf(fetchMock, `${base}/preview`)).toHaveLength(1);
  });

  it("shows the service's issue beside its field", async () => {
    const { t } = openPage(
      "/new",
      (url) =>
        pathOf(url) === `${base}/preview`
          ? json({ status: "invalid", issues: [{ path: "method", code: "method" }] })
          : undefined,
      "zh",
    );
    await screen.findByRole("heading", { name: t("deferral.new") });
    fireEvent.click(button(t("deferral.preview")));
    expect(await screen.findByText(t("deferral.error.method"))).toBeTruthy();
  });
});

describe("the schedule detail (§6, §7, §11)", () => {
  it("posts the next period through the entry layer, and says a refusal in words", async () => {
    const { t } = openPage(
      `/${scheduleId}`,
      (url) =>
        pathOf(url) === `${detailPath}/periods/2026-01/post`
          ? refused(409, "CONFLICT", { reason: "period_closed" })
          : schedule(["toPost", "notDue", "notDue"])(url),
      "en",
    );
    await screen.findByRole("heading", { name: "Office rent Q1" });
    expect(button(`✦ ${t("deferral.interpret")}`)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: t("deferral.post") })).toHaveLength(1);
    fireEvent.click(button(t("deferral.post")));
    expect(await screen.findByText(t("deferral.error.period_closed"))).toBeTruthy();
  });

  it("previews the reversal of the latest posted period before confirming", async () => {
    const { t, fetchMock } = openPage(
      `/${scheduleId}`,
      (url, init) => {
        if (pathOf(url) !== `${detailPath}/periods/2026-02/reverse`)
          return schedule(["posted", "posted", "toPost"], { nextPeriod: "2026-03" })(url);
        const body = JSON.parse(String(init?.body)) as { approve?: boolean };
        if (!body.approve) return json(entry("2026-02"));
        return json({ scheduleId, period: "2026-02", attempt: 1, entryId: "r-1" }, 201);
      },
      "en",
    );
    await screen.findByRole("heading", { name: "Office rent Q1" });
    expect(screen.getAllByRole("button", { name: t("deferral.reverse") })).toHaveLength(1);
    fireEvent.click(button(t("deferral.reverse")));
    const lines = await screen.findByRole("table", { name: t("deferral.entry.lines") });
    expect(within(lines).getByText("1123 Prepaid")).toBeTruthy();
    fireEvent.click(button(t("deferral.entry.confirmReverse")));
    await waitFor(() =>
      expect(writesOf(fetchMock, `${detailPath}/periods/2026-02/reverse`)[1]?.body).toMatchObject({
        approve: true,
        fingerprint,
      }),
    );
  });

  it("retries a period confirm whose response was lost with the same command key", async () => {
    const postPath = `${detailPath}/periods/2026-01/post`;
    let confirms = 0;
    const { t, fetchMock } = openPage(
      `/${scheduleId}`,
      (url, init) => {
        if (pathOf(url) !== postPath) return schedule(["toPost", "notDue", "notDue"])(url);
        const body = JSON.parse(String(init?.body)) as { approve?: boolean };
        if (!body.approve) return json(entry("2026-01"));
        const receipt = { scheduleId, period: "2026-01", attempt: 1, entryId: "p-1" };
        return ++confirms === 1 ? lostResponse() : json(receipt);
      },
      "en",
    );
    await screen.findByRole("heading", { name: "Office rent Q1" });
    fireEvent.click(button(t("deferral.post")));
    await screen.findByRole("table", { name: t("deferral.entry.lines") });
    fireEvent.click(button(t("deferral.entry.confirmPost")));
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    await waitFor(() => expect(confirms).toBe(2));
    const [shown, first, again] = writesOf(fetchMock, postPath).map((write) => write.body);
    expect(shown).toEqual({});
    expect(first).toMatchObject({ approve: true, fingerprint });
    expect(again).toEqual(first);
  });

  it("marks an invalidated source and disables posting", async () => {
    const { t } = openPage(
      `/${scheduleId}`,
      schedule(["toPost", "notDue", "notDue"], { sourceStatus: "reversed" }),
      "zh",
    );
    expect(await screen.findByText(t("deferral.sourceReversed"))).toBeTruthy();
    expect(button(t("deferral.post")).disabled).toBe(true);
  });

  it("refuses an id that is not a schedule id before any request", async () => {
    const { t } = openPage("/not-an-id", () => undefined, "en");
    expect(await screen.findByText(t("deferral.invalidId"))).toBeTruthy();
  });
});

describe("AC11: the teaching comparison of both methods", () => {
  it.each([true, false])(
    "teaching %s shows or hides the comparison and its rounding note",
    async (teaching) => {
      const { t } = openPage(
        `/${scheduleId}`,
        schedule(["toPost", "notDue", "notDue"]),
        "zh",
        teaching,
      );
      await screen.findByRole("heading", { name: "Office rent Q1" });
      const table = screen.queryByRole("table", { name: t("deferral.comparison.title") });
      const note = screen.queryByText(t("deferral.comparison.note"));
      expect(Boolean(table)).toBe(teaching);
      expect(Boolean(note)).toBe(teaching);
      if (table) expect(within(table).getByText("344.45")).toBeTruthy();
    },
  );
});
