import { type ReactNode, type Ref, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import type { InvoiceFx } from "../trade-invoices/invoice-fx-summary.tsx";
import type { CurrencyPage } from "./currency-pages.ts";
import { loadFxEntry, useFxEntry } from "./fx-lazy.tsx";

// FX-08b (D821 design decision 7, D829): the document currency. Options are the accounting
// currency, the company's active foreign currencies from the loaded register pages (100 each; the
// next page only on [Load more currencies]) and the current value. The register and its copy load
// with the FX entry chunk when the picker opens (focus or press) or the value is foreign, so the
// accounting-currency path downloads nothing more.
type Company = Pick<CompanyDto, "code" | "currency">;
type Row = CurrencyPage["items"][number];

function useCurrencyPages(company: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ["trade-currencies", company],
    enabled,
    initialPageParam: "",
    queryFn: async ({ pageParam, signal }) =>
      (await loadFxEntry()).fetchCurrencyPage(company, pageParam, signal),
    getNextPageParam: (page: CurrencyPage) => page.nextCursor ?? undefined,
  });
}

/** Accounting currency first, then active foreign codes, then the current value if not listed. */
export function currencyOptions(accounting: string, value: string, rows: readonly Row[]) {
  const foreign = rows.filter((row) => row.active && row.code !== accounting).map((r) => r.code);
  return [...new Set([accounting, ...foreign, value])];
}

type CurrencySelectProps = {
  id: string;
  /** The field label, from the page's own (eagerly loaded) labels. */
  label: string;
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
  const { id, label, company, value, language, onChange, rate, selectRef, error } = props;
  const [opened, setOpened] = useState(false);
  const needed = opened || value !== company.currency || Boolean(rate);
  const fx = useFxEntry(needed);
  const pages = useCurrencyPages(company.code, needed);
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const open = () => setOpened(true);
  const rateId = `${id}-rate`;
  const rateText = rate && fx?.rateLine(language, rate);
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        ref={selectRef}
        value={value}
        aria-describedby={rateText ? rateId : undefined}
        onFocus={open}
        onPointerDown={open}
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
      {fx && pages.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {fx.fxLabel(language, "tfx.moreCurrencies")}
        </button>
      )}
      {rateText && (
        <p className="ui-hint" id={rateId}>
          {rateText}
        </p>
      )}
    </div>
  );
}
