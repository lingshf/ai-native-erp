import type { ReactNode } from "react";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { InvoiceDetailKey, InvoiceDetailT } from "./invoice-detail-text.ts";

type HistoryProps = {
  value: TradeInvoiceDetailDto;
  money: (minor: number) => string;
  t: InvoiceDetailT;
};

const day = (iso: string) => iso.slice(0, 10);

/** The settlements that touched this invoice's open item, oldest first. */
export function InvoiceDetailSettlements({ value, money, t }: HistoryProps) {
  const { itemId } = value.openItem;
  const settlements = value.settlements
    .flatMap((settlement) => {
      const allocation = settlement.allocations.find((item) => item.itemId === itemId);
      return allocation ? [{ settlement, allocation }] : [];
    })
    .sort((a, b) => a.settlement.postedAt.localeCompare(b.settlement.postedAt));
  return (
    <HistorySection
      label="tinv.detail.settlements"
      empty="tinv.detail.noSettlements"
      className="tinv-detail-settlements"
      headers={[
        "tinv.detail.date",
        "tinv.detail.sourceRef",
        "tinv.gross",
        "tinv.detail.cash",
        "tinv.detail.discount",
      ]}
      t={t}
    >
      {settlements.map(({ settlement, allocation }) => (
        <tr key={settlement.paymentId}>
          <td>{day(settlement.postedAt)}</td>
          <td>{settlement.sourceRef}</td>
          <td>{money(allocation.gross)}</td>
          <td>{money(allocation.cash)}</td>
          <td>{money(allocation.discount)}</td>
        </tr>
      ))}
    </HistorySection>
  );
}

/** The adjustment actions on this invoice, oldest first. */
export function InvoiceDetailActions({ value, money, t }: HistoryProps) {
  const actions = [...value.actions].sort((a, b) =>
    a.receipt.postedAt.localeCompare(b.receipt.postedAt),
  );
  return (
    <HistorySection
      label="tinv.detail.actions"
      empty="tinv.detail.noActions"
      className="tinv-detail-actions"
      headers={["tinv.detail.date", "tadj.kind", "tinv.detail.amount", "tinv.detail.sourceRef"]}
      t={t}
    >
      {actions.map(({ receipt }) => (
        <tr key={receipt.actionId}>
          <td>{day(receipt.postedAt)}</td>
          <td>{t(`tadj.${receipt.kind}`)}</td>
          <td>{money(receipt.gross)}</td>
          <td>{receipt.sourceRef}</td>
        </tr>
      ))}
    </HistorySection>
  );
}

/** A titled history table; with no rows it shows the `empty` text instead of the table. */
function HistorySection({
  label,
  empty,
  className,
  headers,
  t,
  children,
}: {
  label: InvoiceDetailKey;
  empty: InvoiceDetailKey;
  className: string;
  headers: InvoiceDetailKey[];
  t: InvoiceDetailT;
  children: ReactNode[];
}) {
  return (
    <section aria-label={t(label)}>
      <h4>{t(label)}</h4>
      {children.length === 0 ? (
        <p className="empty-state">{t(empty)}</p>
      ) : (
        <div className="grid-wrap">
          <table className={`grid ${className}`} aria-label={t(label)}>
            <thead>
              <tr>
                {headers.map((key) => (
                  <th key={key} scope="col">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
