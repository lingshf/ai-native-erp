import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ruleOf, taxKey } from "./tax-api.ts";
import { type ConfirmResult, type Confirmation, sendConfirmation } from "./tax-writes.ts";

// How the page's panels write: one request at a time, refreshing the company's reads when done.

/**
 * Payment and cancel preview and confirm in one click. `inputs` names the values a click sends:
 * changing them, or leaving, aborts a click that is still previewing, so nothing is posted for
 * values the user has left. A confirm whose answer was lost is kept: [Retry] always sends it again
 * unchanged (same body and idempotency key), and so does the button while the inputs match it.
 */
export function useOneClick(
  inputs: string,
  prepare: (signal: AbortSignal) => Promise<Confirmation>,
  done: (result: ConfirmResult) => void,
  company: string,
) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const previewing = useRef<AbortController | null>(null);
  const kept = useRef<{ inputs: string; confirmation: Confirmation } | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a change of `inputs` is what aborts the click in flight.
  useEffect(
    () => () => {
      if (!previewing.current) return;
      previewing.current.abort();
      previewing.current = null;
      setPending(false);
    },
    [inputs],
  );
  const confirm = async (confirmation: Confirmation) => {
    kept.current ??= { inputs, confirmation };
    const result = await sendConfirmation(confirmation);
    kept.current = null;
    done(result);
    await client.invalidateQueries({ queryKey: taxKey(company) });
  };
  const attempt = async (again: Confirmation | null) => {
    const flight = new AbortController();
    previewing.current = flight;
    setPending(true);
    setError(null);
    try {
      if (!again) kept.current = null;
      const confirmation = again ?? (await prepare(flight.signal));
      if (flight.signal.aborted) return;
      // From here the confirm is posted: its answer is shown whatever the user does next.
      previewing.current = null;
      await confirm(confirmation);
    } catch (failure) {
      if (flight.signal.aborted) return;
      if (ruleOf(failure)) kept.current = null;
      setError(failure);
    } finally {
      if (!flight.signal.aborted) setPending(false);
    }
  };
  return {
    /** The button: resends a lost confirm only while the inputs are the ones it was made for. */
    run: () => attempt(kept.current?.inputs === inputs ? kept.current.confirmation : null),
    /** [Retry]: resends a lost confirm as it was (same body and key), whatever the inputs show now. */
    retry: () => attempt(kept.current?.confirmation ?? null),
    pending,
    error,
  };
}

/**
 * One request at a time with its pending flag and last error. Writes name their company: once
 * done, every read of that company is fetched again.
 */
export function useAction<T>(send: () => Promise<T>, done: (value: T) => void, writes?: string) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = () => {
    setPending(true);
    setError(null);
    send()
      .then((value) => {
        done(value);
        if (writes) return client.invalidateQueries({ queryKey: taxKey(writes) });
      }, setError)
      .finally(() => setPending(false));
  };
  return { run, pending, error, clear: () => setError(null) };
}
