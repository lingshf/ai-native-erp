import type { Preferences } from "../ui/index.ts";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { InterpretTarget } from "../ai-interpret/use-interpret.ts";
import {
  ledgerInterpretTarget,
  ledgerInterpretWords,
  type LedgerUrl,
  type RenderedLedger,
} from "./ledger-interpret.ts";

/** AI-04 (D852): the report's stage, already validated by `isValidReportParams`. */
const statementsScope = (stage: string) => ({
  kind: "statements" as const,
  stage: stage as "unadjusted" | "adjusted" | "postClosing",
});

/** The ledger interprets the snapshot on screen (D1088); the statements interpret the live report. */
function reportTarget(
  ledger: boolean,
  rendered: RenderedLedger | null,
  url: LedgerUrl,
): InterpretTarget | null {
  if (ledger) return ledgerInterpretTarget(rendered, url);
  // D852 ①: a pinned (watermarked) report may show older figures than the current balances AI
  // reads, so interpretation is offered only on the live report.
  if (!url.month || url.params.has("watermark")) return null;
  return { company: url.company, month: url.month, scope: statementsScope(url.stage) };
}

/** The report's ✦; `url` is null while the address bar is not a valid report. */
export function ReportAiAction({
  ledger,
  rendered,
  url,
  preferences,
}: {
  ledger: boolean;
  rendered: RenderedLedger | null;
  url: LedgerUrl | null;
  preferences: Preferences;
}) {
  const target = url && reportTarget(ledger, rendered, url);
  if (!target) return null;
  return (
    <InterpretButton
      key={JSON.stringify(target)}
      target={target}
      teaching={preferences.teaching}
      language={preferences.language}
      label={ledger ? ledgerInterpretWords[preferences.language] : undefined}
    />
  );
}
