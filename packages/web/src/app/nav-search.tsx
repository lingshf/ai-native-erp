import { type ReactNode, type RefObject, useEffect, useRef } from "react";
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
  onQuery: (query: string) => void;
  /** The search box: Enter opens the first result, ↓ moves to it, Esc clears the query. */
  input: RefObject<HTMLInputElement | null>;
  /** Renders a result exactly like its menu link. */
  link: (item: NavItem) => ReactNode;
};

/** Typing keys in the box act on the results. */
function useBoxKeys(
  input: NavSearchResultsProps["input"],
  results: RefObject<HTMLElement | null>,
  onQuery: (query: string) => void,
) {
  useEffect(() => {
    const box = input.current;
    const keydown = (event: KeyboardEvent) => {
      const first = results.current?.querySelector("a");
      if (event.key === "Enter") first?.click();
      else if (event.key === "ArrowDown") first?.focus();
      else if (event.key === "Escape") onQuery("");
      else return;
      event.preventDefault();
    };
    box?.addEventListener("keydown", keydown);
    return () => box?.removeEventListener("keydown", keydown);
  }, [input, results, onQuery]);
}

/** Opens the command bar with the prompt typed; on close, focus returns to the box (AskAiButton). */
function askAi(box: HTMLInputElement | null, prompt: string) {
  box?.focus();
  dispatchEvent(new CustomEvent("ask-ai", { detail: prompt }) satisfies WindowEventMap["ask-ai"]);
}

/** Opening a result ends the search and moves on to the page. */
function endSearch(onQuery: (query: string) => void) {
  onQuery("");
  document.getElementById("workspace-main")?.focus();
}

/**
 * NAV-01c (D1199 §5): the menu links matching the query, each with its group, replacing the groups.
 * With none, "✦ Ask AI" offers to describe the task in the command bar instead.
 */
export default function NavSearchResults({
  language,
  query,
  onQuery,
  input,
  link,
}: NavSearchResultsProps) {
  const results = useRef<HTMLDivElement>(null);
  useBoxKeys(input, results, onQuery);
  const t = text[language];
  const matches = matchNav(query);
  const prompt = query.trim();
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: catches the result links' own clicks, which Enter also fires.
    // biome-ignore lint/a11y/noStaticElementInteractions: as above.
    <div
      ref={results}
      className="nav-results"
      onClick={(event) => (event.target as Element).closest("a") && endSearch(onQuery)}
    >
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
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => askAi(input.current, prompt)}
          >
            ✦ {label(language, "ai.ask")}
            {t.colon}
            {prompt}
          </button>
        </>
      )}
    </div>
  );
}
