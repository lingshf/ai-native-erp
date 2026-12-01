// FX-03 address: `?company=&type=&currency=&from=` (task book "导航与地址").
export type RateType = "spot" | "closing";
export type RateFilter = { type: RateType; currency: string | null; from: string };

const isType = (value: string | null): value is RateType => value === "spot" || value === "closing";
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/u.test(value);
export const isCurrencyCode = (value: string) => /^[A-Z]{3}$/u.test(value);

/** The filter the address names; a malformed type reads as spot and a malformed day as none. */
export function readFilter(params: URLSearchParams): RateFilter {
  const type = params.get("type");
  const from = params.get("from") ?? "";
  return {
    type: isType(type) ? type : "spot",
    currency: params.get("currency") || null,
    from: isDay(from) ? from : "",
  };
}

/** Whether the address holds a type or day the page ignores and must replace. */
export function malformed(params: URLSearchParams) {
  const type = params.get("type");
  const from = params.get("from");
  return (type !== null && !isType(type)) || (from !== null && !isDay(from));
}

/** The address for `company` and `filter`; empty values are left out. */
export function filterAddress(company: string, filter: RateFilter) {
  const params = new URLSearchParams({ company, type: filter.type });
  if (filter.currency) params.set("currency", filter.currency);
  if (filter.from) params.set("from", filter.from);
  return params;
}
