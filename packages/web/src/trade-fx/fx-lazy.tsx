import { type QueryClient, useQuery } from "@tanstack/react-query";
import type { ComponentProps, ComponentType } from "react";
import { label, type Language } from "../ui/index.ts";

// FX-08b (D830): the one boundary to the FX entry chunk (fx-entry.ts). Entry pages import from
// here only; the chunk loads when a page needs it — a foreign currency, an opened currency picker,
// an FX rejection or an FX result — and never on the accounting-currency path.
// The FX rejection classification is tiny and rides along with the boundary.
export { fxProblem, type FxProblem } from "./fx-problem.ts";
export type FxEntry = typeof import("./fx-entry.ts");

// One query holds the chunk for the page, so a failed load shows [Retry] wherever FX content was
// expected and one retry (or a later successful load) clears every such place.
const fxQuery = {
  queryKey: ["fx-entry"],
  queryFn: () => import("./fx-entry.ts"),
  retry: false,
} as const;

/** Loads the chunk through the shared query; a failure rejects and marks the query failed. */
export const loadFxEntry = (client: QueryClient) => client.fetchQuery(fxQuery);

const useFxQuery = (needed: boolean) => useQuery({ ...fxQuery, enabled: needed });

/** The FX entry chunk once `needed`; undefined until it has loaded. */
export const useFxEntry = (needed: boolean) => useFxQuery(needed).data;

/** A read failure with [Retry], in the shared copy so it needs nothing from the chunk. */
export function FxRetry({ language, onRetry }: { language: Language; onRetry: () => void }) {
  return (
    <p role="alert" className="ui-error-text">
      {label(language, "master.error")}{" "}
      <button type="button" className="btn btn-secondary" onClick={onRetry}>
        {label(language, "master.retry")}
      </button>
    </p>
  );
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

/** A component of the chunk: nothing while the chunk loads, [Retry] if it failed to load. */
function fxPart<K extends Part>(name: K) {
  // biome-ignore lint/correctness/noComponentHookFactories: called once per part at module level below, so each component is stable.
  return function FxPart(props: PartProps<K>) {
    const query = useFxQuery(true);
    const Component = query.data?.[name] as ComponentType<object> | undefined;
    if (Component) return <Component {...(props as object)} />;
    const { language } = props as { language: Language };
    return query.isError ? (
      <FxRetry language={language} onRetry={() => void query.refetch()} />
    ) : null;
  };
}

export const FxProblemBar = fxPart("FxProblemBar");
export const FxProblemText = fxPart("FxProblemText");
export const CurrencyChangeDialog = fxPart("CurrencyChangeDialog");
export const SettlementFxSummary = fxPart("SettlementFxSummary");
export const AdvanceFxSummary = fxPart("AdvanceFxSummary");
export const InvoiceFxSummary = fxPart("InvoiceFxSummary");
export const RealizedKpi = fxPart("RealizedKpi");
