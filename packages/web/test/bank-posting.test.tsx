// FG26-C §6, §11: [Adjust], [Correct] and [Reverse adjustment] — previewed as a draft entry,
// posted only on [Approve posting] with the preview's fingerprint and one command key per preview,
// and locked while a request is in flight (rules 29, 30).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { DetailLine } from "../src/bank-statement/bank-api.ts";
import type { BankText } from "../src/bank-statement/bank-labels.ts";
import { json } from "./support/ai-origin.ts";
import {
  adjustmentId,
  candidate,
  draft,
  entryId,
  figures,
  match,
  matched,
  openDetail,
} from "./support/bank-matching.tsx";
import {
  base,
  detail,
  detailLine,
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

const receipt = { adjustmentId, entryId, match };
const adjusted: DetailLine = { ...matched(1), adjustments: [adjustmentId] };

/** Opens a line's dialog by its button and returns the dialog with its buttons. */
async function openDialog(t: BankText, opener: string) {
  fireEvent.click(await screen.findByRole("button", { name: opener }));
  const dialog = await screen.findByRole("dialog");
  const named = (name: string) => within(dialog).getByRole("button", { name }) as HTMLButtonElement;
  return {
    dialog,
    preview: () => named(t("bankStatement.posting.preview")),
    approve: () => named(t("bankStatement.posting.approve")),
  };
}

describe("adjusting a line (§6, §11)", () => {
  it("previews, approves with the preview's fingerprint, and keeps the command key on retry", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail()), json(detail("open", [adjusted]))],
      reconciliation: [json(figures("0.00"))],
      command: [json(draft("BANK:S:1:adj")), refused(503, "UNAVAILABLE"), json(receipt, 201)],
    });
    const { dialog, preview, approve } = await openDialog(
      t,
      t("bankStatement.adjustLine", { line: 1 }),
    );
    expect(preview().disabled).toBe(true);
    expect(approve().disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.adjust.kind")), {
      target: { value: "interest" },
    });
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.adjust.counterAccount")), {
      target: { value: " 6603 " },
    });
    fireEvent.click(preview());
    expect(await within(dialog).findByText("6603", { selector: "td" })).toBeTruthy();
    fireEvent.click(approve());
    fireEvent.click(await within(dialog).findByRole("button", { name: t("master.retry") }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const request = { statementId, lineNo: 1, kind: "interest", counterAccount: "6603" };
    const [previewed, first, retried] = [
      ...sent(`${base}/bank-adjustments/preview`),
      ...sent(`${base}/bank-adjustments`),
    ];
    expect(previewed).toEqual(request);
    expect(first).toEqual({
      ...request,
      fingerprint: "b".repeat(64),
      commandKey: expect.any(String),
      approve: true,
    });
    expect(retried).toEqual(first);
    expect(
      await screen.findByRole("button", { name: t("bankStatement.reverseLine", { line: 1 }) }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: t("bankStatement.unmatchLine", { line: 1 }) }),
    ).toBeNull();
  });

  it("asks for the cross-period tick on refusal, and an edit discards the draft", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
      command: [
        refused(400, "INVALID_REQUEST", { reason: "cross_period_unconfirmed" }),
        json(draft("BANK:S:1:adj", 9)),
      ],
    });
    const { dialog, preview, approve } = await openDialog(
      t,
      t("bankStatement.adjustLine", { line: 1 }),
    );
    const tick = () => within(dialog).queryByLabelText(t("bankStatement.match.confirmCrossPeriod"));
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.adjust.counterAccount")), {
      target: { value: "6603" },
    });
    expect(tick()).toBeNull();
    fireEvent.click(preview());
    expect(
      await within(dialog).findByText(t("bankStatement.error.cross_period_unconfirmed")),
    ).toBeTruthy();
    fireEvent.click(tick() as HTMLElement);
    expect(within(dialog).queryByRole("alert")).toBeNull();
    fireEvent.click(preview());
    expect(
      await within(dialog).findByText(t("bankStatement.match.gapOver", { days: 9, window: 3 }), {
        exact: false,
      }),
    ).toBeTruthy();
    expect(approve().disabled).toBe(false);
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.adjust.date")), {
      target: { value: "2026-04-01" },
    });
    expect(approve().disabled).toBe(true);
    expect(sent(`${base}/bank-adjustments/preview`)[1]).toMatchObject({ confirmCrossPeriod: true });
  });

  it("locks the form and both buttons while the preview is in flight", async () => {
    let answer: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      answer = resolve;
    });
    const { t, sent } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
      command: [pending],
    });
    const { dialog, preview, approve } = await openDialog(
      t,
      t("bankStatement.adjustLine", { line: 1 }),
    );
    const account = within(dialog).getByLabelText(
      t("bankStatement.adjust.counterAccount"),
    ) as HTMLInputElement;
    fireEvent.change(account, { target: { value: "6603" } });
    fireEvent.click(preview());
    await waitFor(() => expect(account.disabled).toBe(true));
    expect(preview().disabled).toBe(true);
    fireEvent.click(preview());
    expect(sent(`${base}/bank-adjustments/preview`)).toHaveLength(1);
    answer(json(draft("BANK:S:1:adj")));
    await waitFor(() => expect(approve().disabled).toBe(false));
    expect(account.disabled).toBe(false);
  });
});

