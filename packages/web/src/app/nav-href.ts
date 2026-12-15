import type { NavItem } from "./navigation.ts";

/** The snapshot reports, whose own query string their menu links keep. */
export const isSnapshotReport = (pathname: string) =>
  pathname === "/reports" || pathname.startsWith("/reports/");

/**
 * What menu links keep of the address (FAMA-02c, D842): `keep` is `?company=…` of the open company,
 * or ""; `reportSearch` is the open snapshot report's query string, or "".
 */
export function linkKeep(pathname: string, search: string) {
  const company = new URLSearchParams(search).get("company");
  return {
    keep: company === null ? "" : `?company=${encodeURIComponent(company)}`,
    reportSearch: isSnapshotReport(pathname) ? search : "",
  };
}

/** A menu link's address, the same in the sidebar and the command bar (NAV-01e, D1218 ①). */
export const menuHref = (item: NavItem, keep: string, reportSearch: string) =>
  item.to + ((item.reportSearch && reportSearch) || keep);
