import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { refetchFirstPage } from "../fx/fx-api.ts";
import type { PreviewPage } from "./preview-result.tsx";
import { type Scope, keys, postConfirm, postPreview, reasonOf } from "./revaluation-api.ts";
import { useAction } from "./use-action.ts";

export type Choice = { scope: Scope; date: string };

/** D821 15, 16, D828: the shown preview page for the chosen scope and day, and its actions. */
export function useRevaluationRun(company: string, { scope, date }: Choice) {
  const client = useQueryClient();
  const [shown, setShown] = useState<(Choice & PreviewPage) | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const { busy, failure, act, retry } = useAction();
  const page = shown?.scope === scope && shown.date === date ? shown : null;
  const input = { scope, revaluationDate: date };
  const dropStale = (error: unknown) => reasonOf(error) === "FX_RATE_STALE" && setShown(null);
  const runPreview = () =>
    act(
      () => postPreview(company, input),
      (next) => {
        setShown({ scope, date, preview: next, offset: 0 });
        setConfirmed(null);
      },
    );
  /** A changed plan (FX_RATE_STALE) drops the pages; [Preview] starts again at page 1. */
  const nextPage = ({ preview: { fingerprint, objects }, offset }: PreviewPage, cursor: string) =>
    act(
      () => postPreview(company, { ...input, cursor, fingerprint }),
      (next) => setShown({ scope, date, preview: next, offset: offset + objects.length }),
      dropStale,
    );
  const confirm = (fingerprint: string) =>
    act(
      () => postConfirm(company, { ...input, fingerprint }),
      (receipt) => {
        setShown(null);
        setConfirmed(receipt.runId);
        void refetchFirstPage(client, keys.runs(company));
      },
      dropStale,
    );
  return { busy, failure, retry, page, confirmed, runPreview, nextPage, confirm };
}
