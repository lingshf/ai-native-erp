// UI-19 (D1255 ③): A → B → A while the panel's module loads, on each migrated 管理会计 page.
import { cleanup } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { costOfCapitalText } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import { creditPolicyText } from "../src/credit-policy/credit-policy-labels.ts";
import { economicValueAddedText } from "../src/economic-value-added/economic-value-added-labels.ts";
import { highLowText } from "../src/high-low/high-low-labels.ts";
import { cashBudgetText } from "../src/management/cash-budget-labels.ts";
import { economicOrderQuantityText } from "../src/management/economic-order-quantity-labels.ts";
import { jointProductsText } from "../src/management/joint-products-labels.ts";
import { supportAllocationText } from "../src/management/support-allocation-labels.ts";
import { optimalCashBalanceText } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import { salesMixText } from "../src/sales-mix/sales-mix-labels.ts";
import * as cashPage from "./cash-budget-support.tsx";
import { onPage, releasePanelModule, roundTrip } from "./company-round-trip-support.tsx";
import * as cocPage from "./cost-of-capital-support.tsx";
import * as cpPage from "./credit-policy-support.tsx";
import * as eoqPage from "./economic-order-quantity-support.tsx";
import * as evaPage from "./economic-value-added-support.tsx";
import * as hlPage from "./high-low-support.tsx";
import * as jointPage from "./joint-products-support.tsx";
import * as ocbPage from "./optimal-cash-balance-support.tsx";
import * as smPage from "./sales-mix-support.tsx";
import * as supportPage from "./support-allocation-support.tsx";

const coc = costOfCapitalText("zh");
const cp = creditPolicyText("zh");
const eva = economicValueAddedText("zh");
const hl = highLowText("zh");
const cash = cashBudgetText("zh");
const eoq = economicOrderQuantityText("zh");
const joint = jointProductsText("zh");
const support = supportAllocationText("zh");
const ocb = optimalCashBalanceText("zh");
const sm = salesMixText("zh");

const pages = [
  onPage(cocPage, {
    name: "CostOfCapital",
    sample: "MA-23",
    field: coc("coc.riskFree"),
    reason: coc("coc.incomplete"),
  }),
  onPage(cpPage, {
    name: "CreditPolicy",
    sample: "MA-25",
    field: cp("cp.variableCostRate"),
    reason: cp("cp.incomplete"),
  }),
  onPage(evaPage, {
    name: "EconomicValueAdded",
    sample: "MA-24",
    field: eva("eva.netProfit"),
    reason: eva("eva.incomplete"),
  }),
  onPage(hlPage, {
    name: "HighLow",
    sample: "MA-21",
    field: hl("hl.activity"),
    reason: hl("hl.incomplete"),
  }),
  onPage(cashPage, {
    name: "CashBudget",
    sample: "MA-19",
    field: cash("cash.field.sales"),
    reason: cash("cash.incomplete"),
  }),
  onPage(eoqPage, {
    name: "EconomicOrderQuantity",
    sample: "MA-20",
    field: eoq("eoq.field.demand"),
    reason: eoq("eoq.incomplete"),
  }),
  onPage(jointPage, {
    name: "JointProducts",
    sample: "MA-18",
    field: joint("joint.jointCost"),
    reason: joint("joint.incomplete"),
  }),
  onPage(supportPage, {
    name: "SupportAllocation",
    sample: "MA-17",
    field: support("support.field.cost"),
    reason: support("support.incomplete"),
  }),
  onPage(ocbPage, {
    name: "OptimalCashBalance",
    sample: "MA-26",
    field: ocb("ocb.cashRequirement"),
    reason: ocb("ocb.incomplete"),
  }),
  onPage(smPage, {
    name: "SalesMix",
    sample: "MA-22",
    field: sm("sm.price"),
    reason: sm("sm.incomplete"),
  }),
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  releasePanelModule();
  window.localStorage.clear();
});

describe("UI-19 A → B → A before the panel's module arrives (管理会计)", () => {
  it.each(pages)("$name: ✦ is blocked again, opens nothing, sends nothing", roundTrip);
});
