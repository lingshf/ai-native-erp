import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import type { Preferences } from "./ui/index.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { type InventoryText, inventoryText } from "./ui/inventory-labels.ts";
import { countAddress, isCountsView } from "./inventory/counts/count-link.ts";
import { nextAddress } from "./inventory/inventory-link.ts";
import type { PageState } from "./inventory/paged.tsx";
import { InventoryWorkspace } from "./inventory/inventory-workspace.tsx";
import { useCompanies } from "./inventory/use-inventory.ts";
import "./pages/inventory.css";

const CountsView = lazy(() => import("./inventory/counts/counts-view.tsx"));

/** "Stock | Stock counts" (§16.12); the view is the address's `view`. */
function ViewTabs({
  t,
  counts,
  onChange,
}: {
  t: InventoryText;
  counts: boolean;
  onChange: (counts: boolean) => void;
}) {
  const tabs = [
    ["inv.tab.stock", false],
    ["inv.tab.counts", true],
  ] as const;
  return (
    <nav className="actions" aria-label={t("inv.title")}>
      {tabs.map(([key, value]) => (
        <button
          key={key}
          type="button"
          className={`btn ${counts === value ? "btn-primary" : "btn-secondary"}`}
          aria-current={counts === value ? "page" : undefined}
          onClick={() => onChange(value)}
        >
          {t(key)}
        </button>
      ))}
    </nav>
  );
}

function CompanySelect({
  t,
  value,
  codes,
  onChange,
}: {
  t: InventoryText;
  value: string;
  codes: readonly { code: string; name: string }[];
  onChange: (code: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor="inv-company">{t("master.company")}</label>
      <select id="inv-company" value={value} onChange={(event) => onChange(event.target.value)}>
        {/* An unknown company in the address selects this, so picking any real one fires change. */}
        {value === "" && (
          <option value="" disabled>
            {t("inv.company.choose")}
          </option>
        )}
        {codes.map((row) => (
          <option key={row.code} value={row.code}>
            {row.code} · {row.name}
          </option>
        ))}
      </select>
    </div>
  );
}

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
  const company = rows.find((row) => row.code === (asked ?? rows[0]?.code));
  const switchTo = (code: string) => {
    const next = nextAddress({ company: code, product: null });
    next.delete("count");
    setParams(next, { replace: true });
  };
  const counts = isCountsView(params);
  const showCounts = (value: boolean) =>
    setParams(countAddress({ view: value ? "counts" : null, count: null }), { replace: true });
  return (
    <section className="page inventory">
      <PageHeader
        title={t("inv.title")}
        description={t("inv.description")}
        context={
          <CompanySelect t={t} value={company?.code ?? ""} codes={rows} onChange={switchTo} />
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
        <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
          <CountsView key={company.code} company={company} language={preferences.language} t={t} />
        </Suspense>
      )}
    </section>
  );
}
