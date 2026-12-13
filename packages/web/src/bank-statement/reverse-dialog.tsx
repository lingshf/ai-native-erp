import { useState } from "react";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { postReversal, postReversalPreview } from "./bank-api.ts";
import { ActionError } from "./bank-shared.tsx";
import type { Shown } from "./match-candidate-table.tsx";
import { ApprovalActions, PostingDraft, usePostingApproval } from "./posting-approval.tsx";

// FG26-C §6, §11: [Reverse adjustment] — the only way to reverse a BANK entry. The draft reversal
// is dated as the service decides unless a date is given; it posts only on [Approve posting].

export function ReverseDialog({
  company,
  adjustmentId,
  lineNo,
  t,
  language,
  onClose,
  onPosted,
}: Shown & {
  company: string;
  adjustmentId: string;
  lineNo: number;
  onClose: () => void;
  onPosted: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const [date, setDate] = useState("");
  const approval = usePostingApproval(
    (on: string) => postReversalPreview(company, adjustmentId, on),
    (on, confirm) => postReversal(company, adjustmentId, on, confirm),
    onPosted,
  );
  const { locked, previewed } = approval;
  return (
    <dialog aria-modal="true" aria-labelledby="bank-reverse-title" {...dialog}>
      <h2 id="bank-reverse-title">{t("bankStatement.reverse.title", { line: lineNo })}</h2>
      <label>
        {t("bankStatement.reverse.date")}
        <input
          type="date"
          value={date}
          disabled={locked}
          onChange={(event) => {
            if (approval.edited()) setDate(event.target.value);
          }}
        />
      </label>
      {previewed && (
        <PostingDraft preview={previewed.preview} gapped={false} t={t} language={language} />
      )}
      <ActionError error={approval.error} retry={approval.retry} t={t} />
      <ApprovalActions
        previewable={!locked}
        approvable={!locked && previewed !== undefined}
        onPreview={() => approval.requestPreview(date)}
        onApprove={approval.approveDraft}
        onClose={onClose}
        t={t}
      />
    </dialog>
  );
}
