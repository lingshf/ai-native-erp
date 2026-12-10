import type { ChartAccountContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-27 (D1104, D990): `chartAccount` demo contexts — a general asset, the counterexamples of the
// §4 claim list, and the widest context the reader can build: a contra parent (general, so no
// module sentence) with 20 of 45 children sent, the longest names and every optional sentence.
const general: ChartAccountContext = {
  scope: "chartAccount",
  teaching: true,
  language: "zh",
  code: "1100",
  name: "预付款项",
  category: "ASSET",
  reportGroup: "prepayments",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  manualAllowed: true,
  active: true,
  builtin: false,
  defaultSide: "DEBIT",
  cashFlowClassOverride: null,
  editableHere: true,
  contraOf: null,
  contraChildren: [],
  omittedChildren: 0,
};
/** A general asset set to CREDIT with no contra links: "opposite", never a category-wide claim. */
const opposite: ChartAccountContext = { ...general, normalSide: "CREDIT" };
/** General and closed to manual entry: no module and no "control account". */
const noManual: ChartAccountContext = { ...general, manualAllowed: false };
const control: ChartAccountContext = {
  ...general,
  code: "1200",
  name: "应收账款",
  purpose: "control",
  controlModule: "AR",
  manualAllowed: false,
};
const clearing: ChartAccountContext = { ...general, code: "1900", purpose: "clearing" };
const suspense: ChartAccountContext = { ...general, code: "1910", purpose: "suspense" };
const contraChild: ChartAccountContext = {
  ...general,
  code: "1290",
  name: "坏账准备",
  normalSide: "CREDIT",
  contraOf: { code: "1200", name: "应收账款", category: "ASSET", normalSide: "DEBIT" },
};
/** A contra parent is general, on its default side, with no parent of its own (D1104 ⑤). */
const parent: ChartAccountContext = {
  ...general,
  code: "1600",
  name: "固定资产",
  reportGroup: "fixedAssets",
  contraChildren: [{ code: "1602", name: "累计折旧", normalSide: "CREDIT", active: true }],
};
const inactive: ChartAccountContext = { ...general, active: false };
/** Built-in in a monthly-teaching company: not editable here. */
const locked: ChartAccountContext = { ...general, builtin: true, editableHere: false };
/** Built-in elsewhere: editable, so no "not editable". */
const builtinEditable: ChartAccountContext = { ...general, builtin: true };
const override: ChartAccountContext = { ...general, cashFlowClassOverride: "investing" };

const long = "长".repeat(80);
const widest: ChartAccountContext = {
  ...parent,
  code: "9999",
  name: long,
  reportGroup: "otherAssets",
  active: false,
  builtin: true,
  editableHere: false,
  cashFlowClassOverride: "financing",
  contraChildren: Array.from({ length: 20 }, (_, index) => ({
    code: String(9900 + index),
    name: long,
    normalSide: "CREDIT" as const,
    active: false,
  })),
  omittedChildren: 25,
};

export const chartAccountContexts = {
  general,
  opposite,
  noManual,
  control,
  clearing,
  suspense,
  contraChild,
  parent,
  inactive,
  locked,
  builtinEditable,
  override,
  widest,
};

export const chartAccountAnswerCases: readonly AnswerCase[] = Object.entries(
  chartAccountContexts,
).map(([name, context]) => ({ name: `AI-27 ${name}`, context }));
