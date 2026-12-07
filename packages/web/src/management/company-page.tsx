import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import {
  activeCompany,
  lookupCompany,
  missingCompany,
  unlistedCompany,
} from "../companies/company-switcher.tsx";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import type { PageText } from "./page-text.ts";

/** A message and its one way out: an error is an alert, anything else a status. */
function Notice({ error, text, action, run }: NoticeProps) {
  return (
    <MessageBar tone={error ? "danger" : "info"} role={error ? "alert" : "status"}>
      {text}{" "}
      <button type="button" className="btn btn-secondary" onClick={run}>
        {action}
      </button>
    </MessageBar>
  );
}
type NoticeProps = { error: boolean; text: string; action: string; run: () => void };

/**
 * FAMA-03 / FAMA-06 (D857, D862): the company a management page works on, from `?company=`.
 * Loading, a code not on the pages read so far (load the next page), one no page has and a failed
 * read each show their own message (COMPANY-SWITCHER-01, D966); otherwise `render` gets the company
 * selector and the chosen code. `onSelect` replaces the default switch to `?company=<code>`.
 */
export function CompanyPage({
  language,
  t,
  render,
  onSelect,
}: {
  language: Language;
  t: PageText<never>;
  render: (selector: ReactNode, company: string) => ReactNode;
  onSelect?: (code: string) => void;
}) {
  const [params, setParams] = useSearchParams();
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = params.get("company");
  const company = activeCompany(items, asked);
  const lookup = lookupCompany(companies, asked);
  const more = () => void companies.fetchNextPage();
  // A failed later page is read again from its cursor; refetch() would reread only page one.
  const retry = () => void (companies.isFetchNextPageError ? more() : companies.refetch());
  const failed = <Notice error text={t("master.error")} action={t("master.retry")} run={retry} />;
  if (companies.isError) return failed;
  if (companies.isPending || lookup === "loading")
    return <p role="status">{t("master.loading")}</p>;
  if (lookup === "unlisted") {
    const text = unlistedCompany(language, asked ?? "");
    const loadMore = ledgerT(language)("master.loadMore");
    return <Notice error={false} text={text} action={loadMore} run={more} />;
  }
  if (lookup === "missing")
    return (
      <MessageBar tone="danger" role="alert">
        {missingCompany(language, asked ?? "")}
      </MessageBar>
    );
  if (!company) return failed;
  const selector = (
    <CompanySelector
      items={items}
      company={company}
      locked={false}
      hasNextPage={companies.hasNextPage}
      onSelect={onSelect ?? ((code) => setParams({ company: code }))}
      onLoadMore={more}
      t={ledgerT(language)}
      language={language}
    />
  );
  return render(selector, company.code);
}
