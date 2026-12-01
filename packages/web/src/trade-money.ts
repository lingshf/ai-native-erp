import type { CompanyDto } from "@erp/core/contracts/master-data";
import { formatMinor } from "./reports-data.ts";
import { fxInterimLabels } from "./ui/fx-interim-labels.ts";
import type { Language } from "./ui/index.ts";

// FX-05 interim display (until FX-08): the only place that decides whether a trade record's amount
// can be shown. Accounting-currency amounts keep today's formatting; foreign amounts are withheld.
type MoneyCompany = Pick<CompanyDto, "currency" | "scale">;
type Priced = { readonly currency: string };
export type CompanyMoney = (minor: number, currency?: string) => string;

export function isForeign(company: Pick<CompanyDto, "currency">, record: Priced): boolean {
  return record.currency !== company.currency;
}

/** The formatter for amounts in `currency`, or null when they are foreign and not shown yet. */
export function recordMoney(
  company: MoneyCompany,
  language: Language,
  currency: string,
): ((minor: number) => string) | null {
  if (isForeign(company, { currency })) return null;
  return (minor) => formatMinor(minor, language, company.scale);
}

/** Cell text for an amount: formatted in the accounting currency, "— JPY" for a foreign record. */
export function companyMoney(company: MoneyCompany, language: Language): CompanyMoney {
  return (minor, currency = company.currency) =>
    recordMoney(company, language, currency)?.(minor) ?? `— ${currency}`;
}

/** The hint shown once above a list or detail that holds foreign records, otherwise null. */
export function foreignHint(
  company: Pick<CompanyDto, "currency">,
  language: Language,
  records: readonly Priced[],
): string | null {
  return records.some((record) => isForeign(company, record))
    ? fxInterimLabels[language].amountsHidden
    : null;
}
