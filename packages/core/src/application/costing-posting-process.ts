import { formatMinor } from "@erp/core/domain";
import type {
  CostingPostingIssue,
  ProcessCostingMethod,
  ProcessCostingRole,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import { hundredths } from "@erp/core/contracts/job-costing";
import {
  calculateProcessCosting,
  type ProcessCostingFigures,
  type ProcessCostingInputs,
} from "@erp/core/contracts/process-costing";
import { type CostingLinesResult, postableLines } from "./costing-posting-lines.ts";

// GL-COST-02 §2 (D1057): the one rule turning an MA-8 result into journal lines, in cents. With T
// the total cost, C the chosen method's completed cost and O the opening work in process, the
// journal leaves P = T − C in work in process and posts its net change N = P − O, so it balances
// whatever the rounding; R = P − E against the shown ending work in process E is displayed only.

/** The chosen method's shown completed and ending work in process, or why it does not apply. */
function methodTotals(
  figures: ProcessCostingFigures,
  method: ProcessCostingMethod,
):
  | { readonly completed: string; readonly endingWip: string }
  | { readonly issue: CostingPostingIssue } {
  const shown = method === "weightedAverage" ? figures.weightedAverage : figures.fifo;
  if ("reason" in shown)
    return { issue: { path: "method", code: "method_not_applicable", reason: shown.reason } };
  return { completed: shown.completed.total, endingWip: shown.endingWip.total };
}

const money = (minor: bigint) => formatMinor(Number(minor), 2);

export interface ProcessPosting {
  readonly figures: ProcessPostingFigures;
  readonly planned: CostingLinesResult<ProcessCostingRole>;
}

/** MA-8's shown figures; callers reject invalid inputs first, so invalid here is a bug. */
function shownFigures(inputs: ProcessCostingInputs): ProcessCostingFigures {
  const result = calculateProcessCosting(inputs);
  if (result.status === "invalid") throw new Error("process costing inputs must be valid");
  return result;
}

/**
 * The §2 summary and lines for valid inputs, or the `method_not_applicable` issue, which comes
 * before any line is judged.
 */
export function processPosting(
  inputs: ProcessCostingInputs,
  method: ProcessCostingMethod,
): ProcessPosting | { readonly issue: CostingPostingIssue } {
  const shown = shownFigures(inputs);
  const totals = methodTotals(shown, method);
  if ("issue" in totals) return totals;
  const total = hundredths(shown.totalCost);
  const completed = hundredths(totals.completed);
  const endingWip = hundredths(totals.endingWip);
  const opening = hundredths(inputs.openingMaterials) + hundredths(inputs.openingConversion);
  const materials = hundredths(inputs.currentMaterials);
  const conversion = hundredths(inputs.currentConversion);
  const posted = total - completed;
  const net = posted - opening;
  const figures: ProcessPostingFigures = {
    openingWip: money(opening),
    currentMaterials: money(materials),
    currentConversion: money(conversion),
    totalCost: money(total),
    completed: money(completed),
    endingWip: money(endingWip),
    postedEndingWip: money(posted),
    roundingAdjustment: money(posted - endingWip),
  };
  const planned = postableLines<ProcessCostingRole>([
    { role: "finishedGoods", debit: completed, credit: 0n },
    { role: "workInProcess", debit: net > 0n ? net : 0n, credit: net < 0n ? -net : 0n },
    { role: "rawMaterials", debit: 0n, credit: materials },
    { role: "conversion", debit: 0n, credit: conversion },
  ]);
  return { figures, planned };
}
