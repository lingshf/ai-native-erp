import { useLocation } from "react-router-dom";
import { activeCompany } from "./company-switcher.tsx";
import { useCompanyPages } from "./sandbox-banner.tsx";

/**
 * FAMA-02c (D842): the company the app bar shows, for code outside a company page (e.g. the home
 * cards). `ready` turns true once the company list has loaded; `company` stays undefined while it
 * loads, when it failed, or when there is no company at all.
 */
export function useActiveCompany(): { company?: string; ready: boolean } {
  const { search } = useLocation();
  const companies = useCompanyPages();
  const rows = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const company = activeCompany(rows, new URLSearchParams(search).get("company"));
  return { company: company?.code, ready: companies.isSuccess };
}
