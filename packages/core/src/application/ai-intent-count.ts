// AI-11 (D881): a stocktake prompt becomes a count-sheet candidate, dated on the month's last day
// (D888); the lines are checked by the read-only `previewDraft`, which shares submit's checks.
import { type AiIntentContext, type AiIntentCount, intentCountDate } from "@erp/core/domain";
import { previewed } from "./ai-intent-candidates.ts";
import type { InventoryCountLine, InventoryCountService } from "./inventory-counts.ts";

export interface AiIntentCountReads {
  countPreview: InventoryCountService["previewDraft"];
}

/** Book, counted and difference per line; a surplus line needs its cost from the user (§16.5). */
function countPreview(lines: readonly InventoryCountLine[]) {
  const rows = lines.map(({ product, bookQuantityMicros, countedQuantityMicros }) => {
    const differenceMicros = countedQuantityMicros - bookQuantityMicros;
    return {
      product,
      bookQuantityMicros,
      countedQuantityMicros,
      differenceMicros,
      needsSurplusCost: differenceMicros > 0,
    };
  });
  return {
    lines: rows,
    shortageLines: rows.filter((row) => row.differenceMicros < 0).length,
    surplusLines: rows.filter((row) => row.needsSurplusCost).length,
  };
}

/** No count id, number or note: the counts page opens a new draft with its own id. */
export async function countCandidate(
  output: AiIntentCount,
  context: Pick<AiIntentContext, "company" | "period">,
  reads: AiIntentCountReads,
) {
  const draft = {
    countDate: intentCountDate(context.period.month),
    lines: output.lines.map((line) => ({ ...line })),
  };
  const checked = await previewed("count", () =>
    reads.countPreview({ company: context.company.code, ...draft }),
  );
  if ("failed" in checked) return checked.failed;
  return {
    status: "candidate" as const,
    kind: "count" as const,
    target: { page: "inventoryCounts" as const },
    draft,
    preview: countPreview(checked.preview),
    explanation: output.explanation,
  };
}
