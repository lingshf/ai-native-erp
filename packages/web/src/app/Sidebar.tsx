import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import { groupId, navLinks, ownerGroup, readNav, writeNav } from "./nav-state.ts";
import { labelOf, type NavGroup, type NavItem, navigation } from "./navigation.ts";
import { shellText } from "./shell-text.ts";

type SidebarProps = {
  language: Language;
  pathname: string;
  /** `?company=…` of the open company, or "". */
  keep: string;
  /** The open snapshot report's query string, or "". */
  reportSearch: string;
};

export function Sidebar({ language, pathname, keep, reportSearch }: SidebarProps) {
  const t = shellText(language);
  // Expanded groups: the user's choice, which is remembered, plus the groups of pages opened while
  // collapsed, which are not (D1199 §3).
  const [stored, setStored] = useState(readNav);
  const [opened, setOpened] = useState<string[]>([]);
  const [seen, setSeen] = useState<string>();
  const shown = (id: string) => stored.expanded.includes(id) || opened.includes(id);
  if (seen !== pathname) {
    // Adjusted while rendering, so the current link exists before the effect below scrolls to it.
    setSeen(pathname);
    const owner = ownerGroup(pathname);
    if (owner && !shown(owner)) setOpened([...opened, owner]);
  }
  const toggle = (id: string) => {
    const expanded = shown(id)
      ? stored.expanded.filter((other) => other !== id)
      : [...stored.expanded, id];
    const next = { ...stored, expanded };
    setOpened(opened.filter((other) => other !== id));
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

  const link = (item: NavItem) => (
    <NavLink
      key={item.to}
      to={item.reportSearch ? { pathname: item.to, search: reportSearch || keep } : item.to + keep}
      end={item.end}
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
    return (
      // biome-ignore lint/a11y/useSemanticElements: as above.
      <div key={heading} className="nav-group" role="group" aria-labelledby={heading}>
        <button
          type="button"
          id={heading}
          aria-expanded={open}
          aria-controls={`${heading}.links`}
          onClick={() => toggle(id)}
        >
          <span aria-hidden="true">{open ? "▾" : "▸"}</span>
          {t(heading)}
          {!open && (
            <span className="nav-count">
              <span className="visually-hidden">, </span>
              {navLinks(links).length}
              <span className="visually-hidden"> {t("shell.nav.items")}</span>
            </span>
          )}
        </button>
        <div id={`${heading}.links`}>{open && items(links)}</div>
      </div>
    );
  };
  return (
    <aside className="sidebar">
      <nav className="nav" ref={nav} aria-label={t("shell.navigation")}>
        {navigation.map((entry) => group(entry))}
      </nav>
    </aside>
  );
}