describe("correcting a line (§6)", () => {
  it("chooses the entry line one cent away, then posts a correction against it", async () => {
    const cent = { ...candidate(1, 3), amount: "100.01", sourceRef: "INV-cent" };
    const { t, sent, fetchMock } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
      candidates: [json({ items: [cent], nextCursor: null })],
      command: [json(draft("BANK:S:1:corr")), json(receipt, 201)],
    });
    const { dialog, preview, approve } = await openDialog(
      t,
      t("bankStatement.correctLine", { line: 1 }),
    );
    expect(within(dialog).queryByLabelText(t("bankStatement.adjust.kind"))).toBeNull();
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.adjust.counterAccount")), {
      target: { value: "6603" },
    });
    expect(preview().disabled).toBe(true);
    const row = (await within(dialog).findByText("INV-cent")).closest("tr") as HTMLElement;
    fireEvent.click(within(row).getByRole("radio"));
    fireEvent.click(preview());
    await waitFor(() => expect(approve().disabled).toBe(false));
    fireEvent.click(approve());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith("/candidates?amount=cent")),
    ).toBe(true);
    expect(sent(`${base}/bank-adjustments/preview`)[0]).toEqual({
      statementId,
      lineNo: 1,
      kind: "correction",
      counterAccount: "6603",
      voucher: { entryId, journalLineNo: 3 },
    });
  });

  it("says so when no entry line is one cent away", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
      candidates: [json({ items: [], nextCursor: null })],
    });
    const { dialog } = await openDialog(t, t("bankStatement.correctLine", { line: 1 }));
    expect(await within(dialog).findByText(t("bankStatement.adjust.noVoucher"))).toBeTruthy();
  });
});

describe("reversing an adjustment (§6)", () => {
  it("previews the reversal on the given date and approves it", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail("open", [adjusted])), json(detail("open", [detailLine(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [json(draft("BANK:S:1:rev")), json({ adjustmentId, reversalEntryId: entryId }, 201)],
    });
    const { dialog, preview, approve } = await openDialog(
      t,
      t("bankStatement.reverseLine", { line: 1 }),
    );
    fireEvent.change(within(dialog).getByLabelText(t("bankStatement.reverse.date")), {
      target: { value: "2026-04-02" },
    });
    fireEvent.click(preview());
    expect(
      await within(dialog).findByText(
        t("bankStatement.posting.draft", { date: "2026-03-05", sourceRef: "BANK:S:1:rev" }),
      ),
    ).toBeTruthy();
    fireEvent.click(approve());
    expect(
      await screen.findByRole("button", { name: t("bankStatement.adjustLine", { line: 1 }) }),
    ).toBeTruthy();
    expect(sent(`${base}/bank-adjustments/${adjustmentId}/reverse`)).toEqual([
      { date: "2026-04-02" },
      {
        date: "2026-04-02",
        fingerprint: "b".repeat(64),
        commandKey: expect.any(String),
        approve: true,
      },
    ]);
  });

  it("explains a reversal dated before the correction chain", async () => {
    const { t } = openDetail({
      detail: [json(detail("open", [adjusted]))],
      reconciliation: [json(figures("0.00"))],
      command: [
        json(
          {
            code: "INVALID_REQUEST",
            messageKey: "error.invalid",
            params: {},
            fieldErrors: [{ path: "date", messageKey: "api.error.journals.correction" }],
            requestId: "3f0e9c55-6a43-4b2e-8f7a-0c1d2e3f4a5b",
            retryable: false,
          },
          400,
        ),
      ],
    });
    const { dialog, preview } = await openDialog(t, t("bankStatement.reverseLine", { line: 1 }));
    fireEvent.click(preview());
    expect(await within(dialog).findByText(t("bankStatement.error.reversal_date"))).toBeTruthy();
  });
});
