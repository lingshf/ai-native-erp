import type { ReactNode, Ref } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { rateLine, type InvoiceFx } from "../trade-invoices/invoice-fx-summary.tsx";

// FX-08b (D821 design decision 7): the document currency. Options are the accounting currency, the
// company's active foreign currencies from the loaded register pages (100 each; the next page only
// on [Load more currencies]) and the current value. Shares the FX-03 register cache
// (`currencyPagesKey` in fx/fx-api.ts); the FX-03 client loads on the first read, so trade routes
// do not carry its schemas.
type Page = { items: FxCurrencyDto[]; nextCursor: string | null };
type Company = Pick<CompanyDto, "code" | "currency">;

function useCurrencyPages(company: string) {
  return useInfiniteQuery({
    queryKey: ["fx-currencies", company],
    initialPageParam: "",
    queryFn: async ({ pageParam, signal }) => {
      const { fetchCurrencyPage } = await import("../fx/fx-api.ts");
      return fetchCurrencyPage(company, pageParam, signal);
    },
    getNextPageParam: (page: Page) => page.nextCursor ?? undefined,
  });
}

/** Accounting currency first, then active foreign codes, then the current value if not listed. */
export function currencyOptions(accounting: string, value: string, rows: readonly FxCurrencyDto[]) {
  const foreign = rows.filter((row) => row.active && row.code !== accounting).map((r) => r.code);
  return [...new Set([accounting, ...foreign, value])];
}

type CurrencySelectProps = {
  id: string;
  company: Company;
  value: string;
  language: Language;
  onChange: (code: string) => void;
  /** The previewed rate, shown beside the currency (design decision 5); none for orders. */
  rate?: InvoiceFx["rate"] | null | undefined;
  selectRef?: Ref<HTMLSelectElement>;
  /** A field error from the page's own error model: its aria props and text. */
  error?: { props: object; text: ReactNode };
};

export function CurrencySelect(props: CurrencySelectProps) {
  const { id, company, value, language, onChange, rate, selectRef, error } = props;
  const pages = useCurrencyPages(company.code);
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const rateId = `${id}-rate`;
  return (
    <div className="ui-field">
      <label htmlFor={id}>{fxLabel(language, "tfx.currency")}</label>
      <select
        id={id}
        ref={selectRef}
        value={value}
        aria-describedby={rate ? rateId : undefined}
        onChange={(event) => onChange(event.target.value)}
        {...error?.props}
      >
        {currencyOptions(company.currency, value, rows).map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
      {error?.text}
      {pages.hasNextPage && (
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
    </div>
  );
}
