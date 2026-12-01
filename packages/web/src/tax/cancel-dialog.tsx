import { useEffect, useRef, useState } from "react";
import type { TaxEventDto } from "@erp/core/contracts/tax-settlement";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { useOneClick } from "./tax-actions.ts";
import { Field, Problem, type TaxPage } from "./tax-parts.tsx";
import { prepareCancel } from "./tax-writes.ts";

/** Confirms cancelling the latest event; Esc or [Cancel] closes it and focus returns to the trigger. */
export function CancelDialog({
  page,
  event,
  onClose,
}: {
  page: TaxPage;
  event: TaxEventDto;
  onClose: () => void;
}) {
  const { company, t } = page;
  const dialog = useModalDialog(onClose);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);
  const [date, setDate] = useState(event.accountingDate);
  // Esc or [Cancel] unmounts the dialog, which aborts a cancel still previewing.
  const cancel = useOneClick(
    date,
    (signal) =>
      prepareCancel(event.eventId, { company: company.code, accountingDate: date }, signal),
    onClose,
    company.code,
  );
  return (
    <dialog aria-modal="true" aria-labelledby="tax-cancel-text" {...dialog}>
      <p id="tax-cancel-text">{t("tax.cancel.ask", { event: event.eventId })}</p>
      <Field id="tax-cancel-date" label={t("tax.preview.accountingDate")}>
        <input
          id="tax-cancel-date"
          type="date"
          value={date}
          onChange={(change) => setDate(change.target.value)}
        />
      </Field>
      {cancel.error !== null && <Problem page={page} error={cancel.error} onRetry={cancel.retry} />}
      <div className="ui-form-actions">
        <button ref={back} type="button" className="btn btn-secondary" onClick={onClose}>
          {t("master.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={cancel.pending || !date}
          onClick={cancel.run}
        >
          {t("tax.cancel.confirm")}
        </button>
      </div>
    </dialog>
  );
}
