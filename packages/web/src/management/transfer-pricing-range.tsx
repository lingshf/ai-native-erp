import type {
  TransferPricingClaims,
  TransferPricingFigures,
  TransferPricingInputs,
} from "@erp/core/contracts/transfer-pricing";
import type { Language } from "../ui/labels.ts";
import type { TransferPricingText } from "./transfer-pricing-labels.ts";
import { changeCell, money, twoPlaces } from "./transfer-pricing-wording.ts";

/** What the result blocks are drawn from. */
export type Shown = {
  inputs: TransferPricingInputs;
  result: TransferPricingFigures;
  /** The result's claims, decided once by the page (D1144). */
  claims: TransferPricingClaims;
  language: Language;
  t: TransferPricingText;
};

/** Without a range: the lowest price above the highest, worded unrounded when both round alike. */
function NoRange({ result, language, t }: Shown) {
  const { minimumPrice, maximumPrice } = result.range;
  const figures = {
    minimum: money(minimumPrice, language),
    maximum: money(maximumPrice, language),
  };
  return (
    <p className="transfer-none">
      <span aria-hidden="true">✗ </span>
      {t(minimumPrice === maximumPrice ? "transfer.noRangeRounded" : "transfer.noRange", figures)}
    </p>
  );
}

/**
 * FAMA-27 (D1017): the range in three lines — the seller's lowest price and its basis, the buyer's
 * highest, the company's change — or, without a range, why no price suits both.
 */
export function TransferPricingRange(shown: Shown) {
  const { inputs, result, claims, language, t } = shown;
  const { range } = result;
  const basis = {
    variable: twoPlaces(inputs.variableCost, language),
    opportunity: money(range.opportunityCostPerUnit, language),
  };
  return (
    <section className="card transfer-range" aria-labelledby="transfer-range">
      <h4 id="transfer-range">{t("transfer.range")}</h4>
      <ul className="transfer-lines">
        <li>
          <strong>{t("transfer.minimum", { price: money(range.minimumPrice, language) })}</strong>
          {t("transfer.minimumBasis", basis)}
        </li>
        <li>
          <strong>{t("transfer.maximum", { price: money(range.maximumPrice, language) })}</strong>
          {t("transfer.maximumBasis")}
        </li>
        <li>
          {t("transfer.company", {
            change: changeCell(t, language, range.companyGain, claims.company),
          })}
        </li>
      </ul>
      {!range.exists && <NoRange {...shown} />}
    </section>
  );
}
