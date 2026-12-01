import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import { label, type Preferences } from "./ui/index.ts";
import { quoteLabel } from "./ui/trade-quote-labels.ts";
import { masterRequest } from "./master-data-client.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { idleGuard } from "./trade-orders/order-model.ts";
import { useOrderLeaveGuard } from "./trade-orders/use-order-leave-guard.ts";
import type { QT } from "./trade-quotes/quote-model.ts";
import { QuoteWorkspace } from "./trade-quotes/quote-workspace.tsx";
import "./pages/trade-orders.css";
import "./pages/trade-quotes.css";

function useCompanies() {
  const companies = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  return { companies, rows: companies.data?.pages.flatMap((page) => page.items) ?? [] };
}

/** QUO-01: the address names the company and the open quote (`?company=&quote=`). */
export function TradeQuotes({ preferences }: { preferences: Preferences }) {
  const language = preferences.language;
  const t: QT = (key, params) => quoteLabel(language, key, params);
  const [params, setParams] = useSearchParams();
  const [guard, setGuard] = useState(idleGuard);
  useOrderLeaveGuard(guard, t("tord.leaveConfirm"));
  const { companies, rows } = useCompanies();
  const company = rows.find((row) => row.code === (params.get("company") ?? rows[0]?.code));
  const link = ({ company, quote }: { company: string; quote: string | null }) =>
    setParams(quote ? { company, quote } : { company }, { replace: true });
  const switchTo = (code: string) => {
    if (!guard.unsaved || window.confirm(t("tord.leaveConfirm")))
      link({ company: code, quote: null });
  };
  return (
    <section className="page trade-orders trade-quotes">
      <PageHeader
        title={t("tquo.title")}
        description={t("tquo.description")}
        context={
          <div className="field">
            <label htmlFor="tquo-company">{label(language, "master.company")}</label>
            <select
              id="tquo-company"
              value={company?.code ?? ""}
              disabled={guard.busy}
              onChange={(event) => switchTo(event.target.value)}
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
      <TeachingTip teaching={preferences.teaching} title={t("tquo.teachingTitle")}>
        {t("tquo.teaching")}
      </TeachingTip>
      {companies.isPending && <p role="status">{label(language, "master.loading")}</p>}
      {companies.isError && (
        <MessageBar tone="danger" role="alert">
          <p>{label(language, "master.error")}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void companies.refetch()}
          >
            {label(language, "master.retry")}
          </button>
        </MessageBar>
      )}
      {params.get("company") !== null && companies.isSuccess && !company && (
        <MessageBar tone="danger" role="alert">
          <p>
            {t("tord.deepLink.company")} · {params.get("company")}
          </p>
        </MessageBar>
      )}
      {company && (
        <QuoteWorkspace
          key={company.code}
          company={company}
          language={language}
          t={t}
          openQuote={params.get("quote")}
          onOpen={(quote) => link({ company: company.code, quote })}
          onGuard={setGuard}
        />
      )}
    </section>
  );
}
