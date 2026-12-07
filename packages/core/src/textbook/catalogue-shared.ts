// FAMA-24 (D992): helpers the FA and MA catalogue files share, moved from catalogue.ts unchanged.
import type { TextbookCatalogueEntry, TextbookStepSummary } from "./catalogue.ts";
import { fa1ServiceCycle as fa1 } from "./fa1-service-cycle.ts";

export const summaries = (steps: readonly TextbookStepSummary[]) =>
  steps.map(({ id, description }) => ({ id, description }));

export const about = ({
  id,
  title,
  references,
}: Pick<TextbookCatalogueEntry, "id" | "title" | "references">) => ({
  id,
  title,
  references,
});
export const fa1Steps = summaries(fa1.steps);
export const { month } = fa1.company;
export const calculator = { month, kind: "calculator", host: null, steps: [] } as const;
