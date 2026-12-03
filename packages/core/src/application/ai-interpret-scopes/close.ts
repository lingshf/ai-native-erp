import type { CloseChecklistKey } from "@erp/core/domain";
import { readCloseChecklist, type CloseChecklist } from "../close-checklist.ts";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * AI-09 `close` (AI epic §2.1, D867): the only keys sent for this scope. The month's period status
 * and its close checklist as keys, counts and the earliest blocking prior month — never a link,
 * a journal or a queue event. Links come only from the deterministic checklist on the page.
 */
export interface CloseContext {
  readonly scope: "close";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly status: CloseChecklist["status"];
  readonly checklist: readonly {
    readonly key: CloseChecklistKey;
    readonly count: number;
    readonly earliestPrior?: string;
  }[];
}

export async function readCloseContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<CloseContext> {
  const { status, items } = await readCloseChecklist(repo, input.company, input.month);
  return {
    scope: "close",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    status,
    checklist: items.map(({ href: _href, ...entry }) => entry),
  };
}
