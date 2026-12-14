import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import type { AskAi } from "../ai-command/ask-ai-button.tsx";
import { groupId, navLinks, ownerGroup, readNav, writeNav } from "./nav-state.ts";
import { NavSearchBox, NavSearchResults } from "./nav-search-box.tsx";
import { labelOf, type NavGroup, type NavItem, navigation } from "./navigation.ts";
import { shellText } from "./shell-text.ts";

type SidebarProps = {
  language: Language;
  pathname: string;
  /** `?company=…` of the open company, or "". */
  keep: string;
  /** The open snapshot report's query string, or "". */
  reportSearch: string;
  /** Opens the command bar; a search with no results offers it (NAV-01c). */
  askAi: AskAi;
};

export function Sidebar({ language, pathname, keep, reportSearch, askAi }: SidebarProps) {
  const t = shellText(language);
  // Expanded groups: the user's choice, which is remembered, plus the open page's group, which is
  // not (D1199 §3). Collapsing that group hides it only until the route changes.
  const [stored, setStored] = useState(readNav);
  const [closedAt, setClosedAt] = useState<string>();
  if (closedAt && closedAt !== pathname) setClosedAt(undefined);
  const owner = ownerGroup(pathname);
  const shown = (id: string) =>
    stored.expanded.includes(id) || (id === owner && closedAt !== pathname);
  const toggle = (id: string) => {
    const open = shown(id);
    const next = {
      ...stored,
      expanded: open ? stored.expanded.filter((other) => other !== id) : [...stored.expanded, id],
    };
    if (open && id === owner) setClosedAt(pathname);
    setStored(next);
    writeNav(next);
  };

  // On narrow screens the navigation is a horizontal strip; keep the current page in view.
  const nav = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: aria-current moves when the route changes.
  useEffect(() => {
    const strip = nav.current;
    const current = strip?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!strip || !current || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft = current.offsetLeft - strip.offsetLeft - 8;
  }, [pathname]);

  const link = (item: NavItem, onClick?: () => void) => (
    <NavLink
      key={item.to}
      to={item.reportSearch ? { pathname: item.to, search: reportSearch || keep } : item.to + keep}
      end={item.end}
      onClick={onClick}
    >
      {t(labelOf(item))}
    </NavLink>
  );

  const items = (links: NavGroup["links"]) =>
    links.map((entry) => ("to" in entry ? link(entry) : subgroup(entry)));

  // Subheadings are plain headings; the heading key is the label's id.
  const subgroup = ({ heading, links }: NavGroup) =>
    heading && (
      // biome-ignore lint/a11y/useSemanticElements: UI-14 link groups; fieldset is for form controls and would need new CSS.
      <div key={heading} className="nav-group" role="group" aria-labelledby={heading}>
        <span id={heading}>{t(heading)}</span>
        {items(links)}
      </div>
    );

  // A titled group's heading is a toggle; a collapsed group renders no links, only its link count.
  const group = (entry: NavGroup) => {
    const { heading, links } = entry;
    if (!heading)
      return (
        <div key="top" className="nav-group">
          {items(links)}
        </div>
      );
    const id = groupId(entry);
    const open = shown(id);
    const count = navLinks(links).length;
    return (
      // biome-ignore lint/a11y/useSemanticElements: as above.
      <div key={heading} className="nav-group" role="group" aria-labelledby={heading}>
        <button
          type="button"
          id={heading}
          aria-expanded={open}
          aria-controls={`${heading}.links`}
          aria-label={open ? undefined : `${t(heading)}, ${count} ${t("shell.nav.items")}`}
          onClick={() => toggle(id)}
        >
          {t(heading)}
          {!open && <span className="nav-count">{count}</span>}
        </button>
        <div id={`${heading}.links`}>{open && items(links)}</div>
      </div>
    );
  };
  // While the search has a query, its results replace the groups; opening one ends the search.
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const opened = () => {
    setQuery("");
    document.getElementById("workspace-main")?.focus();
  };
  return (
    <aside className="sidebar">
      <NavSearchBox
        language={language}
        query={query}
        onQuery={setQuery}
        input={input}
        results={nav}
      />
      <nav className="nav" ref={nav} aria-label={t("shell.navigation")}>
        {query.trim() ? (
          <Suspense fallback={null}>
            <NavSearchResults
              language={language}
              query={query}
              link={(item) => link(item, opened)}
              askAi={(prompt) => askAi({ prompt, returnFocus: input.current ?? undefined })}
            />
          </Suspense>
        ) : (
          navigation.map((entry) => group(entry))
        )}
      </nav>
    </aside>
  );
}
