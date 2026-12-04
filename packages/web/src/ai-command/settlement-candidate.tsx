import type { AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import type { Language } from "../ui/index.ts";
import type { AiCommandText } from "./ai-command-labels.ts";
import { localeNumber, Rows } from "./candidate-rows.tsx";

type SettlementCandidate = Extract<AiIntentResultDto, { status: "candidate"; kind: "settlement" }>;

/**
 * AI-13 (D906, D915): the settlement candidate's open items in settling order, each with its open
 * and settled amount; a partly settled item carries the word beside it. The total is the amount
 * the user asked for, which the read-only preview's gross confirms.
 */
export function SettlementLines(props: {
  candidate: SettlementCandidate;
  text: AiCommandText;
  language: Language;
}) {
  const { candidate, text, language } = props;
  const { command } = candidate;
  // Every amount is a contract decimal written at the currency's scale, so the total's decimals
  // are the scale; it is formatted as written, never through a JavaScript number.
  const scale = candidate.amount.split(".")[1]?.length ?? 0;
  const money = (amount: string) =>
    localeNumber(amount as Intl.StringNumericLiteral, language, [scale, scale]);
  return (
    <>
      <p>
        {text.party}: {command.party} · {command.currency} · {text.settlementDate}{" "}
        {command.accountingDate}
      </p>
      <Rows
        head={[text.documentNo, text.dueDate, text.openGross, text.settledGross]}
        rows={candidate.lines.map((line) => [
          line.externalNo,
          line.dueDate,
          money(line.openGross),
          <>
            {money(line.gross)}
            {line.partial && (
              <>
                {" "}
                <span className="badge warning">{text.partial}</span>
              </>
            )}
          </>,
        ])}
      />
      <p>
        {text.settlementTotal} {money(candidate.amount)}
      </p>
    </>
  );
}
