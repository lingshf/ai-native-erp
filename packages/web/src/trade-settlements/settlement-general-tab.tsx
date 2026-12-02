import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeSettlementCommandDto } from "@erp/core/contracts/trade-documents";
import { FastTab } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import type { InvoiceFx } from "../trade-invoices/invoice-fx-summary.tsx";
import type { T } from "./settlement-model.ts";
import { SettlementCurrencyField } from "./settlement-currency-field.tsx";

type SettlementGeneralTabProps = {
  t: T;
  company: CompanyDto;
  language: Language;
  command: TradeSettlementCommandDto;
  rate: InvoiceFx["rate"] | undefined;
  locked: boolean;
  onChange: (next: TradeSettlementCommandDto) => void;
};

export function SettlementGeneralTab(props: SettlementGeneralTabProps) {
  const { t, company, language, command, rate, locked, onChange } = props;
  return (
    <FastTab id="tset-general" title={t("master.general")}>
      <fieldset disabled={locked} className="ui-form-grid">
        <div className="ui-field">
          <label htmlFor="tset-side">{t("trade.side")}</label>
          <select
            id="tset-side"
            value={command.side}
            onChange={(e) =>
              onChange({ ...command, side: e.target.value === "AR" ? "AR" : "AP", items: [] })
            }
          >
            <option value="AP">{t("trade.AP")}</option>
            <option value="AR">{t("trade.AR")}</option>
          </select>
        </div>
        <div className="ui-field">
          <label htmlFor="tset-party">{t("tinv.party")}</label>
          <input
            id="tset-party"
            value={command.party}
            onChange={(e) => onChange({ ...command, party: e.target.value, items: [] })}
          />
        </div>
        <SettlementCurrencyField
          company={company}
          language={language}
          label={t("tinv.currency")}
          command={command}
          rate={rate}
          onChange={onChange}
        />
        {(["accountingDate", "documentDate", "taxDate"] as const).map((field) => (
          <div key={field} className="ui-field">
            <label htmlFor={`tset-${field}`}>{t(`tinv.${field}`)}</label>
            <input
              id={`tset-${field}`}
              type="date"
              value={command[field]}
              onChange={(e) => onChange({ ...command, [field]: e.target.value })}
            />
          </div>
        ))}
      </fieldset>
    </FastTab>
  );
}
