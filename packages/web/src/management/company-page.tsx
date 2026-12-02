import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { activeCompany, missingCompany } from "../companies/company-switcher.tsx";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import type { PageText } from "./page-text.ts";

/**
 * FAMA-03 / FAMA-06 (D857, D862): the company a management page works on, from `?company=`.
 * Loading, an unknown code and a failed list each show their own message; otherwise `render`
 * gets the company selector and the chosen code.
 */
export function CompanyPage({
  language,
  t,
  render,
}: {
  language: Language;
  t: PageText<never>;
  render: (selector: ReactNode, company: string) => ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = params.get("company");
  const company = activeCompany(items, asked);
  if (companies.isPending) return <p role="status">{t("master.loading")}</p>;
  if (companies.isSuccess && !company && asked !== null)
    return (
      <MessageBar tone="danger" role="alert">
        {missingCompany(language, asked)}
      </MessageBar>
    );
  if (companies.isError || !company)
    return (
      <MessageBar tone="danger" role="alert">
        {t("master.error")}{" "}
        <button type="button" className="btn btn-secondary" onClick={() => companies.refetch()}>
          {t("master.retry")}
        </button>
      </MessageBar>
    );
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
