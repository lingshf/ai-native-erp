import type { Language } from "../ui/index.ts";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";

/**
 * FX-08a/08b (design decisions 4 and 5): a realized exchange difference summed in the accounting
 * currency and named a gain or a loss in words, not by colour alone. None when there is none.
 */
export function RealizedKpi(props: {
  language: Language;
  money: (minor: number) => string;
  items: readonly { realizedAccMinor: number }[];
}) {
  const { language, money, items } = props;
  const total = items.reduce((sum, item) => sum + item.realizedAccMinor, 0);
  if (total === 0) return null;
  return (
    <div className="kpi">
      <dt className="label">
        {detailLabel(language, total > 0 ? "tinv.fx.realizedGain" : "tinv.fx.realizedLoss")}
      </dt>
      <dd className="value">{money(Math.abs(total))}</dd>
    </div>
  );
}
