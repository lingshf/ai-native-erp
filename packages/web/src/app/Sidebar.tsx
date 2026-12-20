import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import { NavIcon } from "./icons.tsx";
import { menuHref } from "./nav-href.ts";
import { NavSearchBox, NavSearchResults } from "./nav-search-box.tsx";
import { groupId, linksTo, type NavState, navLinks, ownerGroup, toggled } from "./nav-state.ts";
import { labelOf, type NavGroup, type NavItem, navigation } from "./navigation.ts";
import { shellText } from "./shell-text.ts";

type SidebarProps = {
  language: Language;
  pathname: string;
  /** `?company=…` of the open company, or "". */
  keep: string;
  /** The open snapshot report's query string, or "". */
  reportSearch: string;
  nav: NavState;
  onNav: (next: NavState) => void;
};

export function Sidebar({ language, pathname, keep, reportSearch, nav, onNav }: SidebarProps) {
  const t = shellText(language);
  // Expanded groups: the user's choice, which is remembered, plus the open page's group, which is
  // not (D1199 §3). Collapsing that group hides it only until the route changes.
  const [closedAt, setClosedAt] = useState<string>();
  if (closedAt && closedAt !== pathname) setClosedAt(undefined);
  const owner = ownerGroup(pathname);
  const shown = (id: string) =>
    nav.expanded.includes(id) || (id === owner && closedAt !== pathname);
  const toggle = (id: string) => {
    const open = shown(id);
    if (open && id === owner) setClosedAt(pathname);
    onNav({ ...nav, expanded: toggled(nav.expanded, id, !open) });
  };
  // Favourites, then recent pages (§6): titled groups like the others, shown once they hold a page.
  const lists = (
    [
      { heading: "shell.nav.favorites", links: linksTo(nav.favorites) },
      { heading: "shell.nav.recent", links: linksTo(nav.recent) },
    ] satisfies NavGroup[]
  ).filter(({ links }) => links.length);

  // On narrow screens the navigation is a horizontal strip; keep the current page in view.
  const navRef = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: aria-current moves when the route changes.
  useEffect(() => {
    const strip = navRef.current;
    const current = strip?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!strip || !current || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft = current.offsetLeft - strip.offsetLeft - 8;
  }, [pathname]);

  const link = (item: NavItem) => (
    <NavLink key={item.to} to={menuHref(item, keep, reportSearch)} end={item.end}>
      <NavIcon name={item.to} size={20} />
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
        <span id={heading}>
          <NavIcon name={heading} size={16} />
          {t(heading)}
        </span>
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
          <NavIcon name={heading} size={16} />
          {t(heading)}
          {!open && <span className="nav-count">{count}</span>}
        </button>
        <div id={`${heading}.links`}>{open && items(links)}</div>
      </div>
    );
  };
  // While the search has a query, its results replace the groups (NAV-01c).
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <aside className="sidebar">
      <NavSearchBox language={language} query={query} onQuery={setQuery} input={input} />
      <nav className="nav" ref={navRef} aria-label={t("shell.navigation")}>
        {query.trim() ? (
          <Suspense>
            <NavSearchResults
              language={language}
              query={query}
              onQuery={setQuery}
              input={input}
              link={link}
            />
          </Suspense>
        ) : (
          [...lists, ...navigation].map((entry) => group(entry))
        )}
      </nav>
    </aside>
  );
}
