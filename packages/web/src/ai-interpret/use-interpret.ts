import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import {
  aiInterpretResultSchema,
  type AiInterpretRequestDto,
  type AiInterpretResultDto,
} from "@erp/core/contracts/ai-interpret";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";

/** What a page asks to interpret; the panel adds the question, teaching flag and language. */
export type InterpretTarget = Pick<AiInterpretRequestDto, "company" | "month" | "scope">;
type Settings = Pick<AiInterpretRequestDto, "teaching" | "language">;

/**
 * AI-27a (D1106): what a page may observe of its panel. `answered` is the target captured when the
 * adopted answer was sent; `error` is the last send's failure class. An `invalid` reply (the server
 * refused the request, e.g. too large) is "other" and never sets `answered`.
 */
export type PanelState = {
  open: boolean;
  pending: boolean;
  answered: InterpretTarget | null;
  error: "conflict" | "other" | null;
};
/** A page's panel state before its interpret panel opens: closed, nothing sent or answered. */
export const closedPanel: Readonly<PanelState> = Object.freeze({
  open: false,
  pending: false,
  answered: null,
  error: null,
});
export type OnPanel = (state: PanelState) => void;

/**
 * AI-04 (D852): the interpret panel state. The status is read once per opening; until it answers,
 * or without an `interpret` mode, nothing can be sent. A page remounts the panel for a new target.
 */
export function useInterpret(target: InterpretTarget, settings: Settings, onPanel?: OnPanel) {
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AiInterpretResultDto | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  const sent = useRef(target);
  const report = useRef(onPanel);
  report.current = onPanel;
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const answered = result?.status === "answer" ? sent.current : null;
  const failed =
    error instanceof MasterDataFailure && error.status === 409
      ? "conflict"
      : error !== undefined || result?.status === "invalid"
        ? "other"
        : null;
  // Layout effects: the page hears of a state in the same commit that shows it.
  useLayoutEffect(() => {
    report.current?.({ open: true, pending, answered, error: failed });
  }, [pending, answered, failed]);
  useLayoutEffect(
    () => () => report.current?.({ open: false, pending: false, answered: null, error: null }),
    [],
  );
  const ready = typeof status === "object" && status.modes.includes("interpret");
  const fits = question.trim().length <= 500;
  async function send() {
    if (active.current || !ready || !fits) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setResult(null);
    sent.current = target;
    try {
      const asked = question.trim();
      const body = { ...target, ...settings, ...(asked ? { question: asked } : {}) };
      const value = await masterRequest("/api/v1/ai/interpret", aiInterpretResultSchema, {
        method: "POST",
        body,
        signal: controller.signal,
      });
      if (active.current === controller) setResult(value);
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
    sendable: ready && !pending && fits,
    question,
    setQuestion,
    result,
    pending,
    error,
    send,
    cancel,
  };
}
export type InterpretState = ReturnType<typeof useInterpret>;
