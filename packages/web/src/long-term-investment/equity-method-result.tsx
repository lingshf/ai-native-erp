import {
  type EquityMethodAcquisition,
  type EquityMethodFigures,
  equityMethodClaims,
  hundredths,
  money,
} from "@erp/core/contracts/equity-method";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import { JournalPreview } from "./equity-method-journal.tsx";
import type { EquityMethodText } from "./equity-method-labels.ts";

export type Shown = { language: Language; t: EquityMethodText };

/** The comparison of cost and share in words and an icon, never colour alone. */
const effectIcon = { bargain: "▲", implicit: "◆", none: "＝" } as const;

/** S, its comparison with the cost and the initial carrying amount, from the acquisition alone. */
export function InitialMeasurement({
  cost,
  acquisition,
  language,
  t,
}: Shown & { cost: string; acquisition: EquityMethodAcquisition }) {
  const amount = (value: string) => decimalText(value, language);
  const { goodwillEffect: effect, shareOfFairValue: share } = acquisition;
  const difference = effect === "bargain" ? acquisition.bargainGain : acquisition.implicitGoodwill;
  return (
    <section className="card equity-method-stack" aria-labelledby="equity-method-initial">
      <h4 id="equity-method-initial">{t("equityMethod.initial")}</h4>
      <dl className="equity-method-summary">
        <dt>{t("equityMethod.share")}</dt>
        <dd className="num">{amount(share)}</dd>
        <dt>{t("equityMethod.compare", { cost: amount(cost), share: amount(share) })}</dt>
        <dd className="equity-method-flag">
          <span aria-hidden="true">{effectIcon[effect]} </span>
          {t(`equityMethod.effect.${effect}`, { amount: amount(difference) })}
        </dd>
        <dt>{t("equityMethod.initialCarrying")}</dt>
        <dd className="num">{amount(acquisition.initialCarrying)}</dd>
      </dl>
    </section>
  );
}

type RollRow = readonly [key: "initial" | "oci" | "dividends" | "netIncome", share: string];

/** Initial → OCI → dividends → profit or loss, each with the carrying amount after it. */
function RollForward({ result, language, t }: Shown & { result: EquityMethodFigures }) {
  const amount = (value: string) => decimalText(value, language);
  const afterOci = money(hundredths(result.initialCarrying) + hundredths(result.ociShare));
  const rows: readonly (readonly [...RollRow, carrying: string])[] = [
    ["initial", "", result.initialCarrying],
    ["oci", result.ociShare, afterOci],
    ["dividends", money(-hundredths(result.dividendShare)), result.carryingBeforeIncome],
    ["netIncome", result.recognizedIncome, result.endingCarrying],
  ];
  const excess = equityMethodClaims(result).lossUnrecognized;
  return (
    <div className="card grid-wrap scroll-hint equity-method-roll">
      <table className="grid equity-method-table">
        <caption>{t("equityMethod.rollTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("equityMethod.column.step")}</th>
            <th scope="col" className="num">
              {t("equityMethod.column.share")}
            </th>
            <th scope="col" className="num">
              {t("equityMethod.column.carrying")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, share, carrying]) => (
            <tr key={key}>
              <th scope="row">{t(`equityMethod.roll.${key}`)}</th>
              <td className="num">
                {share && amount(share)}
                {key === "netIncome" && excess && (
                  <span className="equity-method-flag">
                    <span aria-hidden="true">⚑ </span>
                    {t("equityMethod.memorandum", { amount: amount(result.unrecognizedLoss) })}
                  </span>
                )}
              </td>
              <td className="num">{amount(carrying)}</td>
            </tr>
          ))}
          <tr className="equity-method-total">
            <th scope="row">{t("equityMethod.roll.ending")}</th>
            <td className="num" />
            <td className="num">{amount(result.endingCarrying)}</td>
          </tr>
        </tbody>
      </table>
      {excess && (
        <p className="equity-method-note" role="status">
          {t("equityMethod.excessLoss", {
            share: amount(result.incomeShare),
            amount: amount(result.unrecognizedLoss),
          })}
        </p>
      )}
    </div>
  );
}

const components = ["cost", "incomeAdjustment", "oci"] as const;

/** The ending carrying amount's three components, adding up to it. */
function Components({ result, language, t }: Shown & { result: EquityMethodFigures }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid equity-method-table">
        <caption>{t("equityMethod.componentsTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("equityMethod.column.account")}</th>
            <th scope="col" className="num">
              {t("equityMethod.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {components.map((key) => (
            <tr key={key}>
              <th scope="row">{t(`equityMethod.component.${key}`)}</th>
              <td className="num">{decimalText(result.components[key], language)}</td>
            </tr>
          ))}
          <tr className="equity-method-total">
            <th scope="row">{t("equityMethod.roll.ending")}</th>
            <td className="num">{decimalText(result.endingCarrying, language)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The year's profit impact and, for contrast only, the cost method's carrying amount and income. */
function ProfitAndCostMethod({ result, language, t }: Shown & { result: EquityMethodFigures }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <>
      <dl className="equity-method-summary">
        <dt>{t("equityMethod.profitImpact")}</dt>
        <dd className="num">{amount(result.profitImpact)}</dd>
      </dl>
      <section className="card equity-method-stack" aria-labelledby="equity-method-cost-method">
        <h4 id="equity-method-cost-method">{t("equityMethod.costMethod")}</h4>
        <dl className="equity-method-summary">
          <dt>{t("equityMethod.costMethodCarrying")}</dt>
          <dd className="num">{amount(result.costMethod.carrying)}</dd>
          <dt>{t("equityMethod.costMethodIncome")}</dt>
          <dd className="num">{amount(result.costMethod.investmentIncome)}</dd>
        </dl>
        <p className="equity-method-note">{t("equityMethod.costMethodNote")}</p>
      </section>
    </>
  );
}

const principles = ["Influence", "Dividends", "ExcessLoss"] as const;

/**
 * FAMA-30 (D1042): after the initial measurement, the roll-forward, the components, the profit
 * impact, the cost-method contrast and the journal preview; teaching mode adds the principles.
 */
export function EquityMethodResult({
  result,
  teaching,
  ...shown
}: Shown & { result: EquityMethodFigures; teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <RollForward result={result} {...shown} />
      <Components result={result} {...shown} />
      <ProfitAndCostMethod result={result} {...shown} />
      <JournalPreview entries={result.entries} {...shown} />
      {teaching && (
        <section className="card equity-method-stack" aria-labelledby="equity-method-principles">
          <h4 id="equity-method-principles">{t("equityMethod.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`equityMethod.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
