import type { ReactNode } from "react";
import type { Language } from "../ui/index.ts";

/**
 * A number in the language's grouping, with `digits` as the fraction digits (minimum, maximum). A
 * decimal string is formatted exactly, never rounded through a JavaScript number.
 */
export const localeNumber = (
  value: number | Intl.StringNumericLiteral,
  language: Language,
  digits: [number, number],
) =>
  new Intl.NumberFormat(language === "zh" ? "zh-CN" : "en-US", {
    minimumFractionDigits: digits[0],
    maximumFractionDigits: digits[1],
  }).format(value);

/** The read-only table of a candidate card: one header row, then fixed columns per line. */
export function Rows({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="grid-wrap">
      <table className="grid">
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: read-only candidate rows never reorder.
            <tr key={index}>
              {row.map((cell, column) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed columns.
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
