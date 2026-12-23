import {
  type SaleLeasebackFigures,
  type SaleLeasebackInput,
  type SaleLeasebackRuleCode,
  type SaleLeasebackSaleFigures,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
} from "@erp/core/contracts/sale-leaseback";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { SaleLeasebackJournal } from "./sale-leaseback-journal.tsx";
import type { SaleLeasebackKey, SaleLeasebackText } from "./sale-leaseback-labels.ts";

type Shown = {
  result: SaleLeasebackFigures;
  input: SaleLeasebackInput;
  language: Language;
  t: SaleLeasebackText;
};

type Row = readonly [label: SaleLeasebackKey, value: string];

/** The six fixed scope notes (口径), in the spec's order, shown under the claims. */
const scopeNotes = [
  "slb.scope.transfer",
  "slb.scope.notSale",
  "slb.scope.sale",
  "slb.scope.rounding",
  "slb.scope.initialOnly",
  "slb.scope.left",
] as const satisfies readonly SaleLeasebackKey[];

/** The sale note's six parts (Backlog 44): L, the off-market price, M, the right-of-use asset,
 * the gain and the lease liability. */
const saleNoteParts = [
  "slb.scope.sale.presentValue",
  "slb.scope.sale.offMarket",
  "slb.scope.sale.marketValue",
  "slb.scope.sale.rightOfUse",
  "slb.scope.sale.gain",
  "slb.scope.sale.leaseLiability",
] as const satisfies readonly SaleLeasebackKey[];

/** The off-market row: less the extra financing above fair value, add the prepaid rent below. */
function offMarketRows(result: SaleLeasebackSaleFigures): readonly Row[] {
  const { pricing } = result.claims;
  if (pricing === "aboveFair") return [["slb.row.lessExtraFinancing", result.offMarketAmount]];
  if (pricing === "belowFair") return [["slb.row.addPrepaidRent", result.offMarketAmount]];
  return [];
}

/** A sale's two amount tables, in the sample tables' order; inputs normalised to the cent. */
function saleTables(
  result: SaleLeasebackSaleFigures,
  typed: (field: "carryingAmount" | "fairValue") => string,
) {
  const leasebackValue: readonly Row[] = [
    ["slb.row.annuityFactor", result.annuityFactor],
    ["slb.row.presentValue", result.presentValue],
    ...offMarketRows(result),
    ["slb.row.marketValue", result.marketValue],
  ];
  const rightOfUse: readonly Row[] = [
    ["slb.row.carryingAmount", typed("carryingAmount")],
    ["slb.row.rightOfUseAsset", result.rightOfUseAsset],
    ["slb.row.fairValue", typed("fairValue")],
    ["slb.row.lessCarryingAmount", typed("carryingAmount")],
    ["slb.row.totalGain", result.totalGain],
    ["slb.row.recognisedGain", result.recognisedGain],
    ["slb.row.retainedGain", result.retainedGain],
  ];
  return [
    ["slb.leasebackValue", leasebackValue],
    ["slb.rightOfUse", rightOfUse],
  ] as const;
}

type TableProps = {
  title: SaleLeasebackKey;
  rows: readonly Row[];
  language: Language;
  t: SaleLeasebackText;
};

/** One titled table (item, amount); every amount stays on one line (rule 28). */
function AmountTable({ title, rows, language, t }: TableProps) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid slb-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("slb.item")}</th>
              <th scope="col" className="num">
                {t("slb.amount")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{t(label)}</th>
                <td className="num">{decimalText(value, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The amount tables: a sale's two, or the asset kept without a sale under its note line. */
function Tables({ result, input, language, t }: Shown) {
  const typed = (field: "carryingAmount" | "fairValue" | "price") =>
    saleLeasebackFieldText(field, input[field]);
  if (result.transfer === "notSale") {
    const kept: readonly Row[] = [
      ["slb.row.assetKept", typed("carryingAmount")],
      ["slb.row.financialLiability", result.financialLiability],
    ];
    return (
      <>
        <p className="slb-note">{t("slb.notSaleNote")}</p>
        <AmountTable title="slb.assetKept" rows={kept} language={language} t={t} />
      </>
    );
  }
  return saleTables(result, typed).map(([title, rows]) => (
    <AmountTable key={title} title={title} rows={rows} language={language} t={t} />
  ));
}

/**
 * FAMA-88 (D1336): a sale's leaseback value and right-of-use asset with the gain, or the asset
 * kept without a sale; the journal; then the two claims and the six fixed scope notes. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function SaleLeasebackResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const sale = result.transfer === "sale" ? result : undefined;
  const figures = saleLeasebackClaimFigures(
    {
      ...sale,
      carryingAmount: saleLeasebackFieldText("carryingAmount", input.carryingAmount),
      price: saleLeasebackFieldText("price", input.price),
    },
    (value) => decimalText(value, language),
  );
  return (
    <div className="slb-results-body">
      <Tables {...shown} />
      <SaleLeasebackJournal {...shown} />
      {saleLeasebackClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="slb-claim">
          {sentence}
        </p>
      ))}
      <div className="slb-note">
        <p>{t("slb.scope")}</p>
        <ol className="slb-scope">
          {scopeNotes.map((key) => (
            <li key={key}>
              {t(key)}
              {key === "slb.scope.sale" && (
                <ul className="slb-scope-parts">
                  {saleNoteParts.map((part) => (
                    <li key={part}>{t(part)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1336 ③: the broken whole-set rule, shown instead of the result. */
export function SaleLeasebackRules({
  rules,
  t,
}: {
  rules: readonly SaleLeasebackRuleCode[];
  t: SaleLeasebackText;
}) {
  return (
    <ul className="slb-rules">
      {rules.map((code) => (
        <li key={code}>{t(`slb.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
