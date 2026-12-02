import type { Language } from "../ui/index.ts";
import { CompanySwitcher } from "../companies/company-switcher.tsx";
import type { CloseText } from "./close-text.ts";
import type { PeriodSelection } from "./use-period-selection.ts";

type PickerSelection = Pick<
  PeriodSelection,
  | "setParams"
  | "company"
  | "companies"
  | "periods"
  | "companyOptions"
  | "periodOptions"
  | "selectedCompany"
  | "selectedPeriod"
  | "locked"
  | "selectionLocked"
>;

export function PeriodPicker({
  t,
  language,
  selection,
}: {
  t: CloseText;
  language: Language;
  selection: PickerSelection;
}) {
  const { setParams, company, companies, periods, companyOptions, periodOptions } = selection;
  const { selectedCompany, selectedPeriod, locked, selectionLocked } = selection;
  return (
    <>
      <CompanySwitcher
        id="close-company"
        label={t("master.company")}
        language={language}
        companies={companyOptions}
        value={selectedCompany?.code ?? ""}
        disabled={selectionLocked}
        onChange={(code) => setParams({ company: code })}
      />
      {companies.hasNextPage && (
        <button
          className="btn btn-secondary"
          disabled={selectionLocked}
          type="button"
          onClick={() => void companies.fetchNextPage()}
        >
          {t("master.loadMore")}
        </button>
      )}
      <div className="field">
        <label htmlFor="close-month">{t("ledger.period")}</label>
        <select
          id="close-month"
          disabled={selectionLocked}
          value={selectedPeriod?.month ?? ""}
          onChange={(event) =>
            setParams({ company: company?.code ?? "", month: event.target.value })
          }
        >
          {periodOptions.map((item) => (
            <option key={item.month}>{item.month}</option>
          ))}
        </select>
      </div>
      {periods.hasNextPage && (
        <button
          className="btn btn-secondary"
          disabled={locked}
          type="button"
          onClick={() => void periods.fetchNextPage()}
        >
          {t("master.loadMore")}
        </button>
      )}
    </>
  );
}
