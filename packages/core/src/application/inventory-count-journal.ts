// INV-17a (§16.4–§16.9): what each differing count line posts, and the one TRADE journal (D662).
import {
  type Company,
  type DimensionMap,
  type JournalInputLine,
  type TradeConfig,
  formatMicros,
  formatMinor,
} from "@erp/core/domain";
import {
  type LatestLayer,
  type SurplusCost,
  shortagePlan,
  surplusCost,
} from "../domain/inventory-counts.ts";
import { type FifoConsumption, INSUFFICIENT_STOCK } from "../domain/inventory-fifo.ts";
import type { InventoryCountScope } from "./inventory-count-repository.ts";
import type { JournalPreview, JournalService } from "./journals.ts";
import { canonicalJson } from "./storage.ts";
import { required } from "./trade-action-context.ts";
import {
  INVENTORY_COUNT_ACCOUNT_MISSING,
  INVENTORY_COUNT_COST_MISSING,
  INVENTORY_COUNT_JOURNAL_TOO_LARGE,
  TradeInventoryError,
  type TradeInventoryReason,
} from "./trade-inventory-errors.ts";
import type { InventoryLayer, InventoryLayerRemaining } from "./trade-inventory-repository.ts";

/** §16.9: the most lines one count journal may have after grouping. */
export const COUNT_JOURNAL_LINE_LIMIT = 500;

export interface CountDifferenceLine {
  readonly lineNo: number;
  readonly product: string;
  readonly kind: "surplus" | "shortage";
  readonly quantityMicros: number;
  readonly surplusCostMinor: number | null;
}
interface PostingBase {
  readonly lineNo: number;
  readonly product: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
  readonly dimensions: DimensionMap;
}
/** D754: Dr shrinkage / Cr the account fixed on each consumed layer. */
export interface ShortagePosting extends PostingBase {
  readonly kind: "shortage";
  readonly shrinkageAccount: string;
  readonly consumptions: readonly FifoConsumption[];
  readonly layers: readonly InventoryLayerRemaining[];
}
/** D755: Dr the current inventory account (fixed on the new layer) / Cr overage. */
export interface SurplusPosting extends PostingBase {
  readonly kind: "surplus";
  readonly inventoryAccount: string;
  readonly overageAccount: string;
  readonly source: "manual" | "latestLayer";
  readonly layerSequence: number | null;
}
export type CountPosting = ShortagePosting | SurplusPosting;

/** What checks 6–8 read: product configs effective on the accounting date, and layers. */
export interface CountPostingInput {
  readonly lines: readonly CountDifferenceLine[];
  readonly configs: ReadonlyMap<string, TradeConfig<"tradeProduct">>;
  readonly latest: ReadonlyMap<string, LatestLayer>;
  readonly openLayers: readonly InventoryLayer[];
}

/** The first 20 products of a rejection and how many there are in all (D803). */
export const productParams = (products: readonly string[]) => ({
  products: products.slice(0, 20).join(","),
  total: String(products.length),
});
const rejectProducts = (
  code: TradeInventoryReason,
  lines: readonly CountDifferenceLine[],
  extra = {},
) => {
  if (lines.length)
    throw new TradeInventoryError(code, "lines", {
      ...productParams(lines.map((line) => line.product)),
      ...extra,
    });
};

/** §16.4–§16.6, checks 6 (accounts), 7 (surplus cost) and 8 (stock) in that order. */
export function countPostings(input: CountPostingInput): CountPosting[] {
  const { lines, configs } = input;
  const data = (line: CountDifferenceLine) => configs.get(line.product)?.data;
  const lacks = (kind: CountDifferenceLine["kind"], account: "shrinkage" | "overage") =>
    lines.filter(
      (line) =>
        line.kind === kind && !(data(line)?.[`${account}Account`] && data(line)?.inventoryAccount),
    );
  rejectProducts(INVENTORY_COUNT_ACCOUNT_MISSING, lacks("shortage", "shrinkage"), {
    account: "shrinkage",
  });
  rejectProducts(INVENTORY_COUNT_ACCOUNT_MISSING, lacks("surplus", "overage"), {
    account: "overage",
  });
  const costs = new Map(
    lines
      .filter((line) => line.kind === "surplus")
      .map((line) => [line.lineNo, costOfSurplus(line, input.latest)] as const),
  );
  rejectProducts(
    INVENTORY_COUNT_COST_MISSING,
    lines.filter((line) => costs.get(line.lineNo)?.missing),
  );
  return lines.map((line) => {
    const product = required(data(line) ?? null);
    const base = { ...line, dimensions: product.defaultDimensions };
    if (line.kind === "shortage")
      return shortagePosting(base, required(product.shrinkageAccount ?? null), input.openLayers);
    const cost = required(pricedCost(costs.get(line.lineNo)));
    return {
      ...base,
      kind: "surplus",
      costMinor: cost.costMinor,
      inventoryAccount: required(product.inventoryAccount ?? null),
      overageAccount: required(product.overageAccount ?? null),
      source: cost.source,
      layerSequence: cost.source === "latestLayer" ? cost.layerSequence : null,
    };
  });
}

