// AI-15 (D995): the inventory item's ✦ button, lazily loaded by `InventoryDetail` so the
// inventory route adds no first-screen preload entry (D454) and `InterpretButton` keeps its
// minified export for every other importer.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";
import { localToday } from "../ui/this-month.ts";

const labels = { zh: "AI 解读这项存货", en: "Interpret this item" } as const;

type Props = {
  company: string;
  product: string;
  /** The ledger's as-of day, or "" for now. */
  asOf: string;
  teaching: boolean;
  language: Language;
};

export default function InventoryInterpretButton({
  company,
  product,
  asOf,
  teaching,
  language,
}: Props) {
  const day = asOf || localToday();
  const scope = asOf
    ? { kind: "inventoryItem" as const, product, asOf }
    : { kind: "inventoryItem" as const, product };
  return (
    <InterpretButton
      target={{ company, month: day.slice(0, 7), scope }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
