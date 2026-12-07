import { useLocation, useNavigate } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import { mayLeaveGuarded } from "../leave-guard-history.ts";
import { useCompanyPages } from "./sandbox-banner.tsx";
import { CompanySwitcher, activeCompany } from "./company-switcher.tsx";
import { lookupCompany, missingCompany, unlistedCompany } from "./company-lookup.tsx";

const words = { zh: "当前公司", en: "Current company" } as const;

/**
 * FAMA-02c (D842): the app bar's company. A switch first asks the open page's leave guard; then it
 * keeps the page but replaces the whole query with `?company=` (ids, filters and months belong to
 * the previous company) and `onSwitch` remounts the page, so no draft carries over. Lazy, like the
 * sandbox banner and loaded through its module, so it adds no file of its own to the first-screen preload map.
 */
export function AppCompanySwitch({
  language,
  onSwitch,
}: {
  language: Language;
  onSwitch: () => void;
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const companies = useCompanyPages();
  const rows = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = new URLSearchParams(search).get("company");
  const current = activeCompany(rows, asked);
  // D858: an unlisted `?company=` stays unchosen (named in the placeholder) until the user picks one;
  // D966: it is "not found" only once every page is read, and the app bar never reads more itself.
  if (!current && (asked === null || rows.length === 0)) return null;
  const notListed =
    lookupCompany(companies, asked) === "missing" ? missingCompany : unlistedCompany;
  return (
    <CompanySwitcher
      id="workspace-company"
      className="appbar-pref appbar-company"
      label={words[language]}
      language={language}
      companies={rows}
      value={current?.code ?? ""}
      placeholder={current ? undefined : notListed(language, asked ?? "")}
      title={current && `${current.code} · ${current.name}`}
      onChange={(code) => {
        if (code === current?.code || !mayLeaveGuarded()) return;
        navigate({ pathname, search: `?company=${encodeURIComponent(code)}` });
        onSwitch();
      }}
    />
  );
}
