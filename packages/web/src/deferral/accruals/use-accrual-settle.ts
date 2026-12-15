import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { SignedConfirm } from "../deferral-api.ts";
import { type SettleAction, conflictOf, confirmSettle, previewSettle } from "./accrual-api.ts";
import { useSingleFlight } from "./use-single-flight.ts";

/**
 * §9 [Generate reversal] / [Void]: nothing to edit, so the way back from a refusal is a new
 * preview. Each successful preview brings a fresh command key; a 409 clears that preview and its
 * fingerprint, so [Confirm] waits for the next one. A confirm whose answer was lost is retried
 * with the same key and fingerprint, and the service replays its receipt.
 */
export function useAccrualSettle(company: string, id: string, onDone: () => void) {
  const [action, setAction] = useState<SettleAction | null>(null);
  const [signed, setSigned] = useState<SignedConfirm | null>(null);
  const preview = useMutation({
    mutationFn: (asked: SettleAction) => previewSettle(company, id, asked),
    onSuccess: ({ fingerprint }) => setSigned({ fingerprint, commandKey: crypto.randomUUID() }),
  });
  const once = useSingleFlight();
  const confirm = useMutation({
    mutationFn: (sent: { action: SettleAction; signed: SignedConfirm }) =>
      confirmSettle(company, id, sent.action, sent.signed),
    onSuccess: () => {
      setAction(null);
      onDone();
    },
    onError: (error) => {
      if (!conflictOf(error)) return;
      setSigned(null);
      preview.reset();
    },
  });
  const ask = (asked: SettleAction) => {
    setAction(asked);
    setSigned(null);
    confirm.reset();
    preview.mutate(asked);
  };
  const busy = preview.isPending || confirm.isPending;
  return {
    action,
    entry: signed ? preview.data : undefined,
    error: confirm.error ?? preview.error,
    busy,
    canConfirm: signed !== null && !busy,
    ask,
    cancel: () => {
      setAction(null);
      setSigned(null);
      preview.reset();
      confirm.reset();
    },
    confirm: () => {
      if (action && signed) once(() => confirm.mutateAsync({ action, signed }));
    },
    retry: () => {
      const sent = confirm.variables;
      if (confirm.isError && sent) once(() => confirm.mutateAsync(sent));
      else if (action) ask(action);
    },
  };
}

export type AccrualSettle = ReturnType<typeof useAccrualSettle>;
