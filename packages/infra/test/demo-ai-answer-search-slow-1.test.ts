// Backlog 39 (D1170, rule 37): the claim-preserving search over `splitSearchScopes.slow1`.
import { entriesSearchedIn } from "./support/demo-answer-search-scopes.ts";
import { describeSearchedScopes } from "./support/demo-answer-search-suite.ts";

describeSearchedScopes(entriesSearchedIn("slow1"));
