import type { Language } from "../ui/index.ts";

type Choice = { code: string; name: string; sandbox?: boolean };

const sandboxGroup = { zh: "演示与练习", en: "Demo and practice" } as const;

/** FAMA-02c (D842): a page without `?company=` opens on the first non-sandbox company. */
export const firstCompany = <C extends Choice>(rows: readonly C[]): C | undefined =>
  rows.find((row) => !row.sandbox) ?? rows[0];

/**
 * FAMA-02c (D842, D858): the open company. Without `?company=` it is the first real company; a
 * `?company=` that names no listed company is never used (no fallback), so every consumer agrees.
 */
export const activeCompany = <C extends Choice>(rows: readonly C[], asked: string | null) =>
  asked === null ? firstCompany(rows) : rows.find((row) => row.code === asked);

/**
 * COMPANY-SWITCHER-01 (D966): where `?company=` stands on the company pages read so far. Without
 * one, or once a loaded page has it, `found`; while a read runs or before the first page, `loading`;
 * not found yet with a page left (also after that page failed) or after a failed read, `unlisted`;
 * `missing` only once every page has been read successfully.
 */
export type CompanyLookup = "found" | "loading" | "unlisted" | "missing";

type CompanyList = {
  data?: { pages: readonly { items: readonly Pick<Choice, "code">[] }[] };
  isFetching: boolean;
  isSuccess: boolean;
  hasNextPage: boolean;
};

export function lookupCompany(list: CompanyList, asked: string | null): CompanyLookup {
  const listed = list.data?.pages.some(({ items }) => items.some(({ code }) => code === asked));
  if (asked === null || listed) return "found";
  if (list.isFetching || !list.data) return "loading";
  return list.hasNextPage || !list.isSuccess ? "unlisted" : "missing";
}

/** D858, D966: the one source of both sentences; the companies page's `tb.*` labels reuse it. */
export const companyWords = {
  zh: { unlisted: "公司 {code} 不在已加载的页中", missing: "找不到公司 {code}" },
  en: {
    unlisted: "Company {code} is not on the loaded pages",
    missing: "Company {code} not found",
  },
} as const;

const sentence = (kind: "unlisted" | "missing") => (language: Language, code: string) =>
  companyWords[language][kind].replace("{code}", code);
/** A `?company=` that no page read so far has, while another page may still have it. */
export const unlistedCompany = sentence("unlisted");
/** FAMA-02c (D858): a `?company=` that no page has. */
export const missingCompany = sentence("missing");

const option = (row: Choice) => (
  <option key={row.code} value={row.code}>
    {row.code} · {row.name}
  </option>
);

/**
 * FAMA-02c (D842): the one company select of the app bar and of every page. Sandbox companies sit
 * in their own "Demo and practice" group after the real ones; the caller decides what a change does.
 */
export function CompanySwitcher({
  id,
  label,
  language,
  companies,
  value,
  onChange,
  disabled,
  placeholder,
  className = "field",
}: {
  id: string;
  label: string;
  language: Language;
  companies: readonly Choice[];
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
  /** Shown, disabled, while `value` names no listed company (default "—", never another company). */
  placeholder?: string;
  className?: string;
}) {
  const sandboxes = companies.filter((row) => row.sandbox);
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {value === "" && (
          <option value="" disabled>
            {placeholder ?? "—"}
          </option>
        )}
        {companies.filter((row) => !row.sandbox).map(option)}
        {sandboxes.length > 0 && (
          <optgroup label={sandboxGroup[language]}>{sandboxes.map(option)}</optgroup>
        )}
      </select>
    </div>
  );
}
