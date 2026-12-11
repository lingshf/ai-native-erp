import type {
  InvestmentCenterFigures,
  InvestmentCenterInputs,
} from "@erp/core/contracts/investment-center";
import type { Language } from "../ui/labels.ts";
import type { InvestmentCenterText } from "./investment-center-labels.ts";
import { decimalText } from "./page-text.ts";

/** What the result and the decisions are drawn from. */
export type Shown = {
  inputs: InvestmentCenterInputs;
  result: InvestmentCenterFigures;
  projectBreaksEven: boolean;
  language: Language;
  t: InvestmentCenterText;
};

/** An input as typed ("15") or a result ("15.00"), always shown with two places and grouped. */
function twoPlaces(value: string, language: Language) {
  const [integer = "0", fraction = ""] = value.split(".");
  return decimalText(`${integer}.${fraction.padEnd(2, "0")}`, language);
}

export const formats = (language: Language, t: InvestmentCenterText) => ({
  money: (value: string) => twoPlaces(value, language),
  percent: (value: string) => t("center.percent", { value: twoPlaces(value, language) }),
  times: (value: string) => t("center.times", { value: twoPlaces(value, language) }),
  /** A change: "+" when it rises, "−" when it falls, bare when 0.00 (D1007's table). */
  signed: (value: string) =>
    `${/^[1-9]|^0\.(?!00$)/u.test(value) ? "+" : ""}${twoPlaces(value, language)}`,
});
