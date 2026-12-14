import type { ReactNode } from "react";
import { label, type Language } from "../ui/index.ts";
import { matchNav } from "./nav-match.ts";
import type { NavItem } from "./navigation.ts";
import "./nav-search.css";

// Travels with this lazy chunk rather than the entry dictionary (D1199 §8).
const text = {
  zh: { count: (n: number) => `搜索结果（${n}）`, none: "没有匹配的页面。", colon: "：" },
  en: { count: (n: number) => `Results (${n})`, none: "No matching pages.", colon: ": " },
};

type NavSearchResultsProps = {
  language: Language;
  query: string;
  /** Renders a result exactly like its menu link. */
  link: (item: NavItem) => ReactNode;
  /** Opens the command bar with the given prompt. */
  askAi: (prompt: string) => void;
};

/**
 * NAV-01c (D1199 §5): the menu links matching the query, each with its group, replacing the groups.
 * With none, "✦ Ask AI" offers to describe the task in the command bar instead.
 */
export default function NavSearchResults({ language, query, link, askAi }: NavSearchResultsProps) {
  const t = text[language];
  const matches = matchNav(query);
  const prompt = query.trim();
  return (
    <div className="nav-results">
      <p role="status">{t.count(matches.length)}</p>
      {matches.map(({ item, group }) => (
        <div key={item.to} className="nav-result">
          {link(item)}
          {group && <span>{label(language, group)}</span>}
        </div>
      ))}
      {matches.length === 0 && (
        <>
          <p>{t.none}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => askAi(prompt)}>
            ✦ {label(language, "ai.ask")}
            {t.colon}
            {prompt}
          </button>
        </>
      )}
    </div>
  );
}
