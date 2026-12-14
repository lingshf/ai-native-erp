import { lazy, type RefObject, useEffect } from "react";
import type { Language } from "../ui/index.ts";

const loadResults = () => import("./nav-search.tsx");

/**
 * The menu search results with their keys (NAV-01c, D1199 §5); the matcher, aliases, wording and
 * key handling load on first focus, so the first screen holds only the box and its "/" shortcut.
 */
export const NavSearchResults = lazy(loadResults);

// Here rather than in the entry dictionary: the box is the search's only first-screen wording.
export const navSearchLabel = { zh: "搜索菜单…", en: "Search menu…" };

// "/" types as usual where text is entered.
const typing = "input,textarea,select,[contenteditable]:not([contenteditable='false'])";

type NavSearchBoxProps = {
  language: Language;
  query: string;
  onQuery: (query: string) => void;
  input: RefObject<HTMLInputElement | null>;
};

/** "/" focuses the box unless focus is where text is entered, a modal is open or a modifier is held. */
export function NavSearchBox({ language, query, onQuery, input }: NavSearchBoxProps) {
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return;
      if (document.activeElement?.closest(typing)) return;
      if (document.querySelector('[aria-modal="true"],dialog[open]')) return;
      event.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", keydown);
    return () => removeEventListener("keydown", keydown);
  }, [input]);
  const text = navSearchLabel[language];
  return (
    <div className="nav-search">
      <input
        ref={input}
        type="search"
        placeholder={text}
        aria-label={text}
        aria-keyshortcuts="/"
        value={query}
        onFocus={loadResults}
        onChange={(event) => onQuery(event.target.value)}
      />
      <span aria-hidden="true">/</span>
    </div>
  );
}
