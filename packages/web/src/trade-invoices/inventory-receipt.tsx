import type { TradeInvoiceReceiptDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { formatDecimal } from "../decimal-format.ts";
import type { T } from "./invoice-model.ts";
import { SignedMoney } from "./inventory-columns.tsx";

type Plan = NonNullable<TradeInvoiceReceiptDto["inventory"]>;

/** The posted stock lines under the success message: quantity and cost, plus margin on sales. */
export function InventoryReceiptLines({
  t,
  plan,
  money,
  language,
}: {
  t: T;
  plan: Plan;
  money: (value: number) => string;
  language: Language;
}) {
  return (
    <ul className="tinv-receipt-stock">
      {plan.lines.map((line) => (
        <li key={line.lineId}>
          {line.lineId} {line.product} × {formatDecimal(line.quantity, language)} ·{" "}
          {t(line.kind === "receipt" ? "tinv.inventory.receiptCost" : "tinv.inventory.issueCost")}{" "}
          {money(line.cost)}
          {line.kind === "issue" && (
            <>
              {" · "}
              {t("tinv.inventory.margin")} <SignedMoney value={line.margin} money={money} />
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
