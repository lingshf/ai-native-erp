import { label } from "../ui/index.ts";
import { navAliases } from "./nav-aliases.ts";
import { navLinks } from "./nav-state.ts";
import { labelOf, type NavGroup, type NavItem, navigation } from "./navigation.ts";
import type { ShellKey } from "./shell-text.ts";

/** A menu link and its top-level group's heading (null for the home page). */
export type NavMatch = { item: NavItem; group: NavGroup["heading"] };

/** Case, full-width forms and white space do not matter. */
export const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

// Both languages match whatever the interface language is.
const bothLanguages = (key: ShellKey) => [normalize(label("zh", key)), normalize(label("en", key))];

const candidates = navigation.flatMap(({ heading, links }) =>
  navLinks(links).map((item) => ({
    match: { item, group: heading },
    labels: bothLanguages(labelOf(item)),
    others: [
      ...(heading ? bothLanguages(heading) : []),
      ...(navAliases[item.to] ?? []).map(normalize),
    ],
  })),
);

type Candidate = (typeof candidates)[number];

/** 0: a label starts with the query; 1: a label contains it; 2: only the group or an alias does. */
function rank({ labels, others }: Candidate, query: string) {
  if (labels.some((text) => text.startsWith(query))) return 0;
  if (labels.some((text) => text.includes(query))) return 1;
  return others.some((text) => text.includes(query)) ? 2 : undefined;
}

/** NAV-01c (D1199 §5): the links matching the query, best first, then in menu order. */
export function matchNav(query: string): NavMatch[] {
  const wanted = normalize(query);
  if (!wanted) return [];
  return candidates
    .map((candidate) => ({ candidate, rank: rank(candidate, wanted) }))
    .filter((ranked): ranked is { candidate: Candidate; rank: number } => ranked.rank !== undefined)
    .sort((a, b) => a.rank - b.rank)
    .map(({ candidate }) => candidate.match);
}
