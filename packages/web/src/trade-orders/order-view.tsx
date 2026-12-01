import { useId } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { foreignHint, isForeign, type CompanyMoney } from "../trade-money.ts";
import { MessageBar } from "../ui/components/index.tsx";
import { useOrderInvoicing } from "./use-order-invoicing.ts";
import { OrderFacts, OrderKpis } from "./order-view-facts.tsx";
import { OrderLinesTable } from "./order-view-lines.tsx";
import { OrderInvoiceActions, OrderInvoicingFailure } from "./order-view-actions.tsx";
import type { T, Order } from "./order-model.ts";
export function OrderView({
  order,
  company,
  language,
  money,
  t,
}: {
  order: Order;
  company: CompanyDto;
  language: Preferences["language"];
  money: CompanyMoney;
  t: T;
}) {
  const reasonId = useId();
  const { invoicing, known, fullyInvoiced, ...quantities } = useOrderInvoicing(order, company);
  // FX-05: a foreign order opens read-only without amounts and cannot be invoiced in the browser yet.
  const amount = (value: number) => money(value, order.currency);
  const hint = foreignHint(company, language, [order]);
  const invoiceLink = `/trade-invoices?${new URLSearchParams({ company: company.code, fromOrder: order.orderId })}`;
  return (
    <div className="tord-order">
      {hint && (
        <MessageBar tone="info" role="status">
          {hint}
        </MessageBar>
      )}
      <OrderKpis order={order} money={amount} t={t} />
      <OrderFacts order={order} language={language} t={t} />
      <OrderLinesTable
        order={order}
        quantities={quantities}
        language={language}
        money={amount}
        t={t}
      />
      {invoicing.isFetching && <p role="status">{t("tord.invoicingLoading")}</p>}
      {invoicing.isError && !invoicing.isFetching && (
        <OrderInvoicingFailure language={language} t={t} onRetry={() => void invoicing.refetch()} />
      )}
      <OrderInvoiceActions
        known={isForeign(company, order) ? null : known}
        fullyInvoiced={fullyInvoiced}
        invoiceLink={invoiceLink}
        reasonId={reasonId}
        t={t}
      />
    </div>
  );
}
