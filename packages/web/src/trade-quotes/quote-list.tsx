import { lazy, Suspense } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradeQuotePageSchema } from "@erp/core/contracts/trade-quotes";
import { label, type Preferences } from "../ui/index.ts";
import { Badge, FastTab } from "../ui/components/index.tsx";
import { masterRequest } from "../master-data-client.ts";
import { OrderListFailure, OrderListMore } from "../trade-orders/order-list-bars.tsx";
import { useCurrencyReads } from "../trade-money.ts";
import {
  type Money,
  type QT,
  type QuoteRow,
  quoteListKey,
  quoteStatusTone,
} from "./quote-model.ts";

const AiDrafted = lazy(() => import("../ai-drafted.tsx"));
const QuoteListInterpretButton = lazy(() => import("./quote-list-interpret-button.tsx"));

/** The company's quote pages (100 rows each, by quote number) and their rows in load order. */
function useQuoteRows(company: string) {
  const page = useInfiniteQuery({
    queryKey: quoteListKey(company),
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ company, limit: "100" });
      if (pageParam) params.set("cursor", pageParam);
      return masterRequest(`/api/v1/trade/quotes?${params}`, tradeQuotePageSchema, { signal });
    },
    getNextPageParam: (value) => value.nextCursor ?? undefined,
  });
  return { page, rows: page.data?.pages.flatMap((value) => value.items) ?? [] };
}

/** The status is the server's, derived from its business day, so page and API agree. */
export function QuoteStatusBadge({ t, quote }: { t: QT; quote: Pick<QuoteRow, "status"> }) {
  return <Badge tone={quoteStatusTone[quote.status]}>{t(`tquo.status.${quote.status}`)}</Badge>;
}

type QuoteTableProps = {
  language: Preferences["language"];
  t: QT;
  money: Money;
  rows: QuoteRow[];
  onOpen: (quoteId: string) => void;
};

function QuoteTable({ language, t, money, rows, onOpen }: QuoteTableProps) {
  const columns = ["tquo.quoteId", "tquo.customer", "tquo.quoteDate", "tquo.validUntil"] as const;
  return (
    <div className="grid-wrap">
      <table className="grid tord-list" aria-label={t("tquo.list")}>
        <thead>
          <tr>
            {columns.map((key) => (
              <th key={key} scope="col">
                {t(key)}
              </th>
            ))}
            <th scope="col" className="num">
              {t("tord.lineCountColumn")}
            </th>
            <th scope="col" className="num">
              {t("tord.gross")}
            </th>
            <th scope="col">{t("tquo.status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.quoteId}>
              <td>
                {row.aiFilled && (
                  <Suspense fallback={null}>
                    <AiDrafted language={language} mark />
                  </Suspense>
                )}
                <button type="button" className="cell-link" onClick={() => onOpen(row.quoteId)}>
                  {row.quoteId}
                </button>
              </td>
              <td>{row.party}</td>
              <td>{row.quoteDate}</td>
              <td>{row.validUntil}</td>
              <td className="num">{row.lineCount}</td>
              <td className="num">{money(row.gross, row.currency)}</td>
              <td>
                <QuoteStatusBadge t={t} quote={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type QuoteListProps = {
  company: CompanyDto;
  language: Preferences["language"];
  teaching: boolean;
  money: Money;
  t: QT;
  onOpen: (quoteId: string) => void;
};

export function QuoteList({ company, language, teaching, money, t, onOpen }: QuoteListProps) {
  const { page, rows } = useQuoteRows(company.code);
  useCurrencyReads(
    company,
    rows.map((row) => row.currency),
  );
  return (
    <FastTab id="tquo-list" title={t("tquo.list")}>
      <div className="toolbar-row" style={{ justifyContent: "flex-end" }}>
        <Suspense fallback={null}>
          <QuoteListInterpretButton
            company={company.code}
            teaching={teaching}
            language={language}
          />
        </Suspense>
      </div>
      {page.isPending && <p role="status">{label(language, "master.loading")}</p>}
      {page.isError && <OrderListFailure language={language} onRetry={() => void page.refetch()} />}
      {page.isSuccess && rows.length === 0 && <p className="empty-state">{t("tquo.listEmpty")}</p>}
      {rows.length > 0 && (
        <QuoteTable language={language} t={t} money={money} rows={rows} onOpen={onOpen} />
      )}
      {page.hasNextPage && (
        <OrderListMore
          language={language}
          loading={page.isFetchingNextPage}
          onMore={() => void page.fetchNextPage()}
        />
      )}
    </FastTab>
  );
}
