import type { BankStatementLine } from "@erp/core/contracts/bank-statement";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BankText } from "./bank-labels.ts";

// FG26-A §11: statement lines as the preview and the detail show them. B adds the match status
// and the actions columns.
const columns = ["lineNo", "date", "amount", "reference", "bankRef"] as const;
const decimal = /^-?\d+(\.\d+)?$/u;
/** A previewed line that failed `line_amount` shows its text as written. */
const amountText = (amount: string, language: Language) =>
  decimal.test(amount) ? decimalText(amount, language) : amount;

export function LinesTable({
  lines,
  caption,
  t,
  language,
}: {
  lines: readonly BankStatementLine[];
  caption: string;
  t: BankText;
  language: Language;
}) {
  return (
    <div className="grid-wrap">
      <table className="grid bank-lines">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {t(`bankStatement.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.lineNo}>
              <td className="num">{line.lineNo}</td>
              <td>{line.date}</td>
              <td className="num">{amountText(line.amount, language)}</td>
              <td>{line.reference}</td>
              <td>{line.bankRef}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
