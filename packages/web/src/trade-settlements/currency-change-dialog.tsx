import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";

type ChangeDialogProps = { language: Language; onChange: () => void; onKeep: () => void };

/** Asks before a currency change clears the selected open items (FX-08b design decision 7). */
export function CurrencyChangeDialog({ language, onChange, onKeep }: ChangeDialogProps) {
  const dialog = useModalDialog(onKeep);
  const t = (key: Parameters<typeof fxLabel>[1]) => fxLabel(language, key);
  return (
    <dialog
      aria-modal="true"
      aria-labelledby="tset-currency-title"
      aria-describedby="tset-currency-body"
      {...dialog}
    >
      <h3 id="tset-currency-title">{t("tfx.changeTitle")}</h3>
      <p id="tset-currency-body">{t("tfx.changeBody")}</p>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onKeep}>
          {t("tfx.keep")}
        </button>
        <button type="button" className="btn btn-primary" onClick={onChange}>
          {t("tfx.change")}
        </button>
      </div>
    </dialog>
  );
}
