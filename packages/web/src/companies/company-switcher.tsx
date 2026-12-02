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

/** FAMA-02c (D858): what the app bar and pages say for a `?company=` that names no company. */
export const missingCompany = (language: Language, code: string) =>
  language === "zh" ? `找不到公司 ${code}` : `Company ${code} not found`;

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
