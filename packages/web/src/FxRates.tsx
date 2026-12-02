import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import type { Preferences } from "./ui/index.ts";
import { CompanySwitcher, firstCompany } from "./companies/company-switcher.tsx";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { fxText } from "./ui/fx-labels.ts";
import { masterRequest } from "./master-data-client.ts";
import { Failure } from "./fx/fx-parts.tsx";
import { FxWorkspace } from "./fx/fx-workspace.tsx";

/** The company list (shared cache key with the other pages that pick a company). */
function useCompanies() {
  const pages = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) => {
      const cursor = pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : "";
      return masterRequest(`/api/v1/companies?limit=100${cursor}`, companiesPageSchema, { signal });
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  return { pages, rows: pages.data?.pages.flatMap((page) => page.items) ?? [] };
}

/** FX-03: the currency register and versioned rates of one company (fx design §11.2). */
export function FxRates({ preferences }: { preferences: Preferences }) {
  const t = fxText(preferences.language);
  const [params, setParams] = useSearchParams();
  const { pages, rows } = useCompanies();
  const company = rows.find(
    (row) => row.code === (params.get("company") ?? firstCompany(rows)?.code),
  );
  // A company switch clears type, currency and day; the workspace restarts with its defaults.
  const switchTo = (code: string) => setParams({ company: code });
  return (
    <section className="page">
      <PageHeader
        title={t("fx.title")}
        context={
          <CompanySwitcher
            id="fx-company"
            label={t("master.company")}
            language={preferences.language}
            companies={rows}
            value={company?.code ?? ""}
            onChange={switchTo}
          />
        }
      />
      <TeachingTip teaching={preferences.teaching} title={t("fx.teachingTitle")}>
        {t("fx.teaching.rates")}
      </TeachingTip>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && <Failure t={t} onRetry={() => void pages.refetch()} />}
      {company && <FxWorkspace key={company.code} company={company} t={t} />}
    </section>
  );
}
