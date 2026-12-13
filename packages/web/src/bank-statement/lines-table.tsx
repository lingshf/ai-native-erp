import type { ReactNode } from "react";
import type { BankStatementLine } from "@erp/core/contracts/bank-statement";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BankText } from "./bank-labels.ts";

// FG26-A §11: statement lines as the preview and the detail show them. FG26-B: the detail adds
// the match status and the actions columns through `matchCells`.
const columns = ["lineNo", "date", "amount", "reference", "bankRef"] as const;
const matchColumns = ["match", "actions"] as const;
const decimal = /^-?\d+(\.\d+)?$/u;
/** A previewed line that failed `line_amount` shows its text as written. */
const amountText = (amount: string, language: Language) =>
  decimal.test(amount) ? decimalText(amount, language) : amount;

export function LinesTable<Line extends BankStatementLine>({
  lines,
  caption,
  t,
  language,
  matchCells,
}: {
  lines: readonly Line[];
  caption: string;
  t: BankText;
  language: Language;
  /** The match status and the actions cells of a line, in that order. */
  matchCells?: (line: Line) => readonly [ReactNode, ReactNode];
}) {
  const headers = matchCells ? [...columns, ...matchColumns] : columns;
  return (
    <div className="grid-wrap">
      <table className="grid bank-lines">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {headers.map((column) => (
              <th key={column} scope="col">
                {t(`bankStatement.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const [status, actions] = matchCells?.(line) ?? [];
            return (
              <tr key={line.lineNo}>
                <td className="num">{line.lineNo}</td>
                <td>{line.date}</td>
                <td className="num">{amountText(line.amount, language)}</td>
                <td>{line.reference}</td>
                <td>{line.bankRef}</td>
                {matchCells && <td>{status}</td>}
                {matchCells && <td>{actions}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
