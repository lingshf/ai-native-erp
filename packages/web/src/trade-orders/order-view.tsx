import { useId } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { isForeign, useCurrencyReads, type CompanyMoney } from "../trade-money.ts";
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
  useCurrencyReads(company, [order.currency]);
  const amount = (value: number) => money(value, order.currency);
  const invoiceLink = `/trade-invoices?${new URLSearchParams({ company: company.code, fromOrder: order.orderId })}`;
  return (
    <div className="tord-order">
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
        // Invoicing a foreign order takes the order currency into the invoice entry (FX-08b).
        known={isForeign(company, order) ? null : known}
        fullyInvoiced={fullyInvoiced}
        invoiceLink={invoiceLink}
        reasonId={reasonId}
        t={t}
      />
    </div>
  );
}
