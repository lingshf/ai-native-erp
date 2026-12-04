import { lazy, Suspense } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";

const CountsView = lazy(() => import("./counts-view.tsx"));
/** AI-11: declared beside the counts view's lazy import so they share this chunk's preload table. */
export const LazyCountAiFill = lazy(() => import("./count-ai-fill.tsx"));

/**
 * Whether the inventory page may rewrite its address now (D890). The AI fill sets it while it is
 * mounted, so the tabs and the company switch ask the armed leave guards first.
 */
export const countsLeave = { mayLeave: () => true };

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
  t,
  ...props
}: {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
}) {
  return (
    <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
      <CountsView key={props.company.code} {...props} t={t} />
    </Suspense>
  );
}
