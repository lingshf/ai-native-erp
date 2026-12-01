import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradeOrderSchema } from "@erp/core/contracts/trade-documents";
import { MessageBar } from "../ui/components/index.tsx";
import type { Preferences } from "../ui/index.ts";
import { masterRequest } from "../master-data-client.ts";
import { isForeign } from "../trade-money.ts";
import type { Failure } from "../trade-orders/order-draft.ts";
import { fieldErrors, ORDER_TEXT_MAX_LENGTH } from "../trade-orders/order-entry-fields.tsx";
import { OrderErrorBar } from "../trade-orders/order-messages.tsx";
import { requestFailure } from "../trade-orders/order-failure.ts";
import { type QT, type Quote, orderLink, quoteListKey } from "./quote-model.ts";
import { WithBusinessDay } from "./business-day.tsx";

type Language = Preferences["language"];

const convertFieldKeys = { orderId: "tquo.orderId", orderDate: "tquo.orderDate" } as const;
const convertFieldName = (t: QT) => (path: string) =>
  path in convertFieldKeys ? t(convertFieldKeys[path as keyof typeof convertFieldKeys]) : "";

function ConvertedNotice({ t, company, orderId }: { t: QT; company: string; orderId: string }) {
  return (
    <MessageBar tone="success" role="status">
      <p>
        {t("tquo.convertedTo", { orderId })}{" "}
        <a href={orderLink(company, orderId)}>{t("tquo.toOrder")}</a>
      </p>
    </MessageBar>
  );
}

/** Posts the conversion; on success the quote (and list) are read again and show the order. */
function useConvert(company: CompanyDto, quote: Quote, t: QT) {
  const client = useQueryClient();
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const submit = async (body: { orderId: string; orderDate: string }) => {
    setWorking(true);
    setFailure(null);
    try {
      const url = `/api/v1/trade/quotes/${encodeURIComponent(quote.quoteId)}/convert`;
      const command = { company: company.code, ...body };
      await masterRequest(url, tradeOrderSchema, { method: "POST", body: command });
      await client.invalidateQueries({ queryKey: quoteListKey(company.code) });
      void client.invalidateQueries({ queryKey: ["trade-orders", company.code] });
    } catch (error) {
      const messages = { invalid: t("tord.invalid"), other: t("tquo.convertUncertain") };
      setFailure(requestFailure(t, error, [], messages));
      // The server may have found the quote expired or converted meanwhile; show its current status.
      void client.invalidateQueries({ queryKey: quoteListKey(company.code) });
    } finally {
      setWorking(false);
    }
  };
  return { working, failure, submit };
}

type QuoteConvertProps = { company: CompanyDto; quote: Quote; language: Language; t: QT };

export function QuoteConvert({ company, quote, language, t }: QuoteConvertProps) {
  if (quote.orderId)
    return <ConvertedNotice t={t} company={company.code} orderId={quote.orderId} />;
  if (quote.status === "expired")
    return <p className="ui-hint">{t("tquo.expiredReason", { validUntil: quote.validUntil })}</p>;
  return (
    <WithBusinessDay language={language}>
      {(businessDay) => (
        <ConvertForm company={company} quote={quote} t={t} businessDay={businessDay} />
      )}
    </WithBusinessDay>
  );
}

/** An open quote's conversion, dated by default on the server's business day (D659). */
function ConvertForm({
  company,
  quote,
  t,
  businessDay,
}: Omit<QuoteConvertProps, "language"> & { businessDay: string }) {
  const [orderId, setOrderId] = useState(quote.quoteId);
  const [orderDate, setOrderDate] = useState(businessDay);
  const { working, failure, submit } = useConvert(company, quote, t);
  const locked = working || isForeign(company, quote);
  const errors = fieldErrors(failure, t);
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!locked) void submit({ orderId: orderId.trim(), orderDate });
  };
  return (
    <form className="tquo-convert" aria-label={t("tquo.convertTitle")} onSubmit={onSubmit}>
      <h4>{t("tquo.convertTitle")}</h4>
      <p className="ui-hint">{t("tquo.convertNote")}</p>
      {failure && <OrderErrorBar t={t} failure={failure} fieldName={convertFieldName(t)} />}
      <fieldset disabled={locked} className="ui-form-grid">
        <div className="ui-field">
          <label htmlFor="tquo-convert-orderId">{t("tquo.orderId")}</label>
          <input
            id="tquo-convert-orderId"
            autoComplete="off"
            maxLength={ORDER_TEXT_MAX_LENGTH}
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            {...errors.props("orderId")}
          />
          {errors.text("orderId")}
        </div>
        <div className="ui-field">
          <label htmlFor="tquo-convert-orderDate">{t("tquo.orderDate")}</label>
          <input
            id="tquo-convert-orderDate"
            type="date"
            min={quote.quoteDate}
            max={quote.validUntil}
            value={orderDate}
            onChange={(event) => setOrderDate(event.target.value)}
            {...errors.props("orderDate")}
          />
          {errors.text("orderDate")}
        </div>
      </fieldset>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={locked}>
          {working ? t("tquo.converting") : t("tquo.convert")}
        </button>
      </div>
    </form>
  );
}
