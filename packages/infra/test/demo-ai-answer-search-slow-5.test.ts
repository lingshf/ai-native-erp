// Backlog 47 (D1354–D1356, rule 37): the claim-preserving search over `splitSearchScopes.slow5`.
import { entriesSearchedIn } from "./support/demo-answer-search-scopes.ts";
import { describeSearchedScopes } from "./support/demo-answer-search-suite.ts";

describeSearchedScopes(entriesSearchedIn("slow5"));
