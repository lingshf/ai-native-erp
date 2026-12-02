import { lazy, Suspense } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";

const CountsView = lazy(() => import("./counts-view.tsx"));

/** "Stock | Stock counts" (§16.12); the view is the address's `view`. */
export function ViewTabs({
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

/** The counts view in its own chunk (D822), loaded the first time the tab opens. */
export function LazyCountsView({
  company,
  language,
  t,
}: {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
}) {
  return (
    <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
      <CountsView key={company.code} company={company} language={language} t={t} />
    </Suspense>
  );
}
