import type { Language } from "../ui/index.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";

type RealizedEffect = "gain" | "loss" | "none";

/**
 * FX-08a/08b (design decisions 4 and 5), FX-14 (D896): realized gains and losses summed apart in
 * the accounting currency by the direction the server booked them in, never guessed from a sign
 * and never netted (they post to different accounts). Each is named in words, not by colour
 * alone, and shown only when it is not zero.
 */
export function RealizedKpi(props: {
  language: Language;
  money: (minor: number) => string;
  items: readonly { realizedAccMinor: number; realizedEffect: RealizedEffect }[];
}) {
  const { language, money, items } = props;
  const total = (effect: RealizedEffect) =>
    items.reduce(
      (sum, item) => (item.realizedEffect === effect ? sum + Math.abs(item.realizedAccMinor) : sum),
      0,
    );
  const kpis = [
    { label: "tfx.realizedGain", minor: total("gain") },
    { label: "tfx.realizedLoss", minor: total("loss") },
  ] as const;
  return kpis
    .filter((kpi) => kpi.minor !== 0)
    .map((kpi) => (
      <div className="kpi" key={kpi.label}>
        <dt className="label">{fxLabel(language, kpi.label)}</dt>
        <dd className="value">{money(kpi.minor)}</dd>
      </div>
    ));
}
