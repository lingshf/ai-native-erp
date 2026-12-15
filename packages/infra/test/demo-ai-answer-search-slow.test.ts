// FAMA-55 (D1192, rule 37): the claim-preserving search over `splitSearchScopes.slow` —
// assetGroupImpairment, whose 36 basis × structure starts would push
// demo-ai-answer-search.test.ts past its 10 s design target. FAMA-56 (D1195) adds costOfCapital;
// FAMA-57 (D1213) adds economicValueAdded; FAMA-58 (D1217) shareBasedPayment; FAMA-59 (D1225)
// debtRestructuring.
import { entriesSearchedIn } from "./support/demo-answer-search-scopes.ts";
import { describeSearchedScopes } from "./support/demo-answer-search-suite.ts";

describeSearchedScopes(entriesSearchedIn("slow"));
