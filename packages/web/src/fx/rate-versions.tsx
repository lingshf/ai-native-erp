import type { FxRateDto } from "@erp/core/contracts/fx";
import type { FxText } from "../ui/fx-labels.ts";
import { Failure } from "./fx-parts.tsx";
import {
  type InterpretSettings,
  RateInterpretCell,
  RateInterpretNotices,
} from "./rate-interpret.tsx";
import { rateInterpretWords } from "./rate-interpret-words.ts";
import { type RateInterpret, useRateInterpret } from "./use-rate-interpret.ts";
import { correctedBy, type useRates } from "./use-rates.ts";

type Rates = ReturnType<typeof useRates>;
const muted = { color: "var(--color-text-muted)" };

/** Older versions stay visible, greyed and labelled in words, never by colour alone (§11). */
type RowProps = { t: FxText; row: FxRateDto; highest: Rates["highest"] };
type AiProps = { ai: RateInterpret; settings: InterpretSettings };

function RateRow({ t, row, highest, ...ai }: RowProps & AiProps) {
  const by = correctedBy(row, highest);
  return (
    <tr style={by === null ? undefined : muted}>
      <td>{row.validFrom}</td>
      <td className="num">v{row.version}</td>
      <td className="num">{row.rate}</td>
      <td className="num">{row.factor}</td>
      <td>{row.recordedAt}</td>
      <td>{row.note}</td>
      <td>{by === null ? t("fx.current") : t("fx.corrected", { n: by })}</td>
      <RateInterpretCell {...ai} row={row} />
    </tr>
  );
}

const columns = [
  "fx.validFrom",
  "fx.version",
  "fx.rate",
  "fx.factor",
  "fx.recordedAt",
  "fx.note",
  "fx.status",
] as const;

type Props = {
  t: FxText;
  rates: Rates;
  empty: string;
  /** The company and filter the list belongs to: a row's ✦ is keyed by both (D1105 §5). */
  company: string;
  list: string;
  settings: InterpretSettings;
};

/**
 * The versions of one type and currency, 100 a page; [Next page] appends the next 100. Each row has
 * its ✦ (AI-28); the notices above the table follow the open panel.
 */
export function RateVersions({ t, rates, empty, company, list, settings }: Props) {
  const ai = useRateInterpret(company, list, rates);
  const { pages, rows, highest } = rates;
  if (pages.isPending) return <p role="status">{t("master.loading")}</p>;
  if (pages.isError) return <Failure t={t} onRetry={() => void pages.refetch()} />;
  if (rows.length === 0) return <p role="status">{empty}</p>;
  return (
    <>
      <RateInterpretNotices ai={ai} settings={settings} />
      <div className="grid-wrap">
        <table className="grid" aria-label={t("fx.rates")}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key} scope="col">
                  {t(key)}
                </th>
              ))}
              <th scope="col">{rateInterpretWords[settings.language].column}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <RateRow key={ai.keyOf(row)} {...{ t, row, highest, ai, settings }} />
            ))}
          </tbody>
        </table>
      </div>
      {pages.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {t("fx.nextPage")}
        </button>
      )}
    </>
  );
}
