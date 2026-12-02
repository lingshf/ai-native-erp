import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import { label, type Preferences } from "./ui/index.ts";
import { masterRequest } from "./master-data-client.ts";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { CompanyEvents } from "./business-events/company-events.tsx";
import { PageControls } from "./business-events/list.tsx";
import type { T } from "./business-events/types.ts";
import { CompanySwitcher, firstCompany } from "./companies/company-switcher.tsx";
export { BusinessError } from "./business-events/business-error.tsx";
export function BusinessEvents({ preferences }: { preferences: Preferences }) {
  const t: T = (key) => label(preferences.language, key),
    [params, setParams] = useSearchParams();
  // FAMA-02c (D842): the company lives in the address, so the app bar and links follow it.
  const selected = params.get("company") ?? undefined,
    setSelected = (code: string) => setParams({ company: code }),
    [locked, setLocked] = useState(false);
  const companies = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const items = companies.data?.pages.flatMap((p) => p.items) ?? [],
    company = items.find((item) => item.code === (selected ?? firstCompany(items)?.code));
  return (
    <section className="page business-events">
      <PageHeader
        title={t("business.title")}
        description={t("business.description")}
        context={
          <CompanySwitcher
            id="business-company"
            label={t("master.company")}
            language={preferences.language}
            companies={items}
            value={company?.code ?? ""}
            disabled={locked}
            onChange={(code) => setSelected(code)}
          />
        }
      />
      <TeachingTip teaching={preferences.teaching} title={t("business.teachingTitle")}>
        {t("business.teaching")}
      </TeachingTip>
      <PageControls page={companies} t={t} />
      {company && (
        <CompanyEvents
          key={company.code}
          company={company}
          language={preferences.language}
          lock={setLocked}
          initialId={params.get("company") === company.code ? params.get("id") : null}
          initialQueue={params.get("view") === "queue"}
        />
      )}
    </section>
  );
}
