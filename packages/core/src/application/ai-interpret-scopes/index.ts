import { DomainError, checkedCode, checkedTeachingMonth, type TrialStage } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { readStatementsContext, type StatementsContext } from "./statements.ts";

export type { StatementsContext } from "./statements.ts";
/** AI-04 (D836): one member per scope kind; later slices (AI-05/06, FAMA) add one file each. */
export type AiInterpretScope = { readonly kind: "statements"; readonly stage: TrialStage };
export interface AiInterpretRequest {
  readonly company: string;
  readonly month: string;
  readonly scope: AiInterpretScope;
  readonly question?: string | undefined;
  readonly teaching: boolean;
  readonly language: "zh" | "en";
}
export type AiInterpretContext = StatementsContext;

interface ScopeEntry {
  read(repo: MasterDataRepository, input: AiInterpretRequest): Promise<AiInterpretContext>;
  /** The rows counted against the §2.1 row limit. */
  rows(context: AiInterpretContext): number;
  readonly maxRows: number;
}
/** The registry of read-only context builders, keyed by `scope.kind`. */
const interpretScopes: Record<AiInterpretScope["kind"], ScopeEntry> = {
  statements: {
    read: readStatementsContext,
    rows: (context) => context.groups.length,
    maxRows: 30,
  },
};
const stages: readonly string[] = ["unadjusted", "adjusted", "postClosing"];

export function checkedInterpretRequest(input: AiInterpretRequest): ScopeEntry {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  const scope = Object.hasOwn(interpretScopes, input.scope?.kind)
    ? interpretScopes[input.scope.kind]
    : undefined;
  if (
    !scope ||
    !stages.includes(input.scope.stage) ||
    typeof input.teaching !== "boolean" ||
    !["zh", "en"].includes(input.language) ||
    (input.question !== undefined &&
      (typeof input.question !== "string" || input.question.length > 500))
  )
    throw new DomainError("INVALID_INPUT");
  return scope;
}

export function readInterpretContext(repo: MasterDataRepository, input: AiInterpretRequest) {
  return checkedInterpretRequest(input).read(repo, input);
}
