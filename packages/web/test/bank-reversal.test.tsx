// FG26-C §6: [Reverse adjustment] — previewed on the asked date, posted only on [Approve posting]
// with the preview's fingerprint, and refused when dated before the correction chain.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { json } from "./support/ai-origin.ts";
import { adjustmentId, draft, entryId, figures, openDetail } from "./support/bank-matching.tsx";
import { adjusted, openPostingDialog } from "./support/bank-posting.tsx";
import { base, detail, detailLine, stubModalDialogs } from "./support/bank-statements.tsx";

stubModalDialogs();

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

describe("reversing an adjustment (§6)", () => {
  it("previews the reversal on the given date and approves it", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail("open", [adjusted])), json(detail("open", [detailLine(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [json(draft("BANK:S:1:rev")), json({ adjustmentId, reversalEntryId: entryId }, 201)],
    });
    const { dialog, preview, approve } = await openPostingDialog(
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
    const { dialog, preview } = await openPostingDialog(
      t,
      t("bankStatement.reverseLine", { line: 1 }),
    );
    fireEvent.click(preview());
    expect(await within(dialog).findByText(t("bankStatement.error.reversal_date"))).toBeTruthy();
  });
});
