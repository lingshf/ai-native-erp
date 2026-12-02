import { MessageBar } from "../ui/components/index.tsx";
import { label, type Language } from "../ui/index.ts";
import type { TradeMoney } from "../trade-money.ts";

/** FX-08a: one page-level [Retry] when a foreign currency's scale could not be read. */
export function CurrencyScaleFailure({
  money,
  language,
}: {
  money: Pick<TradeMoney, "failed" | "retry">;
  language: Language;
}) {
  if (!money.failed) return null;
  return (
    <MessageBar tone="danger" role="alert">
      <p>{label(language, "master.error")}</p>
      <button type="button" className="btn btn-secondary" onClick={money.retry}>
        {label(language, "master.retry")}
      </button>
    </MessageBar>
  );
}
