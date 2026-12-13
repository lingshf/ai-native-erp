// FG26-B §5, §11: [Choose entry] — candidates nearest first, a page at a time, the cross-period
// tick box, and one gate for [Match] and [Retry] (rules 29, 30).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BankText } from "../src/bank-statement/bank-labels.ts";
import { json } from "./support/ai-origin.ts";
import {
  candidate,
  entryId,
  figures,
  match,
  matched,
  openDetail,
  twoCandidates,
} from "./support/bank-matching.tsx";
import {
  base,
  detail,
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

/** Opens [Choose entry] for line 1 and returns the dialog with its [Match] button and tick box. */
async function openChooser(t: BankText) {
  fireEvent.click(
    await screen.findByRole("button", { name: t("bankStatement.chooseEntryLine", { line: 1 }) }),
  );
  const dialog = await screen.findByRole("dialog");
  const confirm = () =>
    within(dialog).getByRole("button", {
      name: t("bankStatement.match.confirm"),
    }) as HTMLButtonElement;
  const tick = () => within(dialog).queryByLabelText(t("bankStatement.match.confirmCrossPeriod"));
  return { dialog, confirm, tick };
}

describe("choosing an entry (§5, §11)", () => {
  it("asks for the cross-period tick only beyond 3 days, and refuses with the service's reason", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail()), json(detail("open", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [refused(409, "CONFLICT", { reason: "not_candidate" }), json(match, 201)],
    });
    const { dialog, confirm, tick } = await openChooser(t);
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

  it("loads the next page of candidates so every eligible entry can be chosen", async () => {
    const { t, fetchMock } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
      candidates: [
        json({ items: [candidate(2, 1)], nextCursor: "2_2026-03-07_k" }),
        json({ items: [candidate(9, 101)], nextCursor: null }),
      ],
    });
    const { dialog } = await openChooser(t);
    await within(dialog).findByText("INV-2");
    expect(within(dialog).queryByText("INV-9")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: t("bankStatement.loadMore") }));
    expect(await within(dialog).findByText("INV-9")).toBeTruthy();
    expect(within(dialog).getByText("INV-2")).toBeTruthy();
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).endsWith("/lines/1/candidates?cursor=2_2026-03-07_k"),
      ),
    ).toBe(true);
    expect(within(dialog).queryByRole("button", { name: t("bankStatement.loadMore") })).toBeNull();
  });

  it("does not retry a cross-period match once the tick is cleared", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail()), json(detail("open", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      candidates: [twoCandidates()],
      command: [refused(500, "INTERNAL_ERROR"), json(match, 201)],
    });
    const { dialog, confirm, tick } = await openChooser(t);
    const far = (await within(dialog).findByText("INV-5")).closest("tr") as HTMLElement;
    fireEvent.click(within(far).getByRole("radio"));
    fireEvent.click(tick() as HTMLElement);
    fireEvent.click(confirm());
    const retry = await within(dialog).findByRole("button", { name: t("master.retry") });
    fireEvent.click(tick() as HTMLElement);
    expect(retry.isConnected).toBe(false);
    expect(within(dialog).queryByRole("button", { name: t("master.retry") })).toBeNull();
    expect(confirm().disabled).toBe(true);
    expect(sent(`${base}/bank-matches`)).toHaveLength(1);
    fireEvent.click(tick() as HTMLElement);
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent(`${base}/bank-matches`)).toEqual([
      { statementId, lineNo: 1, entryId, journalLineNo: 2, confirmCrossPeriod: true },
      { statementId, lineNo: 1, entryId, journalLineNo: 2, confirmCrossPeriod: true },
    ]);
  });

  it("keeps the choice locked while a match is in flight, so it is sent once", async () => {
    let answer: (reply: Response) => void = () => undefined;
    const { t, sent } = openDetail({
      detail: [json(detail()), json(detail("open", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      candidates: [json({ items: [candidate(1, 1), candidate(2, 3)], nextCursor: null })],
      command: [new Promise<Response>((resolve) => (answer = resolve))],
    });
    const { dialog, confirm } = await openChooser(t);
    const radio = async (sourceRef: string) =>
      within((await within(dialog).findByText(sourceRef)).closest("tr") as HTMLElement).getByRole(
        "radio",
      ) as HTMLInputElement;
    fireEvent.click(await radio("INV-1"));
    fireEvent.click(confirm());
    const other = await radio("INV-2");
    await waitFor(() => expect(other.disabled).toBe(true));
    // jsdom still flips a disabled radio's DOM state, so the proof is what gets sent.
    fireEvent.click(other);
    expect(confirm().disabled).toBe(true);
    fireEvent.click(confirm());
    expect(sent(`${base}/bank-matches`)).toHaveLength(1);
    answer(json(match, 201));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent(`${base}/bank-matches`)).toEqual([
      { statementId, lineNo: 1, entryId, journalLineNo: 1 },
    ]);
  });
});
