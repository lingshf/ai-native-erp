import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { CompanySwitcher } from "../companies/company-switcher.tsx";
import type { T } from "./types.ts";
export function CompanySelect({
  company,
  companies,
  dirty,
  changeCompany,
  loadCompanies,
  t,
  language,
}: {
  company: CompanyDto;
  companies: readonly CompanyDto[];
  dirty: boolean;
  changeCompany: (company: string) => void;
  loadCompanies: (() => void) | undefined;
  t: T;
  language: Language;
}) {
  return (
    <>
      <CompanySwitcher
        id="trpt-company"
        label={t("master.company")}
        language={language}
        companies={companies}
        value={company.code}
        disabled={dirty}
        onChange={changeCompany}
      />
      {loadCompanies && (
        <button type="button" className="btn btn-subtle" onClick={loadCompanies}>
          {t("master.loadMore")}
        </button>
      )}
    </>
  );
}
