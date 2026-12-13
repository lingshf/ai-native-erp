// FG26-B §5, §7, §11: the detail's match column, [Auto-match], [Unmatch], and the
// reconciliation (rules 29, 30); FG26-C's sentences and actions are in bank-closing.test.tsx. [Choose entry] is in bank-match-dialog.test.tsx.
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { DetailLine } from "../src/bank-statement/bank-api.ts";
import { json } from "./support/ai-origin.ts";
import {
  button,
  figures,
  match,
  matched,
  openDetail,
  outstandingLine,
} from "./support/bank-matching.tsx";
import { base, detail, detailLine, refused, stubModalDialogs } from "./support/bank-statements.tsx";

stubModalDialogs();

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

describe("matching lines (§5, §11)", () => {
  it("auto-matches, then shows each line's new state with its icon", async () => {
    const pending: DetailLine = { ...detailLine(1), status: "pending" };
    const ambiguous: DetailLine = { ...detailLine(2), status: "ambiguous" };
    const { t } = openDetail({
      detail: [
        json(detail("open", [pending, ambiguous])),
        json(detail("open", [matched(1), ambiguous])),
      ],
      reconciliation: [json(figures("0.00"))],
      command: [json({ matched: 1, ambiguous: [2], contended: [] })],
    });
    const table = await screen.findByRole("table", { name: t("bankStatement.lines") });
    expect(within(table).getByText(t("bankStatement.line.pending"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.autoMatch")));
    expect(
      await screen.findByText(
        t("bankStatement.autoMatchResult", { matched: 1, ambiguous: 1, contended: 0 }),
      ),
    ).toBeTruthy();
    const row = (await within(table).findByText(t("bankStatement.line.matched"))).closest("tr");
    expect(row?.textContent).toContain("✓");
    expect(
      within(row as HTMLElement).getByRole("button", {
        name: t("bankStatement.unmatchLine", { line: 1 }),
      }),
    ).toBeTruthy();
    expect(within(table).getByText(t("bankStatement.line.ambiguous"))).toBeTruthy();
  });

  it("unmatches after a refusal, and offers no action on a completed statement", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail("open", [matched(1)])), json(detail())],
      reconciliation: [json(figures("0.00"))],
      command: [
        refused(409, "CONFLICT", { reason: "reverse_required" }),
        json({ unmatched: true }),
      ],
    });
    const unmatch = await screen.findByRole("button", {
      name: t("bankStatement.unmatchLine", { line: 1 }),
    });
    fireEvent.click(unmatch);
    expect(await screen.findByText(t("bankStatement.error.reverse_required"))).toBeTruthy();
    fireEvent.click(unmatch);
    expect(
      await screen.findByRole("button", { name: t("bankStatement.chooseEntryLine", { line: 1 }) }),
    ).toBeTruthy();
    expect(sent(`${base}/bank-matches/${match.id}/unmatch`)).toEqual([{}, {}]);
    cleanup();
    openDetail({
      detail: [json(detail("completed", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
    });
    expect(await screen.findByText(t("bankStatement.line.matched"))).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("bankStatement.autoMatch") })).toBeNull();
    expect(
      screen.queryByRole("button", { name: t("bankStatement.unmatchLine", { line: 1 }) }),
    ).toBeNull();
  });
});

describe("reconciliation (§7)", () => {
  it("says the difference only when there is one, and pages the outstanding items", async () => {
    const { t, fetchMock } = openDetail({
      detail: [json(detail())],
      reconciliation: [
        json(
          figures("-35.00", {
            outstanding: [outstandingLine("B5")],
            nextCursor: "c1",
            unmatchedLines: [1, 6],
          }),
        ),
        json(figures("-35.00", { outstanding: [outstandingLine("B6")] })),
      ],
    });
    expect(
      await screen.findByText(t("bankStatement.reconcile.differs", { amount: "−35.00" })),
    ).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.balanced"))).toBeNull();
    expect(
      screen.getByText(t("bankStatement.reconcile.toBookLines", { lines: "1, 6" })),
    ).toBeTruthy();
    fireEvent.click(button(t("bankStatement.loadMore")));
    const table = await screen.findByRole("table", {
      name: t("bankStatement.reconcile.outstanding"),
    });
    await waitFor(() => expect(within(table).getByText("B6")).toBeTruthy());
    expect(within(table).getByText("B5")).toBeTruthy();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith("/reconciliation?cursor=c1")),
    ).toBe(true);
    expect(screen.queryByRole("button", { name: t("bankStatement.loadMore") })).toBeNull();
  });

  it("says a zero difference without the difference sentence while lines remain to book", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00", { unmatchedLines: [1] }))],
    });
    expect(await screen.findByText(t("bankStatement.reconcile.balanced"))).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.differs", { amount: "0.00" }))).toBeNull();
    expect(screen.queryByText(t("bankStatement.reconcile.completable"))).toBeNull();
    expect(screen.getByText(t("bankStatement.reconcile.noOutstanding"))).toBeTruthy();
  });

  it("explains amount_range instead of showing figures", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [refused(422, "UNPROCESSABLE", { reason: "amount_range" })],
    });
    expect(await screen.findByText(t("bankStatement.error.amount_range"))).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.bEnd"))).toBeNull();
  });
});
