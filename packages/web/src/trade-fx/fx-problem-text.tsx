import { Link } from "react-router-dom";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { fxProblemText, spotRateLink, type FxProblem } from "./fx-problem.ts";

type FxProblemProps = { language: Language; company: string; problem: FxProblem };

/** One sentence plus, for a missing rate, the link to enter it. */
export function FxProblemText({ language, company, problem }: FxProblemProps) {
  return (
    <p>
      {fxProblemText(language, problem)}
      {problem.reason === "FX_RATE_MISSING" && (
        <>
          {" "}
          <Link to={spotRateLink(company, problem)}>{fxLabel(language, "tfx.enterRate")}</Link>
        </>
      )}
    </p>
  );
}

/** The page-level bar; a corrected rate is a notice (the page previewed again), the rest errors. */
export function FxProblemBar(props: FxProblemProps) {
  const stale = props.problem.reason === "FX_RATE_STALE";
  return (
    <MessageBar tone={stale ? "warning" : "danger"} role="alert">
      <FxProblemText {...props} />
    </MessageBar>
  );
}
