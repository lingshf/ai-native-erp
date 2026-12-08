import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { InvoiceDetailT } from "./invoice-detail-text.ts";

type Money = (minor: number) => string;

const day = (iso: string) => iso.slice(0, 10);

/** The settlements that touched this invoice's open item, then its adjustment actions, oldest first. */
export function InvoiceDetailHistory({
  value,
  money,
  t,
}: {
  value: TradeInvoiceDetailDto;
  money: Money;
  t: InvoiceDetailT;
}) {
  return (
    <>
      <SettlementsSection value={value} money={money} t={t} />
      <ActionsSection value={value} money={money} t={t} />
    </>
  );
}

function SettlementsSection({
  value,
  money,
  t,
}: {
  value: TradeInvoiceDetailDto;
  money: Money;
  t: InvoiceDetailT;
}) {
  const { itemId } = value.openItem;
  const settlements = value.settlements
    .flatMap((settlement) => {
      const allocation = settlement.allocations.find((item) => item.itemId === itemId);
      return allocation ? [{ settlement, allocation }] : [];
    })
    .sort((a, b) => a.settlement.postedAt.localeCompare(b.settlement.postedAt));
  return (
    <section aria-label={t("tinv.detail.settlements")}>
      <h4>{t("tinv.detail.settlements")}</h4>
      {settlements.length === 0 ? (
        <p className="empty-state">{t("tinv.detail.noSettlements")}</p>
      ) : (
        <div className="grid-wrap">
          <table className="grid tinv-detail-settlements" aria-label={t("tinv.detail.settlements")}>
            <thead>
              <tr>
                <th scope="col">{t("tinv.detail.date")}</th>
                <th scope="col">{t("tinv.detail.sourceRef")}</th>
                <th scope="col">{t("tinv.gross")}</th>
                <th scope="col">{t("tinv.detail.cash")}</th>
                <th scope="col">{t("tinv.detail.discount")}</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map(({ settlement, allocation }) => (
                <tr key={settlement.paymentId}>
                  <td>{day(settlement.postedAt)}</td>
                  <td>{settlement.sourceRef}</td>
                  <td>{money(allocation.gross)}</td>
                  <td>{money(allocation.cash)}</td>
                  <td>{money(allocation.discount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ActionsSection({
  value,
  money,
  t,
}: {
  value: TradeInvoiceDetailDto;
  money: Money;
  t: InvoiceDetailT;
}) {
  const actions = [...value.actions].sort((a, b) =>
    a.receipt.postedAt.localeCompare(b.receipt.postedAt),
  );
  return (
    <section aria-label={t("tinv.detail.actions")}>
      <h4>{t("tinv.detail.actions")}</h4>
      {actions.length === 0 ? (
        <p className="empty-state">{t("tinv.detail.noActions")}</p>
      ) : (
        <div className="grid-wrap">
          <table className="grid tinv-detail-actions" aria-label={t("tinv.detail.actions")}>
            <thead>
              <tr>
                <th scope="col">{t("tinv.detail.date")}</th>
                <th scope="col">{t("tadj.kind")}</th>
                <th scope="col">{t("tinv.detail.amount")}</th>
                <th scope="col">{t("tinv.detail.sourceRef")}</th>
              </tr>
            </thead>
            <tbody>
              {actions.map(({ receipt }) => (
                <tr key={receipt.actionId}>
                  <td>{day(receipt.postedAt)}</td>
                  <td>{t(`tadj.${receipt.kind}`)}</td>
                  <td>{money(receipt.gross)}</td>
                  <td>{receipt.sourceRef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
