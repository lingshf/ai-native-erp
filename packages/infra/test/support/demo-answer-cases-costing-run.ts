import type { CostingPostingContext, CostingRunContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import {
  activityCostingPostingContexts,
  costingPostingContexts,
  processCostingPostingContexts,
} from "./demo-answer-cases-costing-posting.ts";

// AI-22 (D1067, D990): the `costingRun` demo contexts — the costingPosting samples recorded, and
// each source type's widest context reversed, the longer note on the longest preview answers.
export function recordedRun(preview: CostingPostingContext, reversed: boolean): CostingRunContext {
  if ("refused" in preview) throw new TypeError("a recorded run is never refused");
  return { ...preview, scope: "costingRun", reversed };
}

const samples = {
  ma15: costingPostingContexts.ma15,
  ma8: processCostingPostingContexts.ma8,
  ma7: activityCostingPostingContexts.ma7,
};
const widest = {
  widest: costingPostingContexts.widest,
  processWidest: processCostingPostingContexts.processWidest,
  activityWidest: activityCostingPostingContexts.activityWidest,
};

export const costingRunAnswerCases: readonly AnswerCase[] = [
  ...Object.entries(samples).map(([name, preview]) => ({
    name: `AI-22 ${name} recorded`,
    context: recordedRun(preview, false),
  })),
  ...Object.entries(widest).map(([name, preview]) => ({
    name: `AI-22 ${name} reversed`,
    context: recordedRun(preview, true),
  })),
];
