// FG32-B (D1208, D1209) §9: the accruals tab of `/deferral-schedules` — the tabs, the list's
// status column and pending count, and the new accrual form's async rules (AC11b).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { json, writesOf } from "./support/ai-origin.ts";
import {
  accrualId,
  base,
  detail,
  detailPath,
  fingerprint,
  held,
  lostResponse,
  openPage,
  pathOf,
  preview,
  refused,
  summary,
} from "./support/accruals.tsx";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const tabs = () => screen.getByRole("navigation", { name: "摊销与应计" });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const shownDetail = (url: string) => (pathOf(url) === detailPath ? json(detail()) : undefined);
const schedules = (url: string) =>
  pathOf(url).endsWith("/deferral-schedules") ? json({ items: [], next: null }) : undefined;
const created = (url: string, init?: RequestInit) =>
  pathOf(url) === base && init?.method === "POST" ? json({ accrualId }, 201) : undefined;

describe("the tabs and the list (§9)", () => {
  it("switches to the accruals tab, marks it current and lists each status in words", async () => {
    const listed = (url: string) =>
      pathOf(url) === base
        ? json({ items: [summary(), summary("voided")], next: null, pendingCount: 1 })
        : undefined;
    const { t } = openPage("", (url) => listed(url) ?? schedules(url), "zh");
    const tab = await screen
      .findByRole("navigation", { name: "摊销与应计" })
      .then((nav) => within(nav).getByRole("link", { name: "应计与冲回" }));
    expect(
      within(tabs()).getByRole("link", { name: "摊销计划" }).getAttribute("aria-current"),
    ).toBe("page");
    fireEvent.click(tab);
    expect(await screen.findByRole("heading", { name: t("accrual.list") })).toBeTruthy();
    expect(
      within(tabs()).getByRole("link", { name: "应计与冲回" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(await screen.findByText(t("accrual.pendingCount", { count: 1 }))).toBeTruthy();
    const [, pending, voided] = screen.getAllByRole("row").map((row) => row.textContent);
    expect(pending).toContain(t("accrual.status.pending"));
    expect(voided).toContain(t("accrual.status.voided"));
  });
});

/** Opens the form, picks the kind and types the amount; returns what the page answered with. */
async function fillForm(handler: Parameters<typeof openPage>[1], teaching = false) {
  const opened = openPage("/accruals/new", handler, "en", teaching);
  const { t } = opened;
  await screen.findByRole("heading", { name: t("accrual.new") });
  fireEvent.click(screen.getByLabelText(t("accrual.kind.expense")));
  typeAmount(t, "1200.00");
  return opened;
}
const typeAmount = (t: ReturnType<typeof openPage>["t"], value: string) =>
  fireEvent.change(screen.getByLabelText(t("accrual.field.amount")), { target: { value } });

describe("the new accrual form (§2, §9)", () => {
  it("starts with no type, previews A and R and confirms into the detail", async () => {
    const { t, fetchMock } = openPage(
      "/accruals/new",
      (url, init) =>
        (pathOf(url) === `${base}/preview` ? json(preview("paired")) : undefined) ??
        created(url, init) ??
        shownDetail(url),
      "en",
    );
    await screen.findByRole("heading", { name: t("accrual.new") });
    for (const kind of ["expense", "revenue"] as const)
      expect((screen.getByLabelText(t(`accrual.kind.${kind}`)) as HTMLInputElement).checked).toBe(
        false,
      );
    fireEvent.click(screen.getByLabelText(t("accrual.kind.expense")));
    typeAmount(t, "1200.00");
    fireEvent.click(button(t("accrual.preview")));
    expect(await screen.findByRole("table", { name: t("accrual.reversalEntry") })).toBeTruthy();
    expect(screen.getByRole("table", { name: t("accrual.accrualEntry") })).toBeTruthy();
    fireEvent.click(button(t("accrual.confirm")));
    expect(await screen.findByRole("heading", { name: "Utilities January" })).toBeTruthy();
    expect(writesOf(fetchMock, base)[0]?.body).toMatchObject({ fingerprint, amountMinor: 120000 });
  });

  it("shows the reversal date R waits for on the pending path", async () => {
    const { t } = await fillForm((url) =>
      pathOf(url) === `${base}/preview` ? json(preview("pending")) : undefined,
    );
    fireEvent.click(button(t("accrual.preview")));
    expect(
      await screen.findByText(t("accrual.reversalLater", { date: "2026-02-01" })),
    ).toBeTruthy();
    expect(screen.queryByRole("table", { name: t("accrual.reversalEntry") })).toBeNull();
  });

  it("names the service's issue beside its field", async () => {
    const { t } = openPage(
      "/accruals/new",
      (url) =>
        pathOf(url) === `${base}/preview`
          ? json({ status: "invalid", issues: [{ path: "kind", code: "kind" }] })
          : undefined,
      "zh",
    );
    fireEvent.click(await screen.findByRole("button", { name: t("accrual.preview") }));
    expect(await screen.findByText(t("accrual.error.kind"))).toBeTruthy();
  });

  it("(i) drops a preview answered after an edit, even one typed back, and keeps [Confirm] away", async () => {
    const late = held();
    const { t } = await fillForm((url) =>
      pathOf(url) === `${base}/preview` ? late.reply : undefined,
    );
    fireEvent.click(button(t("accrual.preview")));
    typeAmount(t, "1300.00");
    typeAmount(t, "1200.00");
    late.release(json(preview("paired")));
    expect(await screen.findByText(t("accrual.edited"))).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("accrual.confirm") })).toBeNull();
  });

  it("(ii) clears the preview on any edit, and typing the old value back does not restore it", async () => {
    const { t } = await fillForm((url) =>
      pathOf(url) === `${base}/preview` ? json(preview("paired")) : undefined,
    );
    fireEvent.click(button(t("accrual.preview")));
    await screen.findByRole("button", { name: t("accrual.confirm") });
    fireEvent.change(screen.getByLabelText(t("accrual.field.name")), { target: { value: "x" } });
    expect(screen.queryByRole("button", { name: t("accrual.confirm") })).toBeNull();
    expect(screen.getByText(t("accrual.edited"))).toBeTruthy();
    typeAmount(t, "1300.00");
    typeAmount(t, "1200.00");
    fireEvent.change(screen.getByLabelText(t("accrual.field.name")), { target: { value: "" } });
    expect(screen.queryByRole("button", { name: t("accrual.confirm") })).toBeNull();
    expect(screen.getByText(t("accrual.edited"))).toBeTruthy();
  });

  it("(iii) sends one confirm while it is in flight", async () => {
    const answer = held();
    const { t, fetchMock } = await fillForm((url, init) =>
      pathOf(url) === `${base}/preview`
        ? json(preview("paired"))
        : pathOf(url) === base && init?.method === "POST"
          ? answer.reply
          : shownDetail(url),
    );
    fireEvent.click(button(t("accrual.preview")));
    fireEvent.click(await screen.findByRole("button", { name: t("accrual.confirm") }));
    fireEvent.click(button(t("accrual.confirm")));
    await waitFor(() => expect(button(t("accrual.confirm")).disabled).toBe(true));
    answer.release(json({ accrualId }, 201));
    await screen.findByRole("heading", { name: "Utilities January" });
    expect(writesOf(fetchMock, base)).toHaveLength(1);
  });

  it("(iv) blocks [Confirm] after a 409 until an edit and a new preview, then sends its fingerprint", async () => {
    const fresh = "c".repeat(64);
    let creates = 0;
    const { t, fetchMock } = await fillForm((url, init) => {
      if (pathOf(url) === `${base}/preview`)
        return json(
          preview(
            "paired",
            JSON.parse(String(init?.body)).amountMinor === 130000 ? fresh : fingerprint,
          ),
        );
      if (pathOf(url) === base && init?.method === "POST")
        return ++creates === 1
          ? refused(409, { reason: "turnover_exceeded" })
          : json({ accrualId }, 201);
      return shownDetail(url);
    });
    fireEvent.click(button(t("accrual.preview")));
    fireEvent.click(await screen.findByRole("button", { name: t("accrual.confirm") }));
    expect(await screen.findByText(t("accrual.error.turnover_exceeded"))).toBeTruthy();
    expect(button(t("accrual.confirm")).disabled).toBe(true);
    typeAmount(t, "1300.00");
    fireEvent.click(button(t("accrual.preview")));
    await waitFor(() => expect(button(t("accrual.confirm")).disabled).toBe(false));
    fireEvent.click(button(t("accrual.confirm")));
    await screen.findByRole("heading", { name: "Utilities January" });
    const [first, second] = writesOf(fetchMock, base).map((write) => write.body);
    expect(first?.fingerprint).toBe(fingerprint);
    expect(second?.fingerprint).toBe(fresh);
  });

  it("retries a confirm whose answer was lost with the same key and fingerprint", async () => {
    let creates = 0;
    const { t, fetchMock } = await fillForm((url, init) => {
      if (pathOf(url) === `${base}/preview`) return json(preview("paired"));
      if (pathOf(url) === base && init?.method === "POST")
        return ++creates === 1 ? lostResponse() : json({ accrualId });
      return shownDetail(url);
    });
    fireEvent.click(button(t("accrual.preview")));
    fireEvent.click(await screen.findByRole("button", { name: t("accrual.confirm") }));
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    await screen.findByRole("heading", { name: "Utilities January" });
    const [first, again] = writesOf(fetchMock, base).map((write) => write.body);
    expect(again).toEqual(first);
  });
});
