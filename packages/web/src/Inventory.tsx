import { useSearchParams } from "react-router-dom";
import type { Preferences } from "./ui/index.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { type InventoryText, inventoryText } from "./ui/inventory-labels.ts";
import { countAddress, isCountsView } from "./inventory/counts/count-link.ts";
import { LazyCountsView, ViewTabs } from "./inventory/counts/count-tabs.tsx";
import { nextAddress } from "./inventory/inventory-link.ts";
import { mayLeaveGuarded } from "./leave-guard-history.ts";
import type { PageState } from "./inventory/paged.tsx";
import { InventoryWorkspace } from "./inventory/inventory-workspace.tsx";
import { useCompanies } from "./inventory/use-inventory.ts";
import { CompanySwitcher, activeCompany } from "./companies/company-switcher.tsx";
import "./pages/inventory.css";

/** Loading, failure with retry, and a company code from the address that does not exist. */
function CompaniesStatus({
  t,
  companies,
  missing,
}: {
  t: InventoryText;
  companies: PageState;
  missing: string | null;
}) {
  return (
    <>
      {companies.isPending && <p role="status">{t("master.loading")}</p>}
      {companies.isError && (
        <MessageBar tone="danger" role="alert">
          <p>{t("master.error")}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void companies.refetch()}
          >
            {t("master.retry")}
          </button>
        </MessageBar>
      )}
      {missing !== null && companies.isSuccess && (
        <MessageBar tone="danger" role="alert">
          <p>
            {t("inv.deepLink.company")} · {missing}
          </p>
        </MessageBar>
      )}
    </>
  );
}

/** INV-06: stock by product; the address names company, filters and the open product. INV-18 adds stock counts. */
export function Inventory({ preferences }: { preferences: Preferences }) {
  const t = inventoryText(preferences.language);
  const [params, setParams] = useSearchParams();
  const { pages: companies, rows } = useCompanies();
  const asked = params.get("company");
  const company = activeCompany(rows, asked);
  // The tabs and the company switch rewrite the address in place, which no click or history guard
  // sees, so they ask the armed guards first (an AI-filled count, D890).
  const go = (next: URLSearchParams) =>
    (`${next}` === `${params}` || mayLeaveGuarded()) && setParams(next, { replace: true });
  const switchTo = (code: string) => {
    const next = nextAddress({ company: code, product: null });
    next.delete("count");
    go(next);
  };
  const counts = isCountsView(params);
  const showCounts = (value: boolean) =>
    go(countAddress({ view: value ? "counts" : null, count: null }));
  return (
    <section className="page inventory">
      <PageHeader
        title={t("inv.title")}
        description={t("inv.description")}
        context={
          // An unknown company in the address selects the placeholder, so any real one fires change.
          <CompanySwitcher
            id="inv-company"
            label={t("master.company")}
            language={preferences.language}
            companies={rows}
            value={company?.code ?? ""}
            onChange={switchTo}
            placeholder={t("inv.company.choose")}
          />
        }
      />
      <TeachingTip teaching={preferences.teaching} title={t("inv.teachingTitle")}>
        {t(counts ? "inv.count.teaching" : "inv.teaching")}
      </TeachingTip>
      <ViewTabs t={t} counts={counts} onChange={showCounts} />
      <CompaniesStatus t={t} companies={companies} missing={company ? null : asked} />
      {company && !counts && (
        <InventoryWorkspace key={company.code} company={company} preferences={preferences} t={t} />
      )}
      {company && counts && (
        <LazyCountsView company={company} language={preferences.language} t={t} />
      )}
    </section>
  );
}
