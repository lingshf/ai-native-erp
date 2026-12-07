import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { Badge, PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { type CompanyText, companyText } from "../ui/company-labels.ts";
import type { Preferences } from "../ui/index.ts";
import { CompanyForm } from "./company-form.tsx";
import { TextbookSamples } from "./textbook-samples.tsx";
import { useCompanyPages } from "./sandbox-banner.tsx";
import { failureText, isTextbookCompany } from "./use-companies.ts";
import "./companies.css";

/** FAMA-02b (D842): the companies page. The open company is the `company` query parameter. */
export function Companies({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = companyText(language);
  const [params, setParams] = useSearchParams();
  const companies = useCompanyPages();
  const open = (company: CompanyDto) => setParams({ company: company.code });
  if (companies.isPending) return <p role="status">{t("master.loading")}</p>;
  if (companies.isError)
    return (
      <section role="alert" className="message-bar danger">
        <p className="text">{failureText(companies.error, t)}</p>
        <button
          type="button"
          className="btn btn-secondary"
          // A failed later page is read again from its cursor; refetch() would reread only page one.
          onClick={() =>
            void (companies.isFetchNextPageError ? companies.fetchNextPage() : companies.refetch())
          }
        >
          {t("master.retry")}
        </button>
      </section>
    );
  const items = companies.data.pages.flatMap((page) => page.items);
  return (
    <section className="page companies">
      <PageHeader title={t("co.title")} description={t("co.description")} />
      <TeachingTip teaching={teaching} title={t("co.teachingTitle")}>
        {t("co.teaching")}
      </TeachingTip>
      <CompanyTable items={items} selected={params.get("company")} open={open} t={t} />
      {companies.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={companies.isFetchingNextPage}
          onClick={() => void companies.fetchNextPage()}
        >
          {t("master.loadMore")}
        </button>
      )}
      <CompanyForm t={t} created={open} />
      <TextbookSamples
        companies={items.filter(isTextbookCompany)}
        generated={open}
        t={t}
        teaching={teaching}
        language={language}
      />
    </section>
  );
}

function CompanyTable({
  items,
  selected,
  open,
  t,
}: {
  items: readonly CompanyDto[];
  selected: string | null;
  open: (company: CompanyDto) => void;
  t: CompanyText;
}) {
  return (
    <div className="card grid-wrap">
      <table className="grid" aria-label={t("co.list")}>
        <thead>
          <tr>
            <th scope="col">{t("co.code")}</th>
            <th scope="col">{t("co.name")}</th>
            <th scope="col">{t("co.currency")}</th>
            <th scope="col">{t("co.year")}</th>
            <th scope="col">{t("co.closeMode")}</th>
            <th scope="col">{t("co.kind")}</th>
            <th scope="col">
              <span className="visually-hidden">{t("co.open")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((company) => (
            <tr key={company.code} aria-current={company.code === selected ? "true" : undefined}>
              <td>{company.code}</td>
              <td>{company.name}</td>
              <td>
                {company.currency} · {company.scale}
              </td>
              <td>{company.year}</td>
              <td>{t(`co.closeMode.${company.closeMode}`)}</td>
              <td>
                {company.sandbox ? (
                  <Badge tone="warning">{t("co.sandbox")}</Badge>
                ) : (
                  <Badge tone="info">{t("co.real")}</Badge>
                )}
              </td>
              <td>
                {company.code === selected ? (
                  <span className="ui-hint">{t("co.selected")}</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-subtle btn-sm"
                    onClick={() => open(company)}
                  >
                    {t("co.open")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
