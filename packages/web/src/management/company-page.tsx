import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { activeCompany } from "../companies/company-switcher.tsx";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { companyNotice } from "../companies/company-lookup.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import type { Language } from "../ui/labels.ts";
import type { PageText } from "./page-text.ts";

/**
 * FAMA-03 / FAMA-06 (D857, D862): the company a management page works on, from `?company=`.
 * Until a loaded page has it, `companyNotice` says why (COMPANY-SWITCHER-01, D966); otherwise
 * `render` gets the company selector and the chosen code. `t` stays in the props for the pages
 * that pass it (D966 leaves their files alone); the shared labels come from `language`.
 */
export function CompanyPage({
  language,
  render,
}: {
  language: Language;
  t?: PageText<never>;
  render: (selector: ReactNode, company: string) => ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = params.get("company");
  const company = activeCompany(items, asked);
  const notice = companyNotice(companies, asked, company, language);
  if (notice !== null || !company) return notice;
  const selector = (
    <CompanySelector
      items={items}
      company={company}
      locked={false}
      hasNextPage={companies.hasNextPage}
      onSelect={(code) => setParams({ company: code })}
      onLoadMore={() => void companies.fetchNextPage()}
      t={ledgerT(language)}
      language={language}
    />
  );
  return render(selector, company.code);
}
