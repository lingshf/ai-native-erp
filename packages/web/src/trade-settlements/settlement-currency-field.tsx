import { useEffect, useRef, useState } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeSettlementCommandDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { CurrencySelect } from "../trade-fx/currency-select.tsx";
import { CurrencyChangeDialog } from "../trade-fx/fx-lazy.tsx";
import type { InvoiceFx } from "../trade-invoices/invoice-fx-summary.tsx";

type Command = TradeSettlementCommandDto;
type SettlementCurrencyFieldProps = {
  company: Pick<CompanyDto, "code" | "currency">;
  language: Language;
  label: string;
  command: Command;
  rate: InvoiceFx["rate"] | undefined;
  onChange: (next: Command) => void;
};

/** The settlement currency; a change with items selected waits for the dialog's answer. */
export function SettlementCurrencyField(props: SettlementCurrencyFieldProps) {
  const { company, language, label, command, rate, onChange } = props;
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
        label={label}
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
