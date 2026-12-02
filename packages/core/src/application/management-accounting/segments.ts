// FAMA-06 (D862): departmental P&L for one dimension in a month. Amounts are the adjusted-stage
// net movement of the month's revenue and expense lines (closing entries excluded), classified by
// account category exactly like the income statement, so the columns always add up to its profit.
import {
  DomainError,
  checkedCode,
  checkedTeachingMonth,
  dimensionCode,
  type DimensionConfig,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { decimalRatio } from "./cvp.ts";

/** The month's posted lines of one category, grouped by the dimension's value (null = none). */
export interface SegmentMovement {
  readonly value: string | null;
  readonly category: "REVENUE" | "EXPENSE";
  readonly debitMinor: bigint;
  readonly creditMinor: bigint;
}
export interface SegmentsRepository {
  segmentMovements(company: string, month: string, dimension: string): Promise<SegmentMovement[]>;
  /** Debit less credit of one account's lines carrying `dimension = value` in the month. */
  valueMovement(
    company: string,
    month: string,
    account: string,
    dimension: string,
    value: string,
  ): Promise<bigint>;
}
export interface SegmentsQuery {
  readonly company: string;
  readonly month: string;
  readonly dimension: string;
}
export interface SegmentIncome {
  readonly revenue: string;
  readonly expense: string;
  readonly profit: string;
}
export interface SegmentColumn extends SegmentIncome {
  readonly code: string;
  readonly name: string;
  readonly active: boolean;
}
export interface Segments {
  readonly currency: string;
  readonly dimension: { readonly code: string; readonly name: string };
  readonly columns: readonly SegmentColumn[];
  readonly unassigned: SegmentIncome;
  readonly total: SegmentIncome;
}

export const maxSegmentValues = 50;
type ValueConfig = Extract<DimensionConfig, { kind: "value" }>;
interface Totals {
  revenue: bigint;
  expense: bigint;
}

function addMovement(totals: Totals, row: SegmentMovement) {
  if (row.category === "REVENUE") totals.revenue += row.creditMinor - row.debitMinor;
  else totals.expense += row.debitMinor - row.creditMinor;
}

/**
 * Every active value, plus each inactive (or unlisted) value that moved this month, by code; the
 * lines without the dimension form the separate unassigned column.
 */
export function segmentColumns(
  values: readonly ValueConfig[],
  movements: readonly SegmentMovement[],
) {
  const byValue = new Map<string, Totals>();
  const unassigned: Totals = { revenue: 0n, expense: 0n };
  for (const row of movements) {
    if (row.value === null) {
      addMovement(unassigned, row);
      continue;
    }
    const totals = byValue.get(row.value) ?? { revenue: 0n, expense: 0n };
    addMovement(totals, row);
    byValue.set(row.value, totals);
  }
  const known = new Map(values.map((value) => [value.code, value]));
  const codes = new Set([
    ...values.filter((value) => value.active).map((value) => value.code),
    ...byValue.keys(),
  ]);
  const columns = [...codes].sort().map((code) => ({
    code,
    name: known.get(code)?.name ?? code,
    active: known.get(code)?.active ?? false,
    ...(byValue.get(code) ?? { revenue: 0n, expense: 0n }),
  }));
  return { columns, unassigned };
}

/** Company, period and dimension must exist; NOT_FOUND otherwise. Never limited here. */
export async function readSegments(
  repo: MasterDataRepository,
  { company, month, dimension }: SegmentsQuery,
): Promise<Segments> {
  checkedCode(company);
  checkedTeachingMonth(month);
  if (typeof dimension !== "string" || !dimensionCode.test(dimension))
    throw new DomainError("INVALID_INPUT");
  const owner = await repo.company(company);
  if (!owner || !(await repo.period(company, month))) throw new DomainError("NOT_FOUND");
  const catalog = await repo.dimensionCatalog(company);
  const definition = catalog.find((item) => item.kind === "dimension" && item.code === dimension);
  if (definition?.kind !== "dimension") throw new DomainError("NOT_FOUND");
  const values = catalog.filter(
    (item): item is ValueConfig => item.kind === "value" && item.dimension === dimension,
  );
  const { columns, unassigned } = segmentColumns(
    values,
    await repo.segmentMovements(company, month, dimension),
  );
  const unit = 10n ** BigInt(owner.scale);
  const income = ({ revenue, expense }: Totals): SegmentIncome => ({
    revenue: decimalRatio(revenue, unit, owner.scale),
    expense: decimalRatio(expense, unit, owner.scale),
    profit: decimalRatio(revenue - expense, unit, owner.scale),
  });
  const total = [...columns, unassigned].reduce(
    (sum, column) => ({
      revenue: sum.revenue + column.revenue,
      expense: sum.expense + column.expense,
    }),
    { revenue: 0n, expense: 0n },
  );
  return {
    currency: owner.currency,
    dimension: { code: definition.code, name: definition.name },
    columns: columns.map(({ code, name, active, ...totals }) => ({
      code,
      name,
      active,
      ...income(totals),
    })),
    unassigned: income(unassigned),
    total: income(total),
  };
}

/** The HTTP read: over 50 columns is 400 `too_many_values` (D862). */
export async function readLimitedSegments(repo: MasterDataRepository, query: SegmentsQuery) {
  const segments = await readSegments(repo, query);
  if (segments.columns.length > maxSegmentValues)
    throw new DomainError("INVALID_INPUT", {
      scope: "ma",
      path: "dimension",
      rule: "too_many_values",
    });
  return segments;
}
