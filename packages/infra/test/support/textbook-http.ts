// FAMA (D841) test support: a real local API over a fresh SQLite file, driven only through
// the public HTTP routes, plus the steps every textbook sample shares.
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished } from "vitest";
import { type ApplicationServices, StorageError } from "@erp/core/application";
import type { JournalCycleScenario, TextbookJournalStep, TextbookLine } from "@erp/core/textbook";
import { createApi } from "../../src/http/index.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";

export type Stage = "unadjusted" | "adjusted" | "postClosing";
// biome-ignore lint/suspicious/noExplicitAny: response bodies are asserted per test
export type Body = any;
export type Call = (method: "GET" | "POST" | "PUT", url: string, payload?: object) => Promise<Body>;

/** A decimal string such as "37500.00" in minor units of `scale`, without floating point. */
export function minor(amount: string, scale: number): number {
  const [whole, fraction = ""] = amount.split(".");
  if (fraction.length > scale) throw new Error(`Too many decimals: ${amount}`);
  return Number(`${whole}${fraction.padEnd(scale, "0")}`);
}

/** Creates and migrates the database file `filename`. */
export async function migrateFile(filename: string) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
}

/**
 * FAMA-02b (D856 ⑪): `services` whose sample posting fails with a storage fault for company
 * `code` only, after the real `create` committed it; every other call is unchanged.
 */
export function failPostingFor<T extends Pick<ApplicationServices, "textbook">>(
  services: T,
  code: string,
): T {
  const { textbook } = services;
  return {
    ...services,
    textbook: {
      ...textbook,
      postSamples: (company: string) =>
        company === code
          ? Promise.reject(new StorageError("STORAGE_FAILURE"))
          : textbook.postSamples(company),
    },
  };
}

/** Calls the API listening at `base` over loopback HTTP; any non-2xx status fails the test. */
export function httpCall(base: string): Call {
  return async (method, url, payload) => {
    const response = await fetch(new URL(url, base), {
      method,
      ...(payload
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }
        : {}),
    });
    const text = await response.text();
    expect(response.status, `${method} ${url}: ${text}`).toBeLessThan(300);
    return JSON.parse(text);
  };
}

/** Migrates a temporary database and serves the full API over it; cleaned up after the test. */
export async function startTextbookApi(): Promise<Call> {
  return (await startTextbookApiAt()).call;
}

/**
 * As `startTextbookApi`, also returning the database file for row-level evidence; posting fails
 * for `failingCode` when given.
 */
export async function startTextbookApiAt(failingCode?: string) {
  const api = await openTextbookApi(failingCode);
  onTestFinished(api.close);
  return api;
}

/** As `startTextbookApiAt`, for suites that share one API: the caller must `close` it. */
export async function openTextbookApi(failingCode?: string): Promise<{
  call: Call;
  filename: string;
  base: string;
  close(): Promise<void>;
}> {
  const directory = await mkdtemp(join(tmpdir(), "erp-textbook-"));
  const filename = join(directory, "erp.sqlite");
  await migrateFile(filename);
  const executor = await SqliteExecutor.create({ filename });
  const services = executor.services();
  const api = await createApi({
    ...(failingCode ? failPostingFor(services, failingCode) : services),
    webRoot: join(directory, "missing-web"),
    allowPortZero: true,
    logError: () => undefined,
    environment: { ERP_PROFILE: "local", ERP_HOST: "127.0.0.1", ERP_PORT: "0" },
  });
  const close = async () => {
    try {
      await api.close();
    } finally {
      await executor.close();
      await rm(directory, { recursive: true, force: true });
    }
  };
  const base = await api.listen();
  return { call: httpCall(base), filename, base, close };
}

/** Creates a new company with the sample's settings and adds `accounts` (default: the sample's). */
export async function createSampleCompany(
  call: Call,
  code: string,
  sample: Pick<JournalCycleScenario, "company" | "accounts">,
  accounts = sample.accounts,
) {
  const { month: _, ...settings } = sample.company;
  await call("POST", "/api/v1/companies", { code, ...settings });
  for (const account of accounts)
    await call("POST", "/api/v1/accounts", {
      company: code,
      revision: 0,
      ...account,
      purpose: "general",
      controlModule: null,
      manualAllowed: true,
      active: true,
    });
}

type DimensionLine = TextbookLine & { readonly dimensions?: Readonly<Record<string, string>> };
type PostedStep = Omit<TextbookJournalStep, "lines"> & { readonly lines: readonly DimensionLine[] };

/** Saves a step as a journal draft (source ref `sourceRef`), previews it and confirms it. */
export function postStep(
  call: Call,
  company: string,
  step: PostedStep,
  sourceRef = `TEXTBOOK:${step.id}`,
) {
  return postDraft(call, company, {
    id: randomUUID(),
    revision: 0,
    sourceRef,
    date: step.date,
    memo: step.description,
    kind: step.kind,
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: step.lines.map((line) => ({ dimensions: {}, ...line, suspense: null })),
  });
}

/** Saves `draft` (a journal draft body), previews it and confirms the previewed fingerprint. */
export async function postDraft(call: Call, company: string, body: object) {
  const { aiFilled: _, ...draft } = await call("POST", "/api/v1/journals/drafts", {
    company,
    draft: body,
  });
  const preview = await call("POST", "/api/v1/journals/preview", { company, draft });
  return await call("POST", "/api/v1/journals/confirm", {
    company,
    draftId: draft.id,
    revision: draft.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

export const trialReport = (call: Call, company: string, month: string, stage: Stage) =>
  call("GET", `/api/v1/reports/trial?company=${company}&month=${month}&stage=${stage}`);

/** Previews and confirms the period close; returns the preview for its net profit. */
export async function closeMonth(call: Call, company: string, month: string) {
  const periods = await call("GET", `/api/v1/periods?company=${company}`);
  const { revision } = periods.items.find((period: Body) => period.month === month);
  const command = { company, revision, commandId: randomUUID() };
  const preview = await call("POST", `/api/v1/periods/${month}/close-preview`, command);
  await call("POST", `/api/v1/periods/${month}/close`, {
    ...command,
    fingerprint: preview.fingerprint,
    confirmation: "CLOSE",
  });
  return preview;
}

/**
 * AI-10 (D870): asserts the journals posted since `before` (a `journalLabels` result) are exactly
 * one, labelled AI-drafted, and that the earlier journals are unchanged and unlabelled.
 */
export async function expectOneAiDraftedSince(
  call: Call,
  company: string,
  before: Record<string, boolean>,
) {
  const after = await journalLabels(call, company);
  const added = Object.keys(after).filter((id) => !(id in before));
  expect(added.map((id) => after[id])).toEqual([true]);
  const earlier = Object.entries(after).filter(([id]) => id in before);
  expect(Object.fromEntries(earlier)).toEqual(before);
  expect(Object.values(before)).not.toContain(true);
}

/** AI-10: `aiFilled` of each posted journal of `company`, by id. */
export async function journalLabels(call: Call, company: string): Promise<Record<string, boolean>> {
  const page = await call("GET", `/api/v1/journals?company=${company}&status=posted&limit=100`);
  return Object.fromEntries(page.items.map((item: Body) => [item.id, item.aiFilled]));
}
