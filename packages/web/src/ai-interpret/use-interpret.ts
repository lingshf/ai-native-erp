import { useEffect, useRef, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import {
  aiInterpretResultSchema,
  type AiInterpretRequestDto,
  type AiInterpretResultDto,
} from "@erp/core/contracts/ai-interpret";
import { masterRequest } from "../master-data-client.ts";

/** What a page asks to interpret; the panel adds the question, teaching flag and language. */
export type InterpretTarget = Pick<AiInterpretRequestDto, "company" | "month" | "scope">;
type Settings = Pick<AiInterpretRequestDto, "teaching" | "language">;

/**
 * AI-04 (D852): the interpret panel state. The status is read once per opening; until it answers,
 * or without an `interpret` mode, nothing can be sent. A page remounts the panel for a new target.
 */
export function useInterpret(target: InterpretTarget, settings: Settings) {
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AiInterpretResultDto | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const ready = typeof status === "object" && status.modes.includes("interpret");
  const fits = question.trim().length <= 500;
  async function send() {
    if (active.current || !ready || !fits) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setResult(null);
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
