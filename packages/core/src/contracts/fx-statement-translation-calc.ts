import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type FxStatementTranslationClaims,
  fxStatementTranslationClaims,
} from "./fx-statement-translation-claims.ts";
import type { FxStatementTranslationUnits } from "./fx-statement-translation-fields.ts";

// FAMA-63 (D1251 ③): FA-32's exact calculation (CAS 19, article 12). Amounts are whole cents and
// rates whole ten-thousandths, all BigInt: a product reaches about 1.0e17, above 2^53. Each of the
// four translated lines is rounded once to the cent, half away from zero; the other
// comprehensive income is what balances the translated statement, so it balances to the cent.

/** Every translated figure in yuan, the foreign-currency comparison and the claim. */
export interface FxStatementTranslationFigures {
  readonly status: "calculated";
  readonly assets: string;
  readonly liabilities: string;
  readonly paidInCapital: string;
  readonly netProfit: string;
  readonly closingRetainedEarnings: string;
  /** The closing other comprehensive income (translation difference), the balancing figure. */
  readonly closingTranslationDifference: string;
  /** This year's translation difference: the closing balance less the opening one. */
  readonly translationDifference: string;
  /** Owners' equity in yuan, equal to assets less liabilities. */
  readonly equity: string;
  /** Foreign-currency retained earnings, A − L − K, shown for comparison only. */
  readonly foreignRetainedEarnings: string;
  /** Foreign-currency owners' equity, A − L. */
  readonly foreignEquity: string;
  readonly claims: FxStatementTranslationClaims;
}

const RATE_SCALE = 10_000n;
const yuan = (cents: bigint) => fixed(cents, 2);

/** One line translated: cents × rate, rounded once to the cent, half away from zero. */
export const translated = (cents: bigint, rate: bigint) => roundedUnits(cents * rate, RATE_SCALE);

/** The translated statement in exact cents. */
export function translatedStatement(units: FxStatementTranslationUnits) {
  const assets = translated(units.totalAssets, units.closingRate);
  const liabilities = translated(units.totalLiabilities, units.closingRate);
  const paidInCapital = translated(units.paidInCapital, units.capitalRate);
  const netProfit = translated(units.netProfit, units.averageRate);
  const closingRetainedEarnings = units.openingRetainedEarnings + netProfit;
  const closingTranslationDifference =
    assets - liabilities - paidInCapital - closingRetainedEarnings;
  return {
    assets,
    liabilities,
    paidInCapital,
    netProfit,
    closingRetainedEarnings,
    closingTranslationDifference,
    translationDifference: closingTranslationDifference - units.openingTranslationDifference,
  };
}

/** FA-32's figures and claim from a valid input. */
export function fxStatementTranslationFigures(
  units: FxStatementTranslationUnits,
): FxStatementTranslationFigures {
  const statement = translatedStatement(units);
  const foreignEquity = units.totalAssets - units.totalLiabilities;
  return {
    status: "calculated",
    assets: yuan(statement.assets),
    liabilities: yuan(statement.liabilities),
    paidInCapital: yuan(statement.paidInCapital),
    netProfit: yuan(statement.netProfit),
    closingRetainedEarnings: yuan(statement.closingRetainedEarnings),
    closingTranslationDifference: yuan(statement.closingTranslationDifference),
    translationDifference: yuan(statement.translationDifference),
    equity: yuan(statement.assets - statement.liabilities),
    foreignRetainedEarnings: yuan(foreignEquity - units.paidInCapital),
    foreignEquity: yuan(foreignEquity),
    claims: fxStatementTranslationClaims(statement),
  };
}
