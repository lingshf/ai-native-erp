import { useLocation } from "react-router-dom";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";

/**
 * AI-05 (D839), temporary: the interface FAMA-02c's `companies/use-active-company.ts` exports. The
 * `company` URL parameter when it names a loaded company, else the first one; `ready` once the list
 * loaded. Replaced by FAMA-02c's hook when #609 merges; the two never ship together.
 */
export function useActiveCompany(): { company?: string; ready: boolean } {
  const { search } = useLocation();
  const companies = useCompanyPages();
  const rows = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const wanted = new URLSearchParams(search).get("company");
  const company = rows.find((row) => row.code === wanted) ?? rows[0];
  return { company: company?.code, ready: companies.isSuccess };
}
