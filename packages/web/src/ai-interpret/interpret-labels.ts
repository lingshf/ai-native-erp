// AI-04 (D836, D852): interpret panel wording. Only the lazy panel imports this, so the first screen
// and the report route stay within budget; the button's own two words live in interpret-button.tsx.
// Each scope's disclosure matches its §2.1 whitelist row (D832) field for field.
import { interpretLabelsEn } from "./interpret-labels-en.ts";
import { interpretLabelsZh } from "./interpret-labels-zh.ts";

export const interpretLabels = { zh: interpretLabelsZh, en: interpretLabelsEn } as const;
export type InterpretText = (typeof interpretLabels)["zh" | "en"];
