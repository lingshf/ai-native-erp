import type { TradeInvoicePreviewDto } from "@erp/core/contracts/trade-documents";
import type { T } from "./invoice-model.ts";

type StockLine = TradeInvoicePreviewDto["inventory"]["lines"][number];
// A purchase adds the receipt cost column; a sale adds the FIFO issue cost and the margin.
const headers = {
  AP: ["tinv.inventory.receiptCost"],
  AR: ["tinv.inventory.issueCost", "tinv.inventory.margin"],
} as const;

const amounts = (line: StockLine) =>
  line.kind === "receipt" ? [line.cost] : [line.cost, line.margin];

export type StockColumns = {
  headers: readonly (typeof headers)[keyof typeof headers][number][];
  byLine: Map<string, StockLine>;
  totals: number[];
};

/** The extra preview columns for stock lines, or null when the invoice has none. */
export function stockColumns(preview: TradeInvoicePreviewDto): StockColumns | null {
  const { lines } = preview.inventory;
  if (!lines.length) return null;
  const totals = headers[preview.side].map((_, column) =>
    lines.reduce((sum, line) => sum + (amounts(line)[column] ?? 0), 0),
  );
  return {
    headers: headers[preview.side],
    byLine: new Map(lines.map((line) => [line.lineId, line])),
    totals,
  };
}

export function SignedMoney({ value, money }: { value: number; money: (value: number) => string }) {
  return <span className={value < 0 ? "tinv-negative" : undefined}>{money(value)}</span>;
}

export function StockHeaderCells({ t, columns }: { t: T; columns: StockColumns }) {
  return columns.headers.map((key) => (
    <th key={key} scope="col">
      {t(key)}
    </th>
  ));
}

/** One cell per stock column; "—" on a line that moves no stock. */
export function StockAmountCells({
  columns,
  values,
  money,
}: {
  columns: StockColumns;
  values: number[] | null;
  money: (value: number) => string;
}) {
  return columns.headers.map((key, column) => {
    const value = values?.[column];
    return (
      <td key={key}>{value === undefined ? "—" : <SignedMoney value={value} money={money} />}</td>
    );
  });
}

export const stockAmounts = (columns: StockColumns, lineId: string) => {
  const line = columns.byLine.get(lineId);
  return line ? amounts(line) : null;
};
