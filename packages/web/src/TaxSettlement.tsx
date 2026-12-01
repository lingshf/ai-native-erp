import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "./master-data-client.ts";
import { formatMinor } from "./reports-data.ts";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Preferences } from "./ui/index.ts";
import { taxText } from "./ui/tax-labels.ts";
import { TaxWorkspace } from "./tax/tax-workspace.tsx";

/** TAX-04: the monthly tax settlement of one company (tax design §7). */
export function TaxSettlement({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = taxText(language);
  const [params, setParams] = useSearchParams();
  // Under the shared "companies" key, so a company change elsewhere refreshes it too.
  const companies = useQuery({
    queryKey: ["companies", "first"],
    queryFn: ({ signal }) =>
      masterRequest("/api/v1/companies?limit=100", companiesPageSchema, { signal }),
  });
  const rows = companies.data?.items ?? [];
  const company = rows.find((row) => row.code === (params.get("company") ?? rows[0]?.code));
  const page = company && {
    company,
    t,
    money: (minor: number) => formatMinor(minor, language, company.scale),
  };
  return (
    <section className="page">
      <PageHeader
        title={t("tax.title")}
        context={
          <div className="field">
            <label htmlFor="tax-company">{t("master.company")}</label>
            <select
              id="tax-company"
              value={company?.code ?? ""}
              onChange={(event) => setParams({ company: event.target.value })}
            >
              {rows.map((row) => (
                <option key={row.code} value={row.code}>
                  {row.code} · {row.name}
                </option>
              ))}
            </select>
          </div>
        }
      />
      <TeachingTip teaching={teaching} title={t("tax.teachingTitle")}>
        {t("tax.teaching")}
      </TeachingTip>
      {companies.isPending && <p role="status">{t("master.loading")}</p>}
      {companies.isError && (
        <p role="alert">
          {t("master.error")}{" "}
          <button type="button" className="btn btn-secondary" onClick={() => companies.refetch()}>
            {t("master.retry")}
          </button>
        </p>
      )}
      {page && <TaxWorkspace key={company.code} page={page} />}
    </section>
  );
}
