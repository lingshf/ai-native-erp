import { type ReactNode, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import { headingId, type NavGroup, type NavItem, navigation } from "./navigation.ts";
import { type ShellKey, shellText } from "./shell-text.ts";

type SidebarProps = {
  language: Language;
  pathname: string;
  /** `?company=…` of the open company, or "". */
  keep: string;
  /** The open snapshot report's query string, or "". */
  reportSearch: string;
};

type TitledGroupProps = { heading: ShellKey; title: string; children: ReactNode };

/** Links named by a heading; groups and their subheadings render the same way. */
function TitledGroup({ heading, title, children }: TitledGroupProps) {
  const id = headingId(heading);
  return (
    // biome-ignore lint/a11y/useSemanticElements: UI-14 link groups; fieldset is for form controls and would need new CSS.
    <div className="nav-group" role="group" aria-labelledby={id}>
      <span id={id}>{title}</span>
      {children}
    </div>
  );
}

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
      {t(item.label)}
    </NavLink>
  );

  const group = (entry: NavGroup) => {
    if (entry.heading === null) {
      return (
        <div key="top" className="nav-group">
          {entry.links.map(link)}
        </div>
      );
    }
    return (
      <TitledGroup key={entry.heading} heading={entry.heading} title={t(entry.heading)}>
        {"sections" in entry ? entry.sections.map(group) : entry.links.map(link)}
      </TitledGroup>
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
