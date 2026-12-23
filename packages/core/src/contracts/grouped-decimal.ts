// Backlog 45 (#1228 nit 2): the one decimal grouping the claim sentences quote. The web build
// copies it into each importing chunk (CHUNK-01), so a route that groups loads no shared chunk.

/**
 * A decimal with its whole part grouped by commas, keeping an ASCII "-", as the answers quote it.
 * A leading "-" needs no special case: `\B` never matches between it and the first digit.
 */
export function groupedDecimal(value: string): string {
  const [whole = "", fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}
