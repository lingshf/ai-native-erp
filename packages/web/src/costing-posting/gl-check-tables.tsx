import type {
  ActivityGlCheck,
  ActivityGlCheckPool,
  ProcessGlCheck,
} from "@erp/core/contracts/costing-posting";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CostingKey, CostingText } from "./costing-labels.ts";

// GL-COST-04 §3, §5 (D1078): the general ledger check under a process or activity costing
// summary. A signed amount shows as "Dr" / "Cr" text, never by colour alone; the check only
// explains and never changes whether the preview can be posted.

export type GlCheckShown = { teaching: boolean; language: Language; t: CostingText };
export const isZero = (value: string) => /^-?0\.00$/u.test(value);

/**
 * "Dr 12,000.00", "Cr 300.00" or "0.00". Amounts are debit positive, except `allocated`, which
 * §1 defines as the pool's credits less its debits (`creditPositive`).
 */
function signedText(
  value: string,
  { language, t }: Omit<GlCheckShown, "teaching">,
  creditPositive = false,
) {
  if (isZero(value)) return decimalText("0.00", language);
  const negative = value.startsWith("-");
  const amount = decimalText(negative ? value.slice(1) : value, language);
  const credit = negative !== creditPositive;
  return t(credit ? "costing.glCheck.credit" : "costing.glCheck.debit", { amount });
}

function CheckTable({
  caption,
  heads,
  rows,
  reasons,
  teaching,
  t,
}: Pick<GlCheckShown, "teaching" | "t"> & {
  caption: string;
  heads: readonly string[];
  rows: readonly (readonly string[])[];
  reasons: readonly string[];
}) {
  return (
    <div className="costing-gl-check">
      {teaching && <p>{t("costing.glCheck.teaching")}</p>}
      {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: Named scroll regions must stay keyboard-focusable. */}
      <div className="grid-wrap" role="region" aria-label={caption} tabIndex={0}>
        <table className="grid">
          <caption>{caption}</caption>
          <thead>
            <tr>
              {heads.map((head) => (
                <th key={head} scope="col">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([head = "", ...cells]) => (
              <tr key={head}>
                <th scope="row">{head}</th>
                {cells.map((cell, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its column.
                  <td key={index} className="num">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reasons.map((reason) => (
        <p key={reason}>{reason}</p>
      ))}
    </div>
  );
}

/**
 * Work in process: the ledger against the costing figures, at the opening and after posting.
 * Job costing (GL-COST-05 §2, `job`) words the two notes its own way.
 */
export function ProcessGlCheckTable({
  check,
  job = false,
  ...shown
}: GlCheckShown & { check: ProcessGlCheck; job?: boolean }) {
  const { t } = shown;
  const signed = (value: string) => signedText(value, shown);
  const difference = (value: string) =>
    isZero(value) ? `${signed(value)} · ${t("costing.glCheck.agrees")}` : signed(value);
  const row = (key: "opening" | "afterPosting") => {
    const { ledger, costing, difference: delta } = check[key];
    return [t(`costing.glCheck.${key}`), signed(ledger), signed(costing), difference(delta)];
  };
  const { opening, afterPosting } = check;
  const reasons = [
    !isZero(opening.difference) &&
      t(job ? "costing.glCheck.jobOpeningReason" : "costing.glCheck.openingReason"),
    afterPosting.difference !== opening.difference &&
      t(job ? "costing.glCheck.jobOtherEntries" : "costing.glCheck.otherEntries"),
  ].filter((reason): reason is string => Boolean(reason));
  const heads = ["item", "ledger", "costing", "difference"] as const;
  return (
    <CheckTable
      caption={t("costing.glCheck.process", { account: check.account })}
      heads={heads.map((head) => t(`costing.glCheck.${head}`))}
      rows={[row("opening"), row("afterPosting")]}
      reasons={reasons}
      {...shown}
    />
  );
}

/** The caption, third column and notes of an account table; job costing (GL-COST-05) has its own. */
export type AccountTableWords = {
  caption: "activity" | "transfers";
  allocated: "allocated" | "transferred";
  reasons: (accounts: readonly ActivityGlCheckPool[]) => CostingKey[];
};
const poolWords: AccountTableWords = {
  caption: "activity",
  allocated: "allocated",
  reasons: (pools) =>
    pools.some((pool) => !isZero(pool.remaining)) ? ["costing.glCheck.poolReason"] : [],
};

/** Each distinct cost pool account: its balance before posting, this allocation and the rest. */
export function ActivityGlCheckTable({
  check,
  words = poolWords,
  ...shown
}: GlCheckShown & { check: ActivityGlCheck; words?: AccountTableWords }) {
  const { t } = shown;
  const signed = (value: string) => signedText(value, shown);
  const remaining = (value: string) =>
    isZero(value) ? `${signed(value)} · ${t("costing.glCheck.netsToZero")}` : signed(value);
  const rows = check.pools.map((pool) => [
    pool.account,
    signed(pool.monthBalance),
    signedText(pool.allocated, shown, true),
    remaining(pool.remaining),
  ]);
  const heads = ["account", "monthBalance", words.allocated, "remaining"] as const;
  return (
    <CheckTable
      caption={t(`costing.glCheck.${words.caption}`)}
      heads={heads.map((head) => t(`costing.glCheck.${head}`))}
      rows={rows}
      reasons={words.reasons(check.pools).map((key) => t(key))}
      {...shown}
    />
  );
}
