import { dimensionTextResources } from "../../../../../web/src/dimensions/dimension-text.ts";
import { tradeReportTextResources } from "../../../../../web/src/trade-reports/trade-report-text.ts";
import { resources } from "../../../../../web/src/ui/index.ts";

// Text the other language would show but this one must not: label values (and the literal
// parts of templates) that differ between the two dictionaries. REFAC-47 moved the trade report
// and dimension text out of the entry labels; it is merged back in so the smoke keeps covering it.
const smokeResources = {
  zh: { ...resources.zh, ...tradeReportTextResources.zh, ...dimensionTextResources.zh },
  en: { ...resources.en, ...tradeReportTextResources.en, ...dimensionTextResources.en },
};

export function foreignLabels(language: "zh" | "en") {
  const own: Record<string, string> = smokeResources[language];
  const other: Record<string, string> = smokeResources[language === "zh" ? "en" : "zh"];
  const ownValues = new Set(Object.values(own));
  const foreign = new Set<string>();
  for (const [key, value] of Object.entries(other)) {
    if (value === own[key]) continue;
    for (const part of value.split(/\{[^{}]+\}/u)) {
      const text = part.trim();
      if (/\p{L}{2}/u.test(text) && !ownValues.has(text)) foreign.add(text);
    }
  }
  return [...foreign];
}
