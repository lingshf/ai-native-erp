import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { BANK_REOPEN_REASON_MAX } from "@erp/core/contracts/bank-closing";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { type StatementDetail, postComplete, postReopen } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, useStatementRefresh } from "./bank-shared.tsx";

// FG26-C §7, §11: an open statement offers [Complete reconciliation]; a completed one
// [Reopen] with a reason of 1–200 characters. The service refuses with the reason, shown as is.

type Props = { company: string; statement: StatementDetail; t: BankText };

function CompleteAction({ company, statement, t }: Props) {
  const refresh = useStatementRefresh(company, statement);
  const completing = useMutation({
    mutationFn: () => postComplete(company, statement.id),
    onSuccess: refresh,
  });
  return (
    <div className="bank-close-actions">
      <button
        type="button"
        className="btn btn-primary"
        disabled={completing.isPending}
        onClick={() => completing.mutate()}
      >
        {t("bankStatement.complete")}
      </button>
      <ActionError error={completing.error} retry={() => completing.mutate()} t={t} />
    </div>
  );
}

function ReopenAction({ company, statement, t }: Props) {
  const refresh = useStatementRefresh(company, statement);
  const [reason, setReason] = useState<string>();
  const reopening = useMutation({
    mutationFn: (given: string) => postReopen(company, statement.id, given),
    onSuccess: async () => {
      setReason(undefined);
      await refresh();
    },
  });
  const trimmed = reason?.trim() ?? "";
  const confirmable =
    !reopening.isPending && trimmed.length > 0 && trimmed.length <= BANK_REOPEN_REASON_MAX;
  if (reason === undefined)
    return (
      <div className="bank-close-actions">
        <button type="button" className="btn btn-secondary" onClick={() => setReason("")}>
          {t("bankStatement.reopen")}
        </button>
      </div>
    );
  return (
    <MessageBar tone="warning">
      <label>
        {t("bankStatement.reopenReason")}
        <textarea
          value={reason}
          maxLength={BANK_REOPEN_REASON_MAX}
          disabled={reopening.isPending}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="btn btn-primary"
        disabled={!confirmable}
        onClick={() => reopening.mutate(trimmed)}
      >
        {t("bankStatement.reopenConfirm")}
      </button>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={reopening.isPending}
        onClick={() => {
          reopening.reset();
          setReason(undefined);
        }}
      >
        {t("bankStatement.reopenCancel")}
      </button>
      <ActionError error={reopening.error} retry={() => reopening.mutate(trimmed)} t={t} />
    </MessageBar>
  );
}

export function CloseActions(props: Props) {
  switch (props.statement.status) {
    case "open":
      return <CompleteAction {...props} />;
    case "completed":
      return <ReopenAction {...props} />;
    case "voided":
      return null;
  }
}
