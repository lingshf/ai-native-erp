// FAMA-03 / FAMA-06 (D857, D862): what the management-accounting pages share for their text: a
// page's own keys with `{name}` parameters, falling back to the shared labels, and decimal output.
import { type Language, label } from "../ui/labels.ts";

/** Shared labels these pages show as they are. */
type SharedKey = "master.loading" | "master.retry" | "master.error";
type Params = Readonly<Record<string, string | number>>;
export type PageText<K extends string> = (key: K | SharedKey, params?: Params) => string;

const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));

/** The page's text function: its own keys, else the shared label. */
export function pageText<K extends string>(
  resources: Readonly<Record<Language, Readonly<Record<K, string>>>>,
  language: Language,
): PageText<K> {
  const own = resources[language];
  const isOwn = (key: string): key is K => Object.hasOwn(own, key);
  return (key, params = {}) => (isOwn(key) ? fill(own[key], params) : label(language, key));
}

/** A result decimal grouped by language; the sign and fraction are kept as written. */
export function decimalText(value: string, language: Language): string {
  const negative = value.startsWith("-");
  const [integer = "0", fraction] = (negative ? value.slice(1) : value).split(".");
  const grouped = new Intl.NumberFormat(language).format(BigInt(integer));
  return `${negative ? "−" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}
