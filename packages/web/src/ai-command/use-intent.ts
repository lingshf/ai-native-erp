import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import { aiIntentResultSchema, type AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

/**
 * AI-02 (D851): the command bar state. The status is read once per opening; until it answers, or if
 * it fails, the bar is not ready. The company defaults to the page's `?company=`, else the first.
 */
export function useIntent() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const companies = useCompanies();
  const [chosen, setChosen] = useState(params.get("company") ?? "");
  const company =
    companies.items.find((item) => item.code === chosen)?.code ?? companies.items[0]?.code ?? "";
  const [month, setMonthValue] = useState(thisMonth);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  // A candidate belongs to the company and month it was asked for; any other scope hides it.
  const result =
    answer && answer.company === company && answer.month === month ? answer.result : null;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const provider = typeof status === "object" ? status.provider : undefined;
  const ready = typeof status === "object" && status.modes.includes("intent");
  const monthValid = /^\d{4}-\d\d$/u.test(month);
  async function send() {
    if (active.current || !ready || !company || !monthValid || !prompt.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setAnswer(null);
    try {
      const body = { company, month, prompt };
      const value = await masterRequest("/api/v1/ai/intent", aiIntentResultSchema, {
        method: "POST",
        body,
        signal: controller.signal,
      });
      if (active.current === controller) setAnswer({ company, month, result: value });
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
  function setCompany(value: string) {
    setAnswer(null);
    setChosen(value);
  }
  function setMonth(value: string) {
    setAnswer(null);
    setMonthValue(value);
  }
  return {
    provider,
    loading: status === undefined,
    off: status !== undefined && !ready,
    ready,
    sendable: ready && !pending && !!company && monthValid && !!prompt.trim(),
    companies: companies.items,
    company,
    setCompany,
    month,
    setMonth,
    prompt,
    setPrompt,
    result,
    resultCompany: result ? answer?.company : undefined,
    pending,
    error: error ?? companies.error ?? undefined,
    send,
    cancel,
  };
}
export type IntentState = ReturnType<typeof useIntent>;
type Answer = { company: string; month: string; result: AiIntentResultDto };

/** The first page of companies, shared with the pages through the same `["companies"]` query. */
function useCompanies() {
  const query = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  return { items: query.data?.pages.flatMap((page) => page.items) ?? [], error: query.error };
}
