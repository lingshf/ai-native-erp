import {
  type SaleLeasebackFigures,
  type SaleLeasebackInput,
  type SaleLeasebackSaleFigures,
  saleLeasebackFieldText,
} from "@erp/core/contracts/sale-leaseback";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SaleLeasebackKey, SaleLeasebackText } from "./sale-leaseback-labels.ts";

type Shown = {
  result: SaleLeasebackFigures;
  input: SaleLeasebackInput;
  language: Language;
  t: SaleLeasebackText;
};

/** One journal line: the account and its debit or credit (an empty cell is ""). */
type Line = readonly [account: SaleLeasebackKey, debit: string, credit: string];

/** A sale's entry; the long-term payable only when the price is above fair value. */
function saleLines(result: SaleLeasebackSaleFigures, price: string, carrying: string) {
  const lines: Line[] = [
    ["slb.account.cash", price, ""],
    ["slb.account.rightOfUseAsset", result.rightOfUseAsset, ""],
    ["slb.account.fixedAsset", "", carrying],
    ["slb.account.leaseLiability", "", result.leaseLiability],
  ];
  if (result.claims.pricing === "aboveFair")
    lines.push(["slb.account.extraFinancing", "", result.extraFinancing]);
  lines.push(["slb.account.disposalGain", "", result.recognisedGain]);
  return lines;
}

/** The entry's lines in the sample's order, then the total in both columns. */
function lines({ result, input }: Shown): readonly Line[] {
  const price = saleLeasebackFieldText("price", input.price);
  const body =
    result.transfer === "sale"
      ? saleLines(result, price, saleLeasebackFieldText("carryingAmount", input.carryingAmount))
      : [
          ["slb.account.cash", price, ""] as const,
          ["slb.account.financialLiability", "", result.financialLiability] as const,
        ];
  return [...body, ["slb.account.total", result.entryTotal, result.entryTotal]];
}

/**
 * FAMA-88 (D1336): the journal entry (account, debit, credit), a preview only: nothing is posted.
 * Every amount stays on one line (rule 28).
 */
export function SaleLeasebackJournal(shown: Shown) {
  const { language, t } = shown;
  const amount = (value: string) => (value ? decimalText(value, language) : "");
  return (
    <>
      <h4>{t("slb.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid slb-table slb-journal" aria-label={t("slb.journal")}>
          <thead>
            <tr>
              <th scope="col">{t("slb.account")}</th>
              <th scope="col" className="num">
                {t("slb.debit")}
              </th>
              <th scope="col" className="num">
                {t("slb.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines(shown).map(([account, debit, credit]) => (
              <tr key={account}>
                <th scope="row">{t(account)}</th>
                <td className="num">{amount(debit)}</td>
                <td className="num">{amount(credit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
