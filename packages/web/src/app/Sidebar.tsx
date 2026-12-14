import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import type { Language } from "../ui/index.ts";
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

  // Groups and their subheadings render the same way; the heading key is the label's id.
  const group = ({ heading, links }: NavGroup) => {
    const items = links.map((entry) => ("to" in entry ? link(entry) : group(entry)));
    return heading ? (
      // biome-ignore lint/a11y/useSemanticElements: UI-14 link groups; fieldset is for form controls and would need new CSS.
      <div key={heading} className="nav-group" role="group" aria-labelledby={heading}>
        <span id={heading}>{t(heading)}</span>
        {items}
      </div>
    ) : (
      <div key="top" className="nav-group">
        {items}
      </div>
    );
  };
  return (
    <aside className="sidebar">
      <nav className="nav" ref={nav} aria-label={t("shell.navigation")}>
        {navigation.map(group)}
      </nav>
    </aside>
  );
}
