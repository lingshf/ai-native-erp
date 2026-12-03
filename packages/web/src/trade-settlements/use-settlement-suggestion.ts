import { useEffect, useRef, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import {
  type AiSettlementSuggestViewDto,
  aiSettlementSuggestView,
} from "@erp/core/contracts/ai-settlement-suggest-view";
import { masterRequest } from "../master-data-client.ts";
import type { Language } from "../ui/index.ts";
import type { SettlementContext } from "./settlement-commands.ts";
/**
 * Status once per opening; one request at a time; a cancelled or unmounted request is dropped. Each
 * answer keeps the side/party/currency it was asked for and shows only while the draft still has
 * that scope, so a late or stale answer can never reach another draft.
 */
export function useSuggestion({ company, command }: SettlementContext, language: Language) {
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(command.accountingDate);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<{ scope: string; value: AiSettlementSuggestViewDto }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const ready = typeof status === "object" && status.modes.includes("match");
  const scope = `${command.side}|${command.party}|${command.currency}`;
  const result = answer?.scope === scope ? answer.value : null;
  const sendable = ready && !pending && amount.trim() !== "" && date !== "";
  async function send() {
    if (active.current || !sendable) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setAnswer(undefined);
    try {
      const { side, party, currency } = command;
      const asked = scope;
      const note = prompt.trim() ? { prompt: prompt.trim() } : {};
      const body = { company: company.code, side, party, currency, date, amount, language };
      const value = await masterRequest("/api/v1/ai/settlement-suggest", aiSettlementSuggestView, {
        method: "POST",
        body: { ...body, amount: amount.trim(), ...note },
        signal: controller.signal,
      });
      if (active.current === controller) setAnswer({ scope: asked, value });
    } catch (failure) {
      if (active.current === controller) setError(failure);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    setPending(false);
  }
  return {
    demo: typeof status === "object" && status.provider === "demo",
    off: status !== undefined && !ready,
    sendable,
    ...{ amount, setAmount, date, setDate, prompt, setPrompt },
    ...{ result, pending, error, send, cancel },
  };
}
