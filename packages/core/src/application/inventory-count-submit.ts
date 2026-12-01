// INV-17a (D808): submit — the count's shape and products checked, then the book quantity on the
// count date kept on every line (D753, §16.3). Relative imports only.
import type { Company } from "../domain/master-data.ts";
import { decimal } from "../domain/trade-calculation-values.ts";
import { tradeDocumentError } from "../domain/trade-documents.ts";
import { tradeEffective } from "../domain/trade-master.ts";
import type {
  InventoryCountLine,
  InventoryCountRecord,
  InventoryCountScope,
  SubmitInventoryCount,
} from "./inventory-count-repository.ts";
import type { JournalTools } from "./journals.ts";
import { INVENTORY_COUNT_PRODUCT_INVALID, TradeInventoryError } from "./trade-inventory-errors.ts";

/** INV-17 decision 1: a count has 1 to 2,000 lines. */
export const COUNT_LINE_LIMIT = 2000;

/** D753, §16.3: a count line keeps the book quantity on the count date. */
export async function submitCount(
  repo: InventoryCountScope,
  tools: JournalTools,
  company: Company,
  command: SubmitInventoryCount,
): Promise<InventoryCountRecord | null> {
  const commandHash = tools.hash(["inventory-count-submit-v1", command]);
  const existing = await repo.readCount(company.code, command.countId);
  if (existing) {
    if (existing.commandHash !== commandHash) tradeDocumentError("countId", "idempotency", true);
    return existing;
  }
  const products = command.lines.map((line) => line.product);
  await requireStockProducts(repo, company.code, products, command.countDate);
  const book = await repo.bookAsOf(company.code, products, command.countDate);
  const lines = command.lines.map((line, index) =>
    countLine(line, index, book.get(line.product) ?? 0, company),
  );
  const { countId, countDate, note } = command;
  const number = await repo.nextCountNumber(company.code);
  await repo.insertCount(
    {
      company: company.code,
      countId,
      number,
      countDate,
      note,
      commandHash,
      recordedAt: tools.now(),
    },
    lines,
  );
  return repo.readCount(company.code, countId);
}

export function requireCountShape(lines: SubmitInventoryCount["lines"]) {
  if (!lines.length || lines.length > COUNT_LINE_LIMIT) tradeDocumentError("lines", "shape");
  const seen = new Set<string>();
  lines.forEach(({ product }, index) => {
    if (seen.has(product)) tradeDocumentError(`lines.${index}.product`, "duplicate");
    seen.add(product);
  });
}

async function requireStockProducts(
  repo: InventoryCountScope,
  company: string,
  products: readonly string[],
  day: string,
) {
  const configs = await repo.tradeConfigsByCodes(company, "tradeProduct", products);
  const byCode = new Map(configs.map((config) => [config.code, config]));
  products.forEach((product, index) => {
    const config = byCode.get(product);
    // Not `reason`: HTTP returns the error code as params.reason (INV-17b decision 3).
    const productState = !config
      ? "unknown"
      : config.data.type !== "stock"
        ? "notStock"
        : tradeEffective(config, day)
          ? null
          : "inactive";
    if (productState)
      throw new TradeInventoryError(INVENTORY_COUNT_PRODUCT_INVALID, `lines.${index}.product`, {
        product,
        productState,
      });
  });
}

function countLine(
  line: SubmitInventoryCount["lines"][number],
  index: number,
  bookMicros: number,
  company: Company,
): InventoryCountLine {
  const counted = scaled(line.countedQuantity, 6, `lines.${index}.countedQuantity`);
  const cost = line.surplusCost ?? null;
  if (cost !== null && counted <= bookMicros)
    tradeDocumentError(`lines.${index}.surplusCost`, "shape");
  return {
    lineNo: index + 1,
    product: line.product,
    bookQuantityMicros: bookMicros,
    countedQuantityMicros: counted,
    surplusCostMinor:
      cost === null ? null : scaled(cost, company.scale, `lines.${index}.surplusCost`),
  };
}

/** A decimal in scaled units; past 2^53 − 1 SQLite and JSON would silently round it. */
function scaled(value: string, scale: number, path: string): number {
  const units = decimal(value, scale, path);
  if (units > BigInt(Number.MAX_SAFE_INTEGER)) tradeDocumentError(path, "shape");
  return Number(units);
}
