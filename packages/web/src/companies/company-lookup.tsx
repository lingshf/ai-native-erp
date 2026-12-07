import type { ReactNode } from "react";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { type Language, label } from "../ui/labels.ts";
import type { useCompanyPages } from "./sandbox-banner.tsx";

/**
 * COMPANY-SWITCHER-01 (D966): where `?company=` stands on the company pages read so far. Without
 * one, or once a loaded page has it, `found`; while a read runs or before the first page, `loading`;
 * not found yet with a page left (also after that page failed) or after a failed read, `unlisted`;
 * `missing` only once every page has been read successfully.
 */
export type CompanyLookup = "found" | "loading" | "unlisted" | "missing";

type CompanyList = {
  data?: { pages: readonly { items: readonly { code: string }[] }[] };
  isFetching: boolean;
  isSuccess: boolean;
  hasNextPage: boolean;
};

export function lookupCompany(list: CompanyList, asked: string | null): CompanyLookup {
  const listed = list.data?.pages.some(({ items }) => items.some(({ code }) => code === asked));
  if (asked === null || listed) return "found";
  if (list.isFetching || !list.data) return "loading";
  return list.hasNextPage || !list.isSuccess ? "unlisted" : "missing";
}

/** D966: a `?company=` that no page read so far has, while another page may still have it. */
export const unlistedCompany = (language: Language, code: string) =>
  language === "zh"
    ? `公司 ${code} 不在已加载的页中`
    : `Company ${code} is not on the loaded pages`;
/** FAMA-02c (D858): a `?company=` that no page has; the companies page's `tb.*` labels reuse both. */
export const missingCompany = (language: Language, code: string) =>
  language === "zh" ? `找不到公司 ${code}` : `Company ${code} not found`;

/** A message, as an alert or a status, with its one way out if it has one. */
const notice = (role: "alert" | "status", text: string, action?: string, run?: () => void) => (
  <MessageBar tone={role === "alert" ? "danger" : "info"} role={role}>
    {text}
    {run && " "}
    {run && (
      <button type="button" className="btn btn-secondary" onClick={run}>
        {action}
      </button>
    )}
  </MessageBar>
);

/**
 * D966: what a company page shows instead of its content until `?company=` names a loaded company
 * (`company` is that company, if any): a failed read with its retry, loading, a code not on the
 * pages read so far with "Load more", or one no page has; `null` once the page can show.
 */
export function companyNotice(
  companies: ReturnType<typeof useCompanyPages>,
  asked: string | null,
  company: unknown,
  language: Language,
): ReactNode {
  const lookup = lookupCompany(companies, asked);
  const more = () => void companies.fetchNextPage();
  // A failed later page is read again from its cursor; refetch() would reread only page one.
  const retry = companies.isFetchNextPageError ? more : () => void companies.refetch();
  if (companies.isError || (lookup === "found" && !companies.isPending && !company))
    return notice("alert", label(language, "master.error"), label(language, "master.retry"), retry);
  if (companies.isPending || lookup === "loading")
    return <p role="status">{label(language, "master.loading")}</p>;
  const code = asked ?? "";
  if (lookup === "unlisted")
    return notice(
      "status",
      unlistedCompany(language, code),
      label(language, "master.loadMore"),
      more,
    );
  return lookup === "missing" ? notice("alert", missingCompany(language, code)) : null;
}
