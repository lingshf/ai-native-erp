import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { type CompanyDto, companiesPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "./master-data-client.ts";
import { CurrencyScaleFailure } from "./fx/currency-scale-failure.tsx";
import { useTradeMoney } from "./trade-money.ts";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Preferences } from "./ui/index.ts";
import { type FxRevaluationText, fxRevaluationText } from "./ui/fx-revaluation-labels.ts";
import { CashSection } from "./fx-revaluation/cash-section.tsx";
import { HistorySection } from "./fx-revaluation/history-section.tsx";
import type { Scope } from "./fx-revaluation/revaluation-api.ts";
import { Problem } from "./fx-revaluation/revaluation-problem.tsx";
import { RunSection, scopes } from "./fx-revaluation/run-section.tsx";
import { SettingsSection } from "./fx-revaluation/settings-section.tsx";

/** The local calendar day: "today" for the settings in effect and the default revaluation date. */
function localToday() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
const isScope = (value: string | null): value is Scope => scopes.some((scope) => scope === value);

/** One company's settings, cash accounts, run and history; remounted per company (D821 16). */
function Workspace({
  t,
  company,
  language,
}: {
  t: FxRevaluationText;
  company: CompanyDto;
  language: Preferences["language"];
}) {
  const [params, setParams] = useSearchParams();
  const today = localToday();
  const scope = params.get("scope");
  const trade = useTradeMoney(company, language);
  const money = { amount: trade.money, accountingCurrency: company.currency };
  return (
    <>
      <CurrencyScaleFailure money={trade} language={language} />
      <SettingsSection t={t} company={company.code} today={today} />
      <CashSection t={t} company={company.code} />
      <RunSection
        t={t}
        company={company.code}
        money={money}
        scope={isScope(scope) ? scope : "items"}
        date={params.get("date") ?? today}
        // The address keeps scope and day (push, so Back returns); never the preview.
        onChange={(next) => setParams({ company: company.code, ...next })}
      />
      <HistorySection t={t} company={company.code} money={money} />
    </>
  );
}

/** FX-08c: FX revaluation of one company (fx design §7, §11.2; D821 11–16). */
export function FxRevaluations({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fxRevaluationText(language);
  const [params, setParams] = useSearchParams();
  // Under the shared "companies" key, as the tax settlement page reads it.
  const companies = useQuery({
    queryKey: ["companies", "first"],
    queryFn: ({ signal }) =>
      masterRequest("/api/v1/companies?limit=100", companiesPageSchema, { signal }),
  });
  const rows = companies.data?.items ?? [];
  const company = rows.find((row) => row.code === (params.get("company") ?? rows[0]?.code));
  return (
    <section className="page">
      <PageHeader
        title={t("fx.revaluation.title")}
        context={
          <div className="field">
            <label htmlFor="fxr-company">{t("master.company")}</label>
            <select
              id="fxr-company"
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
      <TeachingTip teaching={teaching} title={t("fx.teachingTitle")}>
        {t("fx.teaching.revaluation")}
      </TeachingTip>
      {companies.isPending && <p role="status">{t("master.loading")}</p>}
      {companies.isError && (
        <Problem t={t} error={companies.error} company="" onRetry={companies.refetch} />
      )}
      {company && <Workspace key={company.code} t={t} company={company} language={language} />}
    </section>
  );
}
