import { useEffect, useRef } from "react";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxText } from "../ui/fx-labels.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { postDeactivate } from "./fx-api.ts";
import { Failure, useProblem, useWrite } from "./fx-parts.tsx";

/** Confirms [Deactivate]; opens on [Cancel], and Esc or [Cancel] closes it (§11.3). */
export function DeactivateDialog({
  t,
  company,
  code,
  onClose,
  onDone,
}: {
  t: FxText;
  company: string;
  code: string;
  onClose: () => void;
  onDone: (row: FxCurrencyDto) => void;
}) {
  const dialog = useModalDialog(onClose);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => cancel.current?.focus(), []);
  const deactivate = useWrite(() => postDeactivate(company, code), onDone);
  const problem = useProblem(deactivate.error);
  return (
    <dialog aria-modal="true" aria-labelledby="fx-deactivate-text" {...dialog}>
      <p id="fx-deactivate-text">{t("fx.deactivateConfirm", { code })}</p>
      {problem?.kind === "conflict" && (
        <MessageBar tone="danger" role="alert">
          <p>{t("fx.error.accounting")}</p>
        </MessageBar>
      )}
      {problem && problem.kind !== "conflict" && <Failure t={t} onRetry={deactivate.run} />}
      <div className="ui-form-actions">
        <button ref={cancel} type="button" className="btn btn-secondary" onClick={onClose}>
          {t("master.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={deactivate.pending}
          onClick={deactivate.run}
        >
          {t("fx.deactivate")}
        </button>
      </div>
    </dialog>
  );
}
