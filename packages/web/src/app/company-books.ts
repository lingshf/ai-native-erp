import type { Query, QueryClient } from "@tanstack/react-query";

/**
 * D1221 company-books convention: a query whose answer a period close or open-next can change
 * names its company in `meta.company`. Those are the reads of the company's journals, ledger and
 * financial reports, period state and close checklist, accrual and deferral settlement, management
 * actuals, segments, pick lists and insights, and the trade-to-ledger reconciliation. Only these
 * queries are forgotten; the owner is declared rather than read from the query key, whose segments
 * other queries use for other values (a currency code can equal a company code).
 */
declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: { company?: string | undefined };
  }
}

const ownedBy = (company: string) => (query: Query) => query.meta?.company === company;

/**
 * Forgets the company's books after a close or open-next. With the app-wide
 * `refetchOnMount: false` an invalidated read would still show its old answer on return, so reads
 * off screen are dropped (the next visit reads afresh) and reads on screen are read again.
 */
export async function forgetCompanyBooks(client: QueryClient, company: string) {
  const predicate = ownedBy(company);
  client.removeQueries({ predicate, type: "inactive" });
  await client.invalidateQueries({ predicate });
}
