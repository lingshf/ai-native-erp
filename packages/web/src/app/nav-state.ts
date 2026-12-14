import { type NavGroup, type NavItem, navigation } from "./navigation.ts";

/** The sidebar's remembered state (NAV-01, D1199 §3); a convenience, so failures stay silent. */
export type NavState = { expanded: string[]; favorites: string[]; recent: string[] };

export const navKey = "erp.workspace.nav.v1";

/** The links under the given entries, in menu order. */
export const navLinks = (entries: readonly (NavItem | NavGroup)[] = navigation): NavItem[] =>
  entries.flatMap((entry) => ("to" in entry ? [entry] : navLinks(entry.links)));

/** A titled top-level group's id is its heading key without "shell.nav.", e.g. "setup". */
const groups = navigation.filter((group) => group.heading);
export const groupId = ({ heading }: NavGroup) => heading?.slice(10) ?? "";
const groupIds = groups.map(groupId);
const routes = navLinks().map(({ to }) => to);

// The four everyday groups start expanded; topics, management and setup start collapsed.
const defaults = (): NavState => ({ expanded: groupIds.slice(0, 4), favorites: [], recent: [] });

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
        expanded: valid(expanded, groupIds),
        favorites: valid(favorites, routes, 20),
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

/** The menu link a page belongs to: the longest `to` it equals or lies under; `/` matches only itself. */
export function navOwner(pathname: string): NavItem | undefined {
  const path =
    pathname === "/reports" || pathname.startsWith("/reports/") ? "/reports/trial" : pathname;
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
