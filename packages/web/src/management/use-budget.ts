import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type BudgetSaveRequestDto,
  budgetActualSchema,
  type BudgetViewDto,
  budgetViewSchema,
} from "@erp/core/contracts/budgets";
import { masterRequest } from "../master-data-client.ts";
import type { BudgetCandidate } from "./budget-ai-draft.tsx";
import { type BudgetDraft, savedDraft } from "./budget-model.ts";

const monthQuery = (company: string, month: string) =>
  `company=${encodeURIComponent(company)}&month=${encodeURIComponent(month)}`;

/** FAMA-08 (D861): the month's saved budget and the budgetable accounts, read only. */
export function useBudgetView(company: string, month: string) {
  return useQuery({
    queryKey: ["budget", company, month],
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/ma/budgets?${monthQuery(company, month)}`, budgetViewSchema, {
        signal,
      }),
  });
}

/** FAMA-08 (D861): budget against the month's adjusted actual, read only. */
export function useBudgetActual(company: string, month: string) {
  return useQuery({
    queryKey: ["budget-actual", company, month],
    meta: { company },
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/ma/budget-actual?${monthQuery(company, month)}`, budgetActualSchema, {
        signal,
      }),
  });
}

/** Replaces the whole month under its revision; on success both reads are fetched again. */
export function useBudgetSave() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: BudgetSaveRequestDto) =>
      masterRequest("/api/v1/ma/budgets", budgetViewSchema, { method: "PUT", body: request }),
    onSuccess: (_view, request) => reload(client, request.company, request.month),
  });
}

export type BudgetSave = ReturnType<typeof useBudgetSave>;

export function reload(
  client: ReturnType<typeof useQueryClient>,
  company: string,
  month: string,
): Promise<unknown> {
  return Promise.all([
    client.invalidateQueries({ queryKey: ["budget", company, month] }),
    client.invalidateQueries({ queryKey: ["budget-actual", company, month] }),
  ]);
}

/** The typed cells and which of them an AI candidate filled; restore goes back to what is stored. */
export function useBudgetCells(view: BudgetViewDto) {
  const [draft, setDraft] = useState<BudgetDraft>(() => savedDraft(view));
  const [aiCodes, setAiCodes] = useState<ReadonlySet<string>>(new Set());
  const setCell = (code: string, value: string) => {
    setDraft((current) => ({ ...current, [code]: value }));
    setAiCodes((current) => new Set([...current].filter((item) => item !== code)));
  };
  const fill = (candidate: BudgetCandidate) => {
    setDraft((current) => ({
      ...current,
      ...Object.fromEntries(candidate.rows.map((row) => [row.account, row.amount])),
    }));
    setAiCodes(new Set(candidate.rows.map((row) => row.account)));
  };
  const restore = (stored: BudgetViewDto | undefined) => {
    if (stored) setDraft(savedDraft(stored));
    setAiCodes(new Set());
  };
  return { draft, aiCodes, setCell, fill, restore };
}
