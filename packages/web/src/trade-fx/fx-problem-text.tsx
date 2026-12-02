import { Link } from "react-router-dom";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";
import { fxLabel, type TradeFxKey } from "../ui/trade-fx-labels.ts";
import type { FxProblem, FxReason } from "./fx-problem.ts";

// Documents always use the spot rate, so the missing-rate link asks for a spot rate.
const reasonKeys = {
  FX_RATE_MISSING: "tfx.rateMissing",
  FX_RATE_STALE: "tfx.rateStale",
  FX_CURRENCY_UNKNOWN: "tfx.currencyUnknown",
  FX_POLICY_MISSING: "tfx.policyMissing",
  FX_CASH_CURRENCY: "tfx.cashCurrency",
  FX_AMOUNT_ZERO: "tfx.amountZero",
  FX_ITEM_SOURCE_MISSING: "tfx.itemSourceMissing",
  FX_SETTLEMENT_BEFORE_REVALUATION: "tfx.settlementBeforeRevaluation",
} as const satisfies Record<FxReason, TradeFxKey>;

/** `/fx-rates?company=&type=spot&currency=&from=` (the FX-03 address). */
export function spotRateLink(company: string, { currency, date }: FxProblem) {
  return `/fx-rates?${new URLSearchParams({ company, type: "spot", currency, from: date })}`;
}

export function fxProblemText(language: Language, problem: FxProblem): string {
  const type = detailLabel(language, "tinv.fx.spot");
  return fxLabel(language, reasonKeys[problem.reason], {
    currency: problem.currency,
    date: problem.date,
    type: language === "en" ? type.toLowerCase() : type,
  });
}

type FxProblemProps = { language: Language; company: string; problem: FxProblem };

/** One sentence plus, for a missing rate, the link to enter it. */
export function FxProblemText({ language, company, problem }: FxProblemProps) {
  return (
    <p>
      {fxProblemText(language, problem)}
      {problem.reason === "FX_RATE_MISSING" && (
        <>
          {" "}
          <Link to={spotRateLink(company, problem)}>{fxLabel(language, "tfx.enterRate")}</Link>
        </>
      )}
    </p>
  );
}

/** The page-level bar; a corrected rate is a notice (the page previewed again), the rest errors. */
export function FxProblemBar(props: FxProblemProps) {
  const stale = props.problem.reason === "FX_RATE_STALE";
  return (
    <MessageBar tone={stale ? "warning" : "danger"} role="alert">
      <FxProblemText {...props} />
    </MessageBar>
  );
}
