import { lazy, Suspense, useId } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { useCurrencyReads, type CompanyMoney } from "../trade-money.ts";
import { useOrderInvoicing } from "./use-order-invoicing.ts";
import { OrderFacts, OrderKpis } from "./order-view-facts.tsx";
import { OrderLinesTable } from "./order-view-lines.tsx";
import { OrderInvoiceActions, OrderInvoicingFailure } from "./order-view-actions.tsx";
import type { T, Order } from "./order-model.ts";

const OrderInterpretButton = lazy(() => import("./order-interpret-button.tsx"));

export function OrderView({
  order,
  company,
  language,
  teaching,
  money,
  t,
}: {
  order: Order;
  company: CompanyDto;
  language: Preferences["language"];
  teaching: boolean;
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
      <div className="tord-interpret">
        <Suspense fallback={null}>
          <OrderInterpretButton
            key={`${company.code}/${order.orderId}`}
            company={company.code}
            orderId={order.orderId}
            orderDate={order.orderDate}
            teaching={teaching}
            language={language}
          />
        </Suspense>
      </div>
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
        known={known}
        fullyInvoiced={fullyInvoiced}
        invoiceLink={invoiceLink}
        reasonId={reasonId}
        t={t}
      />
    </div>
  );
}
