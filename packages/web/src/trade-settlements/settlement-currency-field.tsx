import { useEffect, useRef, useState } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeSettlementCommandDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { CurrencySelect } from "../trade-fx/currency-select.tsx";
import type { InvoiceFx } from "../trade-invoices/invoice-fx-summary.tsx";

type Command = TradeSettlementCommandDto;
type ChangeDialogProps = { language: Language; onChange: () => void; onKeep: () => void };

/** Asks before a currency change clears the selected open items (FX-08b design decision 7). */
function CurrencyChangeDialog({ language, onChange, onKeep }: ChangeDialogProps) {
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

type SettlementCurrencyFieldProps = {
  company: Pick<CompanyDto, "code" | "currency">;
  language: Language;
  command: Command;
  rate: InvoiceFx["rate"] | undefined;
  onChange: (next: Command) => void;
};

/** The settlement currency; a change with items selected waits for the dialog's answer. */
export function SettlementCurrencyField(props: SettlementCurrencyFieldProps) {
  const { company, language, command, rate, onChange } = props;
  const [asked, setAsked] = useState<string | null>(null);
  const select = useRef<HTMLSelectElement>(null);
  const refocus = useRef(false);
  // Runs after the dialog's own cleanup closed it: outside an open modal the select is inert.
  useEffect(() => {
    if (asked || !refocus.current) return;
    refocus.current = false;
    select.current?.focus();
  }, [asked]);
  const change = (currency: string) => onChange({ ...command, currency, items: [] });
  const keep = () => {
    refocus.current = true;
    setAsked(null);
  };
  return (
    <>
      <CurrencySelect
        id="tset-currency"
        company={company}
        value={command.currency}
        language={language}
        rate={rate}
        selectRef={select}
        onChange={(code) => (command.items.length > 0 ? setAsked(code) : change(code))}
      />
      {asked && (
        <CurrencyChangeDialog
          language={language}
          onKeep={keep}
          onChange={() => {
            setAsked(null);
            change(asked);
          }}
        />
      )}
    </>
  );
}
