import type { AccrualRequest } from "@erp/core/contracts/accrual";
import {
  accrualCreatedSchema,
  accrualDetailSchema,
  accrualPageSchema,
  accrualPreviewResultSchema,
  accrualSettlePreviewResultSchema,
  accrualSettleReceiptSchema,
} from "@erp/core/contracts/accrual-schema";
import { MasterDataFailure, masterRequest } from "../../master-data-client.ts";
import type { SignedConfirm } from "../deferral-api.ts";

// FG32-B (D1208, D1209) §7: the accrual routes this tab calls, their cache keys and links.
const accrualsPath = (company: string) =>
  `/api/v1/companies/${encodeURIComponent(company)}/accruals`;
const accrualPath = (company: string, id: string) =>
  `${accrualsPath(company)}/${encodeURIComponent(id)}`;

/** §7 D1209 ④: the two ways a pending accrual ends; neither takes any input. */
export type SettleAction = "reverse" | "void";

export const accrualKeys = {
  accruals: (company: string) => ["accruals", company],
  accrual: (company: string, id: string) => ["accrual", company, id],
};

export const fetchAccruals = (company: string, cursor: string | null, signal: AbortSignal) =>
  masterRequest(
    `${accrualsPath(company)}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    accrualPageSchema,
    { signal },
  );
export const fetchAccrual = (company: string, id: string, signal: AbortSignal) =>
  masterRequest(accrualPath(company, id), accrualDetailSchema, { signal });

export const previewAccrual = (company: string, request: AccrualRequest) =>
  masterRequest(`${accrualsPath(company)}/preview`, accrualPreviewResultSchema, {
    method: "POST",
    body: request,
  });
export const createAccrual = (company: string, request: AccrualRequest, signed: SignedConfirm) =>
  masterRequest(accrualsPath(company), accrualCreatedSchema, {
    method: "POST",
    body: { ...request, ...signed },
  });

export const previewSettle = (company: string, id: string, action: SettleAction) =>
  masterRequest(`${accrualPath(company, id)}/${action}/preview`, accrualSettlePreviewResultSchema, {
    method: "POST",
    body: {},
  });
export const confirmSettle = (
  company: string,
  id: string,
  action: SettleAction,
  signed: SignedConfirm,
) =>
  masterRequest(`${accrualPath(company, id)}/${action}`, accrualSettleReceiptSchema, {
    method: "POST",
    body: signed,
  });

/** A 409 as the service sends it: the reason and the field (M or M+1) it is about. */
export function conflictOf(error: unknown): { reason: string; field?: string } | null {
  if (!(error instanceof MasterDataFailure) || error.status !== 409 || !error.detail) return null;
  const { reason, field } = error.detail.params;
  if (typeof reason !== "string") return null;
  return typeof field === "string" ? { reason, field } : { reason };
}

export const accrualsLink = (company: string) =>
  `/deferral-schedules/accruals?${new URLSearchParams({ company })}`;
export const accrualLink = (company: string, id: string) =>
  `/deferral-schedules/accruals/${id}?${new URLSearchParams({ company })}`;
export const newAccrualLink = (company: string) =>
  `/deferral-schedules/accruals/new?${new URLSearchParams({ company })}`;
export const journalLink = (company: string, id: string) =>
  `/journals?${new URLSearchParams({ company, id })}`;
