// AUDIT-09 (D1155) and AUDIT-08 (D1158): the Copilot instruction's fixed sentences of MA-10 to
// MA-12, MA-14, MA-15, MA-16, MA-18 and MA-19 no longer assume an allocated cost, a binding
// resource, a gain, a difference, inventory, an incurred joint cost or interest; each gives an
// exit for the value where that thing is absent. The cash budget's claim lines, which depend on
// the result, are in infra http/ai-interpret-ma-s60-cash-budget.test.ts.
import { interpretInstruction } from "@erp/core/application";
import { describe, expect, it } from "vitest";

type Scope = Parameters<typeof interpretInstruction>[1];
/** The instruction, its fixed-width line breaks joined into one line of words. */
const instruction = (scope: Scope) => interpretInstruction(true, scope).replace(/\s+/gu, " ");

describe.each<[string, Scope, readonly string[], readonly string[]]>([
  [
    "MA14-5",
    "transferPricing",
    [
      "The price does not change `range.companyGain`; it only sets each division's profit change and whether each accepts.",
    ],
    ["only divides the company's gain"],
  ],
  [
    "MA15-2",
    "jobCosting",
    [
      "When `differenceEffect` is under or over, the whole difference closes to cost of goods sold; when it is zero, say there is no difference to close.",
    ],
    ["expense; the whole difference closes"],
  ],
  [
    "MA15-3",
    "jobCosting",
    [
      "Say that `workInProcess` stays on the balance sheet only when a job is `inProcess`, and `finishedGoods` only when a job is `finished`; when every job is `sold` say nothing stays on the balance sheet. Only `costOfGoodsSold` is this period's expense.",
    ],
    ["(finished, unsold) stay on the balance sheet"],
  ],
  [
    "MA16-1",
    "variableCosting",
    [
      "State which profit is higher only from `direction`; when it is `equal`, say the two profits are equal and name neither as higher.",
    ],
    ["only from `direction`. Say"],
  ],
  [
    "MA16-2",
    "variableCosting",
    [
      "Say `retainedCurrentFixed` of this period's overhead is deferred in ending inventory only when it is above 0; do not call it part or all of the period's overhead.",
    ],
    ["partly deferred"],
  ],
  [
    "MA18-4",
    "jointProducts",
    [
      "`jointCost` is the cost up to the split-off point.",
      "only when `decisions` is not empty, because processing or not does not change it.",
    ],
    ["was incurred before the split-off", "incurred either way"],
  ],
  [
    "MA19-2 and MA19-5",
    "cashBudget",
    [
      "then when loans are repaid, then `endingCash`",
      "any interest accrued on a loan still owed stays out of cash until it is paid",
    ],
    ["principal and interest are repaid"],
  ],
  // AUDIT-08 (D1158 ④⑤): MA-10, MA-11 and MA-12 give the same kind of exit.
  [
    "MA10-2",
    "makeOrBuy",
    [
      "`fullCost.unitCost` includes `fullCost.allocatedFixedCost`, which is incurred either way and is irrelevant, and leaves out `make.opportunityCost`.",
      "decide only from `difference`, the exact total, and never by comparing unit amounts, even when two shown unit amounts are equal.",
    ],
    ["includes it, so never compare it"],
  ],
  [
    "MA11-4",
    "keepOrDrop",
    [
      "When `allocatedFixedCost` is above 0, it is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped; when it is 0, `operatingProfit` equals `segmentMargin`.",
    ],
    ["The `allocatedFixedCost` is still incurred"],
  ],
  [
    "MA12-1",
    "productMix",
    [
      "When `totals.nextContributionPerHour` is null and some product is ranked, every product with a positive margin has its demand met, so the resource does not constrain the plan and the ranking changes no quantity; say so, and do not call the resource a constraint.",
    ],
    ["constrained resource"],
  ],
])("%s: the %s instruction", (_row, scope, said, gone) => {
  it("says the rewritten sentence", () => {
    for (const sentence of said) expect(instruction(scope)).toContain(sentence);
  });

  it("no longer says the sentence it replaced", () => {
    for (const sentence of gone) expect(instruction(scope)).not.toContain(sentence);
  });
});
