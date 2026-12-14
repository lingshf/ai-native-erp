import { lazy, type RefObject, useEffect } from "react";
import type { Language } from "../ui/index.ts";
import { shellText } from "./shell-text.ts";

const loadResults = () => import("./nav-search.tsx");

/** The menu search results (NAV-01c, D1199 §5); the matcher, aliases and wording load on first focus. */
export const NavSearchResults = lazy(loadResults);

// "/" types as usual where text is entered.
const typing = "input,textarea,select,[contenteditable]:not([contenteditable='false'])";

/** "/" focuses the box unless focus is where text is entered, a modal is open or a modifier is held. */
function useSlashFocus(input: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.activeElement?.closest(typing)) return;
      if (document.querySelector('[aria-modal="true"],dialog[open]')) return;
      event.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", keydown);
    return () => removeEventListener("keydown", keydown);
  }, [input]);
}

type NavSearchBoxProps = {
  language: Language;
  query: string;
  onQuery: (query: string) => void;
  input: RefObject<HTMLInputElement | null>;
  /** Holds the rendered results: Enter opens the first, ↓ moves to it. */
  results: RefObject<HTMLElement | null>;
};

export function NavSearchBox({ language, query, onQuery, input, results }: NavSearchBoxProps) {
  const text = shellText(language)("shell.nav.search");
  useSlashFocus(input);
  const first = () => results.current?.querySelector("a");
  return (
    <div className="nav-search">
      <input
        ref={input}
        type="search"
        placeholder={text}
        aria-label={text}
        aria-keyshortcuts="/"
        value={query}
        onFocus={() => void loadResults()}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") first()?.click();
          else if (event.key === "ArrowDown") first()?.focus();
          else if (event.key === "Escape") onQuery("");
          else return;
          event.preventDefault();
        }}
      />
      <span aria-hidden="true">/</span>
    </div>
  );
}
