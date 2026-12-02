import type { CompanyDto } from "@erp/core/contracts/master-data";
import { useCurrencyScale, useScaleReads } from "./fx/use-currency-scale.ts";
import { formatMinor } from "./reports-data.ts";
import type { Language } from "./ui/index.ts";

// FX-08a: the only place that formats a trade record's amount. Accounting-currency amounts keep
// today's text (company scale, no code); a foreign amount uses its own currency's scale and ends
// with its code — "1,234.50 USD", "1,235 JPY" — "…" while that scale is read, "— USD" if the
// read failed (the page then shows one [Retry], see fx/currency-scale-failure.tsx). Formatting
// never starts a read: `useCurrencyReads` does, where the records are loaded.
type MoneyCompany = Pick<CompanyDto, "code" | "currency" | "scale">;
type Priced = { readonly currency: string };
export type CompanyMoney = (minor: number, currency?: string) => string;
export type TradeMoney = {
  readonly money: CompanyMoney;
  /** A foreign scale could not be read; its amounts show "— USD" until `retry`. */
  readonly failed: boolean;
  readonly retry: () => void;
};

export function isForeign(company: Pick<CompanyDto, "currency">, record: Priced): boolean {
  return record.currency !== company.currency;
}

/**
 * Declares the currencies of the records a component shows, so their foreign scales are read
 * while it is mounted; `money` then formats them. Call it where the records are loaded.
 */
export function useCurrencyReads(
  company: Pick<CompanyDto, "code" | "currency">,
  currencies: Iterable<string | null | undefined>,
) {
  const foreign = new Set<string>();
  for (const code of currencies) if (code && code !== company.currency) foreign.add(code);
  useScaleReads(company.code, [...foreign].sort());
}

export function useTradeMoney(company: MoneyCompany, language: Language): TradeMoney {
  const { scaleOf, failed, retry } = useCurrencyScale(company.code);
  const money: CompanyMoney = (minor, currency = company.currency) => {
    if (currency === company.currency) return formatMinor(minor, language, company.scale);
    const scale = scaleOf(currency);
    if (scale.kind === "ready") return `${formatMinor(minor, language, scale.scale)} ${currency}`;
    return scale.kind === "pending" ? "…" : `— ${currency}`;
  };
  return { money, failed, retry };
}
