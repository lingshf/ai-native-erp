import { dimensionTextResources } from "../../../../../web/src/dimensions/dimension-text.ts";
import { tradeReportTextResources } from "../../../../../web/src/trade-reports/trade-report-text.ts";
import { resources } from "../../../../../web/src/ui/index.ts";

// Every label the pages can show: the entry labels plus the route-local text REFAC-47 moved out
// of them, so the smoke checks keep covering the trade report, admission and dimension pages.
export const smokeResources: Record<"zh" | "en", Readonly<Record<string, string>>> = {
  zh: { ...resources.zh, ...tradeReportTextResources.zh, ...dimensionTextResources.zh },
  en: { ...resources.en, ...tradeReportTextResources.en, ...dimensionTextResources.en },
};
