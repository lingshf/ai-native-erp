import { useInfiniteQuery } from "@tanstack/react-query";
import type { AccrualSummary } from "@erp/core/contracts/accrual";
import { Link } from "react-router-dom";
import { MessageBar } from "../../ui/components/message-bar.tsx";
import type { Language } from "../../ui/labels.ts";
import { minorText } from "../deferral-api.ts";
import { accrualKeys, accrualLink, fetchAccruals, newAccrualLink } from "./accrual-api.ts";
import type { AccrualText } from "./accrual-labels.ts";
import { AccrualError, AccrualState, LoadMore } from "./accrual-shared.tsx";

type Props = { company: string; t: AccrualText; language: Language };
const columns = ["name", "kind", "period", "amount", "reversalDate", "status"] as const;

function AccrualRow({ company, accrual, t, language }: Props & { accrual: AccrualSummary }) {
  return (
    <tr>
      <td>
        <Link to={accrualLink(company, accrual.id)}>{accrual.name}</Link>
      </td>
      <td>{t(`accrual.kind.${accrual.kind}`)}</td>
      <td>{accrual.period}</td>
      <td className="num">{minorText(accrual.amountMinor, language)}</td>
      <td>{accrual.reversalDate}</td>
      <td>
        <AccrualState status={accrual.status} t={t} />
      </td>
    </tr>
  );
}

/** §9: the company's accruals, 50 a page, how many await R, and [New accrual]. */
export function AccrualList({ company, t, language }: Props) {
  const pages = useInfiniteQuery({
    queryKey: accrualKeys.accruals(company),
    meta: { company },
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => fetchAccruals(company, pageParam, signal),
    getNextPageParam: (page) => page.next ?? undefined,
    // Creating and settling invalidate the list while it is unmounted.
    refetchOnMount: true,
  });
  const accruals = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const pendingCount = pages.data?.pages[0]?.pendingCount ?? 0;
  return (
    <section aria-labelledby="accrual-list">
      <h2 id="accrual-list">{t("accrual.list")}</h2>
      {pendingCount > 0 && (
        <MessageBar tone="warning" role="status">
          <p>{t("accrual.pendingCount", { count: pendingCount })}</p>
        </MessageBar>
      )}
      <Link className="btn btn-primary" to={newAccrualLink(company)}>
        {t("accrual.new")}
      </Link>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      <AccrualError error={pages.error} retry={() => void pages.refetch()} t={t} />
      {pages.isSuccess && !accruals.length && <p>{t("accrual.none")}</p>}
      {accruals.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="accrual-list">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {t(`accrual.column.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accruals.map((accrual) => (
                <AccrualRow
                  key={accrual.id}
                  company={company}
                  accrual={accrual}
                  t={t}
                  language={language}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <LoadMore pages={pages} t={t} />
    </section>
  );
}
