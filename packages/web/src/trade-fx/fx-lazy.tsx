import { type ComponentProps, type ComponentType, useEffect, useState } from "react";

// FX-08b (D829): the one boundary to the FX entry chunk (fx-entry.ts). Entry pages import from
// here only; the chunk loads when a page needs it — a foreign currency, an opened currency picker,
// an FX rejection or an FX result — and never on the accounting-currency path.
// The FX rejection classification is tiny and rides along with the boundary.
export { fxProblem, type FxProblem } from "./fx-problem.ts";
export type FxEntry = typeof import("./fx-entry.ts");

let loaded: FxEntry | undefined;

export function loadFxEntry(): Promise<FxEntry> {
  return import("./fx-entry.ts").then((entry) => {
    loaded = entry;
    return entry;
  });
}

/** The FX entry chunk once `needed`; undefined until it has loaded. */
export function useFxEntry(needed: boolean): FxEntry | undefined {
  const [entry, setEntry] = useState(loaded);
  useEffect(() => {
    if (!needed || entry) return;
    let live = true;
    void loadFxEntry().then((next) => live && setEntry(next));
    return () => {
      live = false;
    };
  }, [needed, entry]);
  return entry;
}

type Part =
  | "FxProblemBar"
  | "FxProblemText"
  | "CurrencyChangeDialog"
  | "SettlementFxSummary"
  | "AdvanceFxSummary"
  | "InvoiceFxSummary"
  | "RealizedKpi";
type PartProps<K extends Part> = ComponentProps<FxEntry[K]>;

/** A component of the chunk, rendered as nothing while the chunk loads. */
function FxPart<K extends Part>({ name, props }: { name: K; props: PartProps<K> }) {
  const Component = useFxEntry(true)?.[name] as ComponentType<object> | undefined;
  return Component ? <Component {...(props as object)} /> : null;
}

export const FxProblemBar = (props: PartProps<"FxProblemBar">) => (
  <FxPart name="FxProblemBar" props={props} />
);
export const FxProblemText = (props: PartProps<"FxProblemText">) => (
  <FxPart name="FxProblemText" props={props} />
);
export const CurrencyChangeDialog = (props: PartProps<"CurrencyChangeDialog">) => (
  <FxPart name="CurrencyChangeDialog" props={props} />
);
export const SettlementFxSummary = (props: PartProps<"SettlementFxSummary">) => (
  <FxPart name="SettlementFxSummary" props={props} />
);
export const AdvanceFxSummary = (props: PartProps<"AdvanceFxSummary">) => (
  <FxPart name="AdvanceFxSummary" props={props} />
);
export const InvoiceFxSummary = (props: PartProps<"InvoiceFxSummary">) => (
  <FxPart name="InvoiceFxSummary" props={props} />
);
export const RealizedKpi = (props: PartProps<"RealizedKpi">) => (
  <FxPart name="RealizedKpi" props={props} />
);
