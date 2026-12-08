// REFAC-47 (D1066): a lazy route's own text, kept out of the entry chunk, falling back to the
// shared labels for every other key. See design/tasks/REFAC-47-first-screen-label-split.md.
import { type LabelKey, type Language, label } from "./labels.ts";

/** Shared labels a route shows without parameters. */
export type SharedLabelKey = Exclude<LabelKey, "shell.httpError">;
export type RouteTextKey<K extends string> = K | SharedLabelKey;
export type RouteText<K extends string> = (key: RouteTextKey<K>) => string;
export type RouteTextResources<K extends string> = Readonly<
  Record<Language, Readonly<Record<K, string>>>
>;

/** The route's text function: its own keys first, else the shared label. */
export function routeText<K extends string>(
  resources: RouteTextResources<K>,
  language: Language,
): RouteText<K> {
  const own = resources[language];
  const isOwn = (key: string): key is K => Object.hasOwn(own, key);
  return (key) => (isOwn(key) ? own[key] : label(language, key));
}
