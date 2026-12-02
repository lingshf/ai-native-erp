// FAMA-06 (D862, D845): a read-only allocation journal candidate. The source value's net movement
// on an expense account in the month is split over the targets by driver, in the company's minor
// units by largest remainder (ties to the later row). Nothing is saved (D844).
import {
  DomainError,
  checkedAccountCode,
  checkedCode,
  checkedTeachingMonth,
  dimensionCode,
  dimensionValue,
  effective,
  type JournalDraft,
  type ManagementAccountingIssue,
} from "@erp/core/domain";
import type { MasterDataRepository, MasterDataStore } from "../master-data.ts";
import { decimalRatio } from "./cvp.ts";
import { readLimitedSegments, type SegmentsQuery } from "./segments.ts";

export interface AllocationRequest {
  readonly company: string;
  readonly month: string;
  readonly account: string;
  readonly dimension: string;
  readonly source: string;
  readonly targets: readonly { readonly value: string; readonly driver: string }[];
  readonly language: "zh" | "en";
}
export const maxAllocationTargets = 50;

function reject(path: string, rule: ManagementAccountingIssue["rule"]): never {
  throw new DomainError("INVALID_INPUT", { scope: "ma", path, rule });
}

/** Splits `total` by `weights`; the units left by flooring go to the largest remainders. */
export function allocate(total: bigint, weights: readonly bigint[]): bigint[] {
  const sum = weights.reduce((a, b) => a + b, 0n);
  if (sum <= 0n || weights.some((weight) => weight <= 0n)) throw new RangeError("weights");
  const shares = weights.map((weight) => (total * weight) / sum);
  let left = total - shares.reduce((a, b) => a + b, 0n);
  const order = weights
    .map((weight, index) => ({ index, remainder: (total * weight) % sum }))
    .sort((a, b) =>
      a.remainder === b.remainder ? b.index - a.index : a.remainder > b.remainder ? -1 : 1,
    );
  for (const { index } of order) {
    if (left === 0n) break;
    shares[index]! += 1n;
    left -= 1n;
  }
  return shares;
}

const driverPattern = /^(-?)(0|[1-9]\d{0,11})(?:\.(\d{1,6}))?$/u;
/** A driver quantity in millionths; malformed text is INVALID_INPUT. */
function driverMicros(text: string): bigint {
  const match = typeof text === "string" ? driverPattern.exec(text) : null;
  if (!match) throw new DomainError("INVALID_INPUT");
  const micros = BigInt(match[2]!) * 1_000_000n + BigInt((match[3] ?? "").padEnd(6, "0"));
  return match[1] ? -micros : micros;
}

function checkedRequest(request: AllocationRequest) {
  checkedCode(request.company);
  checkedTeachingMonth(request.month);
  checkedAccountCode(request.account);
  const codes = [request.source, ...(request.targets ?? []).map((target) => target?.value)];
  if (
    !dimensionCode.test(request.dimension) ||
    !Array.isArray(request.targets) ||
    request.targets.length < 2 ||
    !codes.every((code) => typeof code === "string" && dimensionValue.test(code)) ||
    !["zh", "en"].includes(request.language)
  )
    throw new DomainError("INVALID_INPUT");
}

/** The issue checks that need no reads, in the order D862 lists them. */
function checkedTargets(request: AllocationRequest): bigint[] {
  const { source, targets } = request;
  if (targets.length > maxAllocationTargets) reject("targets", "too_many_targets");
  targets.forEach((target, index) => {
    if (target.value === source) reject(`targets.${index}.value`, "source_in_targets");
    if (targets.findIndex((other) => other.value === target.value) !== index)
      reject(`targets.${index}.value`, "duplicate_target");
  });
  return targets.map((target, index) => {
    const micros = driverMicros(target.driver);
    if (micros <= 0n) reject(`targets.${index}.driver`, "driver_not_positive");
    return micros;
  });
}

const lastDay = (month: string) => {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year!, number!, 0)).toISOString().slice(0, 10);
};

function allocationMemo(request: AllocationRequest, weights: readonly bigint[]): string {
  const sum = weights.reduce((a, b) => a + b, 0n);
  const values = request.targets.map((target) => target.value).join(" : ");
  const drivers = request.targets.map((target) => target.driver).join(" : ");
  const ratios = weights.map((weight) => `${decimalRatio(weight * 100n, sum, 2)}%`).join(" : ");
  const memo =
    request.language === "zh"
      ? `分摊 ${request.source} ${request.account}：动因 ${values} = ${drivers}，比例 ${ratios}`
      : `Allocate ${request.source} ${request.account} by driver ${values} = ${drivers}, ratio ${ratios}`;
  return memo.length > 200 ? `${memo.slice(0, 199)}…` : memo;
}

/** Reads the catalog and the source amount, then builds the candidate; never writes. */
export async function allocationCandidate(
  repo: MasterDataRepository,
  request: AllocationRequest,
  id: string,
): Promise<JournalDraft> {
  checkedRequest(request);
  const { company, month, account, dimension, source, targets } = request;
  const owner = await repo.company(company);
  if (!owner || !(await repo.period(company, month))) throw new DomainError("NOT_FOUND");
  const catalog = await repo.dimensionCatalog(company);
  const definition = catalog.find((item) => item.kind === "dimension" && item.code === dimension);
  if (!definition) throw new DomainError("NOT_FOUND");
  const [expense] = await repo.accountsByCodes(company, [account]);
  if (expense?.category !== "EXPENSE") reject("account", "not_expense_account");
  const weights = checkedTargets(request);
  const day = lastDay(month);
  const paths = [["source", source], ...targets.map((t, i) => [`targets.${i}.value`, t.value])];
  const configs = paths.map(([path, code]) => {
    const config = catalog.find(
      (item) => item.kind === "value" && item.dimension === dimension && item.code === code,
    );
    return config ?? reject(path!, "unknown_value");
  });
  if (!effective(definition, day)) reject("dimension", "reference");
  configs.forEach((config, index) => {
    if (!effective(config, day)) reject(paths[index]![0]!, "reference");
  });
  const amount = await repo.valueMovement(company, month, account, dimension, source);
  if (amount <= 0n) reject("source", "nothing_to_allocate");
  const unit = 10n ** BigInt(owner.scale);
  const money = (minor: bigint) => decimalRatio(minor, unit, owner.scale);
  const line = (value: string, debit: string, credit: string) => ({
    account,
    debit,
    credit,
    dimensions: { [dimension]: value },
    suspense: null,
  });
  const shares = allocate(amount, weights);
  // D862: a target whose share rounds to 0 minor units gets no line (journal lines must carry
  // money); the shares still sum to the positive source amount, so one target line remains.
  const targetLines = targets.flatMap((target, index) => {
    const share = shares[index] ?? 0n;
    return share === 0n ? [] : [line(target.value, money(share), "0")];
  });
  return {
    id,
    revision: 0,
    sourceRef: `ALLOC-${id}`,
    date: day,
    memo: allocationMemo(request, weights),
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [...targetLines, line(source, "0", money(amount))],
  };
}

/** FAMA-06 (D862): departmental P&L and allocation candidates, both read-only. */
export class SegmentsService {
  private readonly store: MasterDataStore;
  private readonly tools: { id(): string };
  constructor(store: MasterDataStore, tools: { id(): string }) {
    this.store = store;
    this.tools = tools;
  }
  read(query: SegmentsQuery) {
    return this.store.read((repo) => readLimitedSegments(repo, query));
  }
  allocate(request: AllocationRequest) {
    return this.store.read((repo) => allocationCandidate(repo, request, this.tools.id()));
  }
}
