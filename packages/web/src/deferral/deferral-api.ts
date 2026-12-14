import type { DeferralScheduleRequest } from "@erp/core/contracts/deferral-schedule";
import {
  deferralCreatedSchema,
  deferralEntryPreviewSchema,
  deferralPeriodReceiptSchema,
  deferralPreviewResultSchema,
  deferralScheduleDetailSchema,
  deferralSchedulePageSchema,
} from "@erp/core/contracts/deferral-schedule-schema";
import { decimalText } from "../management/page-text.ts";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import type { Language } from "../ui/labels.ts";
import { type DeferralKey, deferralEn } from "./deferral-labels-en.ts";

// FG32-A (D1197) §9: the deferral schedule routes this page calls, their cache keys, money text
// and what a refusal says.
const schedulesPath = (company: string) =>
  `/api/v1/companies/${encodeURIComponent(company)}/deferral-schedules`;
const schedulePath = (company: string, id: string) =>
  `${schedulesPath(company)}/${encodeURIComponent(id)}`;

export type PeriodAction = "post" | "reverse";

export const deferralKeys = {
  schedules: (company: string) => ["deferral-schedules", company],
  schedule: (company: string, id: string) => ["deferral-schedule", company, id],
  entry: (company: string, id: string, period: string, action: PeriodAction) => [
    "deferral-entry",
    company,
    id,
    period,
    action,
  ],
};

export const fetchSchedules = (company: string, cursor: string | null, signal: AbortSignal) =>
  masterRequest(
    `${schedulesPath(company)}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    deferralSchedulePageSchema,
    { signal },
  );
export const fetchSchedule = (company: string, id: string, signal: AbortSignal) =>
  masterRequest(schedulePath(company, id), deferralScheduleDetailSchema, { signal });

export const previewSchedule = (company: string, request: DeferralScheduleRequest) =>
  masterRequest(`${schedulesPath(company)}/preview`, deferralPreviewResultSchema, {
    method: "POST",
    body: request,
  });
/** A confirm: the previewed fingerprint and the key a retry of that same confirm resends. */
export type SignedConfirm = { readonly fingerprint: string; readonly commandKey: string };
export const createSchedule = (
  company: string,
  request: DeferralScheduleRequest,
  signed: SignedConfirm,
) =>
  masterRequest(schedulesPath(company), deferralCreatedSchema, {
    method: "POST",
    body: { ...request, ...signed },
  });

const periodPath = (company: string, id: string, period: string, action: PeriodAction) =>
  `${schedulePath(company, id)}/periods/${encodeURIComponent(period)}/${action}`;
export const previewEntry = (
  company: string,
  id: string,
  period: string,
  action: PeriodAction,
  signal: AbortSignal,
) =>
  masterRequest(periodPath(company, id, period, action), deferralEntryPreviewSchema, {
    method: "POST",
    body: {},
    signal,
  });
export const confirmEntry = (
  company: string,
  id: string,
  period: string,
  action: PeriodAction,
  signed: SignedConfirm,
) =>
  masterRequest(periodPath(company, id, period, action), deferralPeriodReceiptSchema, {
    method: "POST",
    body: { approve: true, ...signed },
  });

/** Minor units as the company's two-decimal money text. */
export function minorText(minor: number, language: Language): string {
  const sign = minor < 0 ? "-" : "";
  const digits = String(Math.abs(minor)).padStart(3, "0");
  return decimalText(`${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`, language);
}

const amountPattern = /^\d{1,14}(\.\d{1,2})?$/u;
/** The typed amount in minor units; text that is not money sends -1 so the service names it. */
export function minorOfText(text: string): number {
  const trimmed = text.trim();
  if (!amountPattern.test(trimmed)) return -1;
  const [whole = "0", cents = ""] = trimmed.split(".");
  return Number(whole) * 100 + Number(cents.padEnd(2, "0"));
}

const errorKey = (reason: string) => `deferral.error.${reason}`;
const isKey = (key: string): key is DeferralKey => key in deferralEn;

/** A refusal's text key and params; unknown reasons keep the reason visible. */
export function refusalOf(
  reason: string,
  period?: string,
): { key: DeferralKey; params: Record<string, string> } {
  const key = errorKey(reason);
  return isKey(key)
    ? { key, params: period ? { period } : {} }
    : { key: "deferral.error.unknown" as const, params: { reason } };
}

/** What a refused request said: the service's reason and the period or field it named. */
export function reasonOfError(error: unknown): { reason: string; period?: string } | null {
  if (!(error instanceof MasterDataFailure) || error.kind !== "http" || !error.detail) return null;
  const { reason, period } = error.detail.params;
  if (typeof reason !== "string") return null;
  return typeof period === "string" ? { reason, period } : { reason };
}

/** An issue as the wire carries it: the request field it names and its code. */
export type WireIssue = { readonly path: string; readonly code: string };

/** A create refusal (400 names the first issue only) as the issue it stands for. */
export function issueOfError(error: unknown): WireIssue | null {
  if (!(error instanceof MasterDataFailure) || !error.detail) return null;
  const { reason, path } = error.detail.params;
  if (typeof reason !== "string" || typeof path !== "string") return null;
  return { path, code: reason };
}