const costOfSurplus = (line: CountDifferenceLine, latest: ReadonlyMap<string, LatestLayer>) =>
  surplusCost({
    quantityMicros: line.quantityMicros,
    manualCostMinor: line.surplusCostMinor,
    latestLayer: latest.get(line.product) ?? null,
  });
const pricedCost = (cost: SurplusCost | undefined) => (cost && !cost.missing ? cost : null);

/** C3: a shortage is FIFO `consume` of the product's open layers, refused when they run short. */
function shortagePosting(
  base: Omit<PostingBase, "costMinor">,
  shrinkageAccount: string,
  openLayers: readonly InventoryLayer[],
): ShortagePosting {
  const layers = openLayers.filter((layer) => layer.product === base.product);
  const result = shortagePlan(layers, base.quantityMicros);
  if (!result.ok)
    throw new TradeInventoryError(INSUFFICIENT_STOCK, `lines.${base.lineNo - 1}.countedQuantity`, {
      product: base.product,
      availableQuantity: formatMicros(BigInt(result.availableMicros)),
      requiredQuantity: formatMicros(BigInt(result.requiredMicros)),
    });
  const taken = new Set(result.issue.consumptions.map((consumption) => consumption.layerSequence));
  return {
    ...base,
    kind: "shortage",
    costMinor: result.issue.costMinor,
    shrinkageAccount,
    consumptions: result.issue.consumptions,
    layers: result.layers
      .filter((layer) => taken.has(layer.sequence))
      .map(({ sequence, remainingQuantityMicros, remainingCostMinor }) => ({
        company: layers[0].company,
        sequence,
        remainingQuantityMicros,
        remainingCostMinor,
      })),
  };
}

type Amount = readonly [account: string, dimensions: DimensionMap, debitPositiveMinor: number];
const amountsOf = (posting: CountPosting): Amount[] =>
  posting.kind === "surplus"
    ? [
        [posting.inventoryAccount, posting.dimensions, posting.costMinor],
        [posting.overageAccount, posting.dimensions, -posting.costMinor],
      ]
    : [
        [posting.shrinkageAccount, posting.dimensions, posting.costMinor],
        ...posting.consumptions.map(
          (taken): Amount => [taken.inventoryAccount, posting.dimensions, -taken.costMinor],
        ),
      ];

/** D662, D648, D809: one line per direction, account and dimensions, never netted; ≤ 500. */
export function groupedJournalLines(postings: readonly CountPosting[], scale: number) {
  const groups = new Map<string, { account: string; dimensions: DimensionMap; minor: number }>();
  for (const posting of postings)
    for (const [account, dimensions, minor] of amountsOf(posting)) {
      const key = canonicalJson([posting.kind, account, dimensions]);
      const group = groups.get(key) ?? { account, dimensions, minor: 0 };
      groups.set(key, { ...group, minor: group.minor + minor });
    }
  const lines = [...groups.entries()]
    .filter(([, group]) => group.minor !== 0)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(
      ([, { account, dimensions, minor }]): JournalInputLine => ({
        account,
        debit: minor > 0 ? formatMinor(minor, scale) : "",
        credit: minor < 0 ? formatMinor(-minor, scale) : "",
        dimensions,
        suspense: null,
      }),
    );
  if (lines.length > COUNT_JOURNAL_LINE_LIMIT)
    throw new TradeInventoryError(INVENTORY_COUNT_JOURNAL_TOO_LARGE, "lines", {
      lines: String(lines.length),
      limit: String(COUNT_JOURNAL_LINE_LIMIT),
    });
  return lines;
}

export interface CountJournalInput {
  readonly draftId: string;
  readonly number: string;
  readonly accountingDate: string;
  readonly lines: readonly JournalInputLine[];
  /** The approval journal a cancellation reverses; null for an approval. */
  readonly reverses: string | null;
}

/** §16.9, §16.11: the count journal through the TRADE adapter (periods `trade`, `tax`). */
export function planCountJournal(
  journals: JournalService,
  repo: InventoryCountScope,
  company: Company,
  input: CountJournalInput,
): Promise<JournalPreview> {
  const cancel = input.reverses !== null;
  return journals.adapter("TRADE").plan(
    repo,
    company.code,
    {
      id: input.draftId,
      revision: 0,
      sourceRef: `${cancel ? "INVENTORY-COUNT-CANCEL" : "INVENTORY-COUNT"}:${input.number}`,
      date: input.accountingDate,
      documentDate: input.accountingDate,
      taxDate: input.accountingDate,
      memo: `${cancel ? "取消盘点" : "盘点"} ${input.number}`,
      kind: "normal",
      operation: cancel ? "reverse" : "journal",
      originalId: input.reverses,
      headerDimensions: {},
      lines: [...input.lines],
    },
    [],
  );
}
