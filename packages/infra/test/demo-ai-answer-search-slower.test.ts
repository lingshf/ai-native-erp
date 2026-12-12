// AUDIT-13 (D1165, D1176): the claim-preserving search over `splitSearchScopes.slower` —
// fvociDebt, flexibleBudget, debtInvestment, earningsPerShare, investmentCenter,
// profitAppropriation, highLow and fairValueInvestment — split from
// demo-ai-answer-search.test.ts so each search file stays well under 15 s on CI Linux
// (FA11-SIGN moved deferredTax back to the main file when its direction groups added starts).
import { entriesSearchedIn } from "./support/demo-answer-search-scopes.ts";
import { describeSearchedScopes } from "./support/demo-answer-search-suite.ts";

describeSearchedScopes(entriesSearchedIn("slower"));
