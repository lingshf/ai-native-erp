import {
  type FxStatementTranslationFigures,
  fxStatementTranslationFigures,
} from "./fx-statement-translation-calc.ts";
import {
  type FxStatementTranslationFieldIssue,
  type FxStatementTranslationInput,
  fxStatementTranslationFieldIssues,
  fxStatementTranslationUnits,
} from "./fx-statement-translation-fields.ts";

// FAMA-63 (D1251): FA-32's foreign-currency statement translation (CAS 19, article 12). A subpath
// export of its own (D814): the page calculates in the browser and the `fxStatementTranslation`
// interpret scope recomputes on the server with the same code. The field rules are
// fx-statement-translation-fields.ts, the wire schema -schema.ts, the exact calculation -calc.ts
// and the claim gate -claims.ts. There is no whole-set rule.

/** Some field is empty, malformed or out of range. */
export interface FxStatementTranslationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FxStatementTranslationFieldIssue[];
}
export type FxStatementTranslationResult =
  | FxStatementTranslationFigures
  | FxStatementTranslationFieldProblems;

/** FA-32's translated statement and claim; or the field problems. */
export function calculateFxStatementTranslation(
  input: FxStatementTranslationInput,
): FxStatementTranslationResult {
  const issues = fxStatementTranslationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return fxStatementTranslationFigures(fxStatementTranslationUnits(input));
}

export type { FxStatementTranslationFigures } from "./fx-statement-translation-calc.ts";
export {
  type ClaimLanguage,
  type FxStatementTranslationProfitSign,
  fxStatementTranslationClaimText,
  fxStatementTranslationClosingText,
  fxStatementTranslationNetProfitText,
  fxStatementTranslationPrinciple,
  fxStatementTranslationProfitSign,
} from "./fx-statement-translation-claim-text.ts";
export {
  type FxStatementTranslationClaims,
  type FxStatementTranslationDifferenceSign,
  fxStatementTranslationClaimValues,
} from "./fx-statement-translation-claims.ts";
export {
  FX_STATEMENT_TRANSLATION_MAX_TEXT,
  type FxStatementTranslationField,
  type FxStatementTranslationFieldCode,
  type FxStatementTranslationFieldIssue,
  type FxStatementTranslationInput,
  fxStatementTranslationFieldIssue,
  fxStatementTranslationFieldIssues,
  fxStatementTranslationFields,
  fxStatementTranslationFieldText,
  fxStatementTranslationFieldUnits,
  fxStatementTranslationText,
} from "./fx-statement-translation-fields.ts";
