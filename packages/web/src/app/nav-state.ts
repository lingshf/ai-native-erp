import { useEffect, useState } from "react";
import { isSnapshotReport } from "./nav-href.ts";
import { type NavGroup, type NavItem, navigation } from "./navigation.ts";

/** The sidebar's remembered state (NAV-01, D1199 §3); a convenience, so failures stay silent. */
export type NavState = { expanded: string[]; favorites: string[]; recent: string[] };

export const navKey = "erp.workspace.nav.v1";
export const maxFavorites = 20;

/** The links under the given entries, in menu order. */
export const navLinks = (entries: readonly (NavItem | NavGroup)[] = navigation): NavItem[] =>
  entries.flatMap((entry) => ("to" in entry ? [entry] : navLinks(entry.links)));

/** The menu links for stored routes, in the stored order. */
export const linksTo = (routes: string[]) =>
  routes.flatMap((to) => navLinks().filter((item) => item.to === to));

/** `list` with `item` removed, or appended when `add` is set. */
export const toggled = (list: string[], item: string, add: boolean) =>
  add ? [...list, item] : list.filter((other) => other !== item);

/** A titled group's id is its heading key without "shell.nav.", e.g. "setup" or "favorites". */
const groups = navigation.filter((group) => group.heading);
export const groupId = ({ heading }: NavGroup) => heading?.slice(10) ?? "";
const groupIds = groups.map(groupId);
const routes = navLinks().map(({ to }) => to);

// Favourites and the four everyday groups start expanded; recent pages, topics, management and setup
// start collapsed (§3, §6).
const defaults = (): NavState => ({
  expanded: ["favorites", ...groupIds.slice(0, 4)],
  favorites: [],
  recent: [],
});

const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const valid = (values: string[], known: string[], max?: number) =>
  [...new Set(values)].filter((value) => known.includes(value)).slice(0, max);

/** A wrong shape falls back to the defaults as a whole; unknown or repeated items are dropped one by one. */
export function decodeNav(raw: string | null): NavState {
  try {
    const { v, expanded, favorites, recent } = JSON.parse(raw ?? "");
    if (v === 1 && strings(expanded) && strings(favorites) && strings(recent)) {
      return {
        // With no favourites (as in every pre-NAV-01d state) the group opens for its first page;
        // a collapse saved while it holds pages is kept (§6).
        expanded: valid(favorites.length ? expanded : ["favorites", ...expanded], [
          "favorites",
          "recent",
          ...groupIds,
        ]),
        favorites: valid(favorites, routes, maxFavorites),
        recent: valid(recent, routes, 5),
      };
    }
  } catch {
    // Unreadable JSON, or a value that is not an object.
  }
  return defaults();
}

export function readNav(): NavState {
  try {
    return decodeNav(localStorage.getItem(navKey));
  } catch {
    return defaults();
  }
}

export function writeNav(state: NavState) {
  try {
    localStorage.setItem(navKey, JSON.stringify({ v: 1, ...state }));
  } catch {
    // The change still applies in memory.
  }
}

/** The nav state shared by the sidebar and the favourite toggle; each visit is recorded as recent. */
export function useNavState(pathname: string) {
  const [nav, setNav] = useState(readNav);
  const save = (next: NavState) => {
    setNav(next);
    writeNav(next);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: record once per route change.
  useEffect(() => {
    const recent = visit(nav.recent, pathname);
    if (recent !== nav.recent) save({ ...nav, recent });
  }, [pathname]);
  return [nav, save] as const;
}

/** Recent pages after opening `pathname`: its menu link first, no repeats, at most five; `/` is not kept. */
export function visit(recent: string[], pathname: string) {
  const to = navOwner(pathname)?.to;
  if (!to || to === "/" || recent[0] === to) return recent;
  return [to, ...toggled(recent, to, false)].slice(0, 5);
}

/** The menu link a page belongs to: the longest `to` it equals or lies under; `/` matches only itself. */
export function navOwner(pathname: string): NavItem | undefined {
  const path = isSnapshotReport(pathname) ? "/reports/trial" : pathname;
  return navLinks()
    .filter(({ to }) => to === path || (to !== "/" && path.startsWith(`${to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
}

/** The id of the titled group holding the page's menu link, if any. */
export function ownerGroup(pathname: string) {
  const owner = navOwner(pathname);
  const group = owner && groups.find(({ links }) => navLinks(links).includes(owner));
  return group && groupId(group);
}
