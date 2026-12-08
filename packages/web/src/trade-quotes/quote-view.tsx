import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradeQuoteSchema } from "@erp/core/contracts/trade-quotes";
import { label, type Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import { masterRequest, MasterDataFailure } from "../master-data-client.ts";
import { formatDecimal } from "../decimal-format.ts";
import { OrderKpis } from "../trade-orders/order-view-facts.tsx";
import { amountKeys } from "../trade-orders/order-view-amounts.ts";
import { useCurrencyReads } from "../trade-money.ts";
import { QuoteConvert } from "./quote-convert.tsx";
import { QuoteStatusBadge } from "./quote-list.tsx";
import { type Money, type QT, type Quote, quoteListKey } from "./quote-model.ts";

const AiDrafted = lazy(() => import("../ai-drafted.tsx"));
const QuoteInterpretButton = lazy(() => import("./quote-interpret-button.tsx"));

type Language = Preferences["language"];

function useQuote(company: string, quoteId: string) {
  return useQuery({
    queryKey: [...quoteListKey(company), "quote", quoteId],
    retry: false,
    queryFn: ({ signal }) =>
      masterRequest(
        `/api/v1/trade/quotes/${encodeURIComponent(quoteId)}?company=${encodeURIComponent(company)}`,
        tradeQuoteSchema,
        { signal },
      ),
  });
}

function QuoteFacts({ quote, t }: { quote: Quote; t: QT }) {
  const facts: [string, ReactNode][] = [
    [t("tquo.customer"), quote.party],
    [t("tord.currency"), quote.currency],
    [t("tquo.quoteDate"), quote.quoteDate],
    [t("tquo.validUntil"), quote.validUntil],
    [t("tord.priceIncludesTax"), t(quote.priceIncludesTax ? "tord.yes" : "tord.no")],
    [
      t("tord.rounding"),
      t(quote.rounding === "document" ? "tord.roundingDocument" : "tord.roundingLine"),
    ],
    [t("tord.recordedAt"), quote.recordedAt],
  ];
  return (
    <dl className="tord-facts">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const lineColumns = [
  "tord.lineNo",
  "tord.product",
  "tord.taxCode",
  "tord.quantity",
  "tord.unitPrice",
  "tord.discountPercent",
] as const;

function QuoteLines({
  quote,
  language,
  money,
  t,
}: {
  quote: Quote;
  language: Language;
  money: Money;
  t: QT;
}) {
  return (
    <div className="grid-wrap">
      <table className="grid" aria-label={t("tord.lines")}>
        <thead>
          <tr>
            {lineColumns.map((key) => (
              <th key={key} scope="col">
                {t(key)}
              </th>
            ))}
            {amountKeys.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`tord.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {quote.lines.map((line) => (
            <tr key={line.lineId}>
              <td>{line.lineNo}</td>
              <td>{line.product}</td>
              <td>{line.taxCode}</td>
              <td className="num">{formatDecimal(line.quantity, language)}</td>
              <td className="num">{formatDecimal(line.unitPrice, language)}</td>
              <td className="num">{formatDecimal(line.discountPercent, language)}</td>
              {amountKeys.map((key) => (
                <td key={key} className="num">
                  {money(line[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type QuoteViewProps = {
  company: CompanyDto;
  quoteId: string;
  language: Language;
  teaching: boolean;
  money: Money;
  t: QT;
  onClose: () => void;
};

export function QuoteView(props: QuoteViewProps) {
  const { company, quoteId, language, teaching, money, t, onClose } = props;
  const quote = useQuote(company.code, quoteId);
  const missing = quote.error instanceof MasterDataFailure && quote.error.status === 404;
  useCurrencyReads(company, [quote.data?.currency]);
  const amount = (value: number) => money(value, quote.data?.currency);
  return (
    <section className="tquo-view" aria-label={t("tquo.detail", { quoteId })}>
      <div className="tquo-view-head">
        {quote.data && <QuoteStatusBadge t={t} quote={quote.data} />}
        {quote.data?.aiFilled && (
          <Suspense fallback={null}>
            <AiDrafted language={language} />
          </Suspense>
        )}
        {quote.data && (
          <Suspense fallback={null}>
            <QuoteInterpretButton
              company={company.code}
              quoteId={quote.data.quoteId}
              quoteDate={quote.data.quoteDate}
              teaching={teaching}
              language={language}
            />
          </Suspense>
        )}
        <button type="button" className="btn btn-subtle btn-sm" onClick={onClose}>
          {t("tquo.close")}
        </button>
      </div>
      {quote.isPending && <p role="status">{label(language, "master.loading")}</p>}
      {quote.isError && (
        <MessageBar tone="danger" role="alert">
          <p>{missing ? t("tquo.notFound") : label(language, "master.error")}</p>
        </MessageBar>
      )}
      {quote.data && (
        <>
          <OrderKpis order={quote.data} money={amount} t={t} />
          <QuoteFacts quote={quote.data} t={t} />
          <QuoteLines quote={quote.data} language={language} money={amount} t={t} />
          <QuoteConvert
            key={quote.data.quoteId}
            company={company}
            quote={quote.data}
            language={language}
            t={t}
          />
        </>
      )}
    </section>
  );
}
