import { dimensionCode } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import {
  readSegments,
  type SegmentColumn,
  type SegmentIncome,
} from "../management-accounting/segments.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-06 `segment` (AI epic §2.1, D862): the only keys sent for this scope. The departmental P&L
 * of one dimension in the month: each column's code, name, active flag and three amounts, and the
 * unassigned column. No currency, total, account, document number or counterparty is sent.
 */
export interface SegmentContext {
  readonly scope: "segment";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly dimension: { readonly code: string; readonly name: string };
  readonly columns: readonly SegmentColumn[];
  readonly unassigned: SegmentIncome;
}

export function acceptsSegment({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "segment" &&
    typeof scope.dimension === "string" &&
    dimensionCode.test(scope.dimension)
  );
}

/** Reads every column (unlimited); the registry's row limit turns over 50 into `invalid`. */
export async function readSegmentContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<SegmentContext> {
  if (input.scope.kind !== "segment") throw new TypeError("segment scope expected");
  const segments = await readSegments(repo, {
    company: input.company,
    month: input.month,
    dimension: input.scope.dimension,
  });
  return {
    scope: "segment",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    dimension: segments.dimension,
    columns: segments.columns.map(({ code, name, active, revenue, expense, profit }) => ({
      code,
      name,
      active,
      revenue,
      expense,
      profit,
    })),
    unassigned: segments.unassigned,
  };
}
