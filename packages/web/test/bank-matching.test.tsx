// FG26-B §5, §7, §11: the detail's match column, [Auto-match], [Choose entry] with its cross-period
// tick box, [Unmatch], and the read-only reconciliation (rules 29, 30).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { DetailLine } from "../src/bank-statement/bank-api.ts";
import { json } from "./support/ai-origin.ts";
import {
  base,
  detail,
  detailLine,
  openPage,
  pathOf,
  refused,
  statementId,
  stubModalDialogs,
} from "./support/bank-statements.tsx";

stubModalDialogs();

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const statementPath = `${base}/bank-statements/${statementId}`;
const entryId = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
const match: DetailLine["match"] = {
  id: "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  rule: "manual",
  entryId,
  journalLineNo: 1,
  dayGap: 2,
};
const matched = (lineNo: number): DetailLine => ({
  ...detailLine(lineNo),
  status: "matched",
  match,
});
const journalLine = (sourceRef: string, journalLineNo = 1) => ({
  entryId,
  journalLineNo,
  date: "2026-03-07",
  amount: "100.00",
  sourceRef,
  memo: "",
});
const candidate = (dayGap: number, journalLineNo: number) => ({
  ...journalLine(`INV-${dayGap}`, journalLineNo),
  dayGap,
});
const figures = (difference: string, over: Record<string, unknown> = {}) => ({
  bEnd: "1100.00",
  tOut: "0.00",
  tAhead: "0.00",
  difference,
  outstanding: [],
  nextCursor: null,
  unmatchedLines: [],
  ...over,
});

type Replies = Partial<Record<"detail" | "reconciliation" | "command", Response[]>>;
const commandPaths = [
  `${statementPath}/auto-match`,
  `${base}/bank-matches`,
  `${base}/bank-matches/${match.id}/unmatch`,
];

/** The detail page; each route answers from its own queue, the last reply repeating. */
function openDetail(replies: Replies) {
  const next = (queue: Response[] | undefined) =>
    queue && (queue.length > 1 ? queue.shift() : queue[0]?.clone());
  const opened = openPage(`/${statementId}`, (url, init) => {
    const path = pathOf(url);
    if (init?.method === "POST" && commandPaths.includes(path)) return next(replies.command);
    if (path === `${statementPath}/lines/1/candidates`)
      return json({ items: [candidate(2, 1), candidate(5, 2)] });
    if (path === `${statementPath}/reconciliation`) return next(replies.reconciliation);
    if (path === statementPath) return next(replies.detail);
    return undefined;
  });
  const sent = (path: string) =>
    opened.fetchMock.mock.calls
      .filter(([url, call]) => pathOf(String(url)) === path && call?.method === "POST")
      .map(([, call]) => JSON.parse(String(call?.body)));
  return { ...opened, sent };
}
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;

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

  it("asks for the cross-period tick only beyond 3 days, and refuses with the service's reason", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail()), json(detail("open", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [refused(409, "CONFLICT", { reason: "not_candidate" }), json(match, 201)],
    });
    fireEvent.click(
      await screen.findByRole("button", { name: t("bankStatement.chooseEntryLine", { line: 1 }) }),
    );
    const dialog = await screen.findByRole("dialog");
    const confirm = () =>
      within(dialog).getByRole("button", {
        name: t("bankStatement.match.confirm"),
      }) as HTMLButtonElement;
    const tick = () => within(dialog).queryByLabelText(t("bankStatement.match.confirmCrossPeriod"));
    const near = (await within(dialog).findByText("INV-2")).closest("tr") as HTMLElement;
    const far = within(dialog).getByText("INV-5").closest("tr") as HTMLElement;
    expect(near.textContent).toContain(t("bankStatement.match.gap", { days: 2 }));
    expect(near.textContent).not.toContain(
      t("bankStatement.match.gapOver", { days: 2, window: 3 }),
    );
    expect(far.textContent).toContain(t("bankStatement.match.gapOver", { days: 5, window: 3 }));
    expect(confirm().disabled).toBe(true);
    fireEvent.click(within(near).getByRole("radio"));
    expect(tick()).toBeNull();
    fireEvent.click(confirm());
    expect(await within(dialog).findByText(t("bankStatement.error.not_candidate"))).toBeTruthy();
    expect(sent(`${base}/bank-matches`)[0]).not.toHaveProperty("confirmCrossPeriod");
    fireEvent.click(within(far).getByRole("radio"));
    expect(
      within(dialog).getByText(t("bankStatement.match.crossPeriodWarning", { window: 3 })),
    ).toBeTruthy();
    expect(confirm().disabled).toBe(true);
    fireEvent.click(tick() as HTMLElement);
    expect(confirm().disabled).toBe(false);
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent(`${base}/bank-matches`)[1]).toEqual({
      statementId,
      lineNo: 1,
      entryId,
      journalLineNo: 2,
      confirmCrossPeriod: true,
    });
    expect(await screen.findByText(t("bankStatement.line.matched"))).toBeTruthy();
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

describe("reconciliation, read only (§7)", () => {
  it("says the difference only when there is one, and pages the outstanding items", async () => {
    const { t, fetchMock } = openDetail({
      detail: [json(detail())],
      reconciliation: [
        json(
          figures("-35.00", {
            outstanding: [journalLine("B5")],
            nextCursor: "c1",
            unmatchedLines: [1, 6],
          }),
        ),
        json(figures("-35.00", { outstanding: [journalLine("B6")] })),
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

  it("says a zero difference without the difference sentence", async () => {
    const { t } = openDetail({ detail: [json(detail())], reconciliation: [json(figures("0.00"))] });
    expect(await screen.findByText(t("bankStatement.reconcile.balanced"))).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.differs", { amount: "0.00" }))).toBeNull();
    expect(screen.getByText(t("bankStatement.reconcile.noOutstanding"))).toBeTruthy();
    expect(screen.getByText(t("bankStatement.reconcile.noneToBook"))).toBeTruthy();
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
