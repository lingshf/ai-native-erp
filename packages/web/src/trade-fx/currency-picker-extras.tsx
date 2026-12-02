import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { type InvoiceFx, rateLine } from "../trade-invoices/invoice-fx-summary.tsx";

// FX-08b (D830): what the currency picker shows only once the FX entry chunk has loaded — the
// [Load more currencies] button and the previewed rate line — kept in that chunk.
type Pages = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: () => Promise<unknown>;
};

export function CurrencyPickerExtras(props: {
  language: Language;
  pages: Pages;
  rate: InvoiceFx["rate"] | null | undefined;
  rateId: string;
}) {
  const { language, pages, rate, rateId } = props;
  return (
    <>
      {pages.hasNextPage && !pages.isFetchNextPageError && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {fxLabel(language, "tfx.moreCurrencies")}
        </button>
      )}
      {rate && (
        <p className="ui-hint" id={rateId}>
          {rateLine(language, rate)}
        </p>
      )}
    </>
  );
}
