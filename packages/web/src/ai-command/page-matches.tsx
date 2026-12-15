import { type MouseEvent, type RefObject, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { label, type Language } from "../ui/index.ts";
import { linkKeep, menuHref } from "../app/nav-href.ts";
import { labelOf } from "../app/navigation.ts";
import { matchNav } from "../app/nav-match.ts";
import { aiCommandLabels } from "./ai-command-labels.ts";

/** The most matches listed; the rest are counted. */
const listed = 5;

const withCount = (template: string, count: number) => template.replace("{n}", String(count));

/** A click the browser turns into a new tab or window, as the leave guards also treat it. */
const newTabClick = (event: MouseEvent) =>
  event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

type PageMatchesProps = {
  language: Language;
  query: string;
  /** The prompt box: ↓ moves to the first page and, with `jump`, Enter opens it. */
  input: RefObject<HTMLInputElement | null>;
  /** Enter opens the first page instead of sending the prompt (AI is not set up). */
  jump: boolean;
  /** A page opened: the bar closes and focus moves to the page. */
  opened: () => void;
};

/** Keys typed in the prompt box that act on the pages. */
function usePromptKeys(
  input: PageMatchesProps["input"],
  list: RefObject<HTMLElement | null>,
  jump: boolean,
) {
  useEffect(() => {
    const box = input.current;
    const keydown = (event: KeyboardEvent) => {
      const first = list.current?.querySelector("a");
      if (!first) return;
      if (event.key === "ArrowDown") first.focus();
      else if (event.key === "Enter" && jump) first.click();
      else return;
      event.preventDefault();
    };
    box?.addEventListener("keydown", keydown);
    return () => box?.removeEventListener("keydown", keydown);
  }, [input, list, jump]);
}

/**
 * NAV-01e (D1218): the menu pages matching the prompt, by the sidebar search's own `matchNav`, each
 * with its group and the sidebar link's address. A click goes through the leave guards like a menu
 * link; a guard that cancels stops the click before it gets here, so the bar stays open.
 */
export function PageMatches({ language, query, input, jump, opened }: PageMatchesProps) {
  const list = useRef<HTMLUListElement>(null);
  usePromptKeys(input, list, jump);
  const { pathname, search } = useLocation();
  const { keep, reportSearch } = linkKeep(pathname, search);
  const text = aiCommandLabels[language];
  const matches = matchNav(query);
  return (
    <section className="ai-command-pages" aria-labelledby="ai-command-pages">
      <h3 id="ai-command-pages">{text.pages}</h3>
      <p role="status">
        {matches.length ? withCount(text.pagesFound, matches.length) : text.pagesNone}
      </p>
      <ul ref={list}>
        {matches.slice(0, listed).map(({ item, group }) => {
          const href = menuHref(item, keep, reportSearch);
          return (
            <li key={item.to}>
              <Link
                to={href}
                onClick={(event) => {
                  // A modified or non-primary click opens the page elsewhere; the bar stays.
                  if (newTabClick(event)) return;
                  // The open page is not opened again.
                  if (href === pathname + search) event.preventDefault();
                  opened();
                }}
              >
                {label(language, labelOf(item))}
              </Link>
              {group && <span>{label(language, group)}</span>}
            </li>
          );
        })}
      </ul>
      {matches.length > listed && <p>{withCount(text.pagesMore, matches.length - listed)}</p>}
    </section>
  );
}
