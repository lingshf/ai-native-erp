import {
  CASH_FORECAST_DEFAULT_WEEKS,
  type CashForecastForm,
  type CashForecastResultDto,
  cashForecastAssumptions,
  cashForecastIssues,
  cashForecastKey,
  cashForecastResultSchema,
} from "@erp/core/contracts/cash-forecast";
import { useCallback, useEffect, useRef, useState } from "react";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";

/** Why a read gave no forecast: an amount beyond the domain (422), no period before, or other. */
export type FailureKind = "range" | "period" | "other";
type Read = {
  /** The last committed forecast; it is current only while its key is the form's. */
  readonly result?: CashForecastResultDto;
  readonly failure?: { readonly key: string; readonly kind: FailureKind };
  /** The last commit was a re-read of the same key whose snapshot changed. */
  readonly updated: boolean;
};

export const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const initialForm = (): CashForecastForm => ({
  month: thisMonth(),
  weeks: String(CASH_FORECAST_DEFAULT_WEEKS),
  arDelay: "0",
  apDelay: "0",
  overdue: "firstWeek",
});

/** A forecast's business key: its company and the canonical assumptions it echoes. */
export const resultKey = (result: CashForecastResultDto) =>
  cashForecastKey(result.company, result.assumptions);

type Key = [company: string, month: string, weeks: number, ar: number, ap: number, overdue: string];

/** The GET for a business key; the key holds the company and the canonical assumptions. */
function requestForecast(key: string, signal: AbortSignal) {
  const [company, month, weeks, arDelay, apDelay, overdue] = JSON.parse(key) as Key;
  const query = new URLSearchParams({
    company,
    month,
    weeks: String(weeks),
    arDelay: String(arDelay),
    apDelay: String(apDelay),
    overdue,
  });
  return masterRequest(`/api/v1/cash-forecast?${query}`, cashForecastResultSchema, { signal });
}

function failureKind(error: unknown): FailureKind {
  if (!(error instanceof MasterDataFailure)) return "other";
  const params = error.detail?.params as Record<string, unknown> | undefined;
  if (error.status === 422 && params?.reason === "amount_range") return "range";
  return error.status === 400 && params?.field === "month" ? "period" : "other";
}

/**
 * FG27-A (D1185): the form and its forecast. Every read has a request number; a response is
 * committed only when it is the latest read and its echoed company and assumptions are the
 * current form's, so a stale or out-of-order response (h′) is dropped. A valid key without a
 * committed result or failure is calculating: the old table is not current (g′).
 */
export function useCashForecast(company: string) {
  const [form, setForm] = useState(initialForm);
  const [read, setRead] = useState<Read>({ updated: false });
  const assumptions = cashForecastAssumptions(form);
  const key = assumptions && cashForecastKey(company, assumptions);
  const latest = useRef(0);
  const wanted = useRef(key);
  const committed = useRef<string | undefined>(undefined);
  const aborter = useRef<AbortController | undefined>(undefined);

  const load = useCallback((target: string) => {
    const number = ++latest.current;
    const controller = new AbortController();
    aborter.current = controller;
    const owns = () => number === latest.current && target === wanted.current;
    requestForecast(target, controller.signal).then(
      (result) => {
        if (!owns() || resultKey(result) !== target) return;
        setRead((before) => ({
          result,
          updated:
            before.result !== undefined &&
            resultKey(before.result) === target &&
            before.result.snapshot !== result.snapshot,
        }));
      },
      (error: unknown) => {
        if (!owns() || controller.signal.aborted) return;
        setRead((before) => ({ ...before, failure: { key: target, kind: failureKind(error) } }));
      },
    );
  }, []);

  useEffect(() => {
    wanted.current = key;
  }, [key]);
  useEffect(() => {
    committed.current = read.result && resultKey(read.result);
  }, [read.result]);
  useEffect(() => {
    if (key !== undefined && key !== committed.current) load(key);
  }, [key, load]);
  useEffect(() => () => aborter.current?.abort(), []);

  const failure = read.failure?.key === key ? read.failure : undefined;
  const current =
    read.result && !failure && resultKey(read.result) === key ? read.result : undefined;
  return {
    form,
    issues: cashForecastIssues(form),
    /** The forecast of the form as it stands, or undefined. */
    current,
    /** The last committed forecast, current or not. */
    committed: read.result,
    failure: failure?.kind,
    calculating: key !== undefined && !current && !failure,
    updated: current !== undefined && read.updated,
    set: (field: keyof CashForecastForm, value: string) =>
      setForm((before) => ({ ...before, [field]: value })),
    refresh: () => key !== undefined && load(key),
    valid: key !== undefined,
  };
}

export type CashForecastState = ReturnType<typeof useCashForecast>;
