// INV-17b: the stocktake HTTP test's requests, API start-up and assertions.
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished } from "vitest";
import type { ApplicationServices } from "@erp/core/application";
import { errorSchema } from "@erp/core/contracts";
import { inventoryCountPreviewSchema } from "@erp/core/contracts/inventory-counts";
import { createApi } from "../../src/http/index.ts";
import { type Call, callerOf, type Reply } from "./fx-worker-api.ts";

type InventoryCountApp = ApplicationServices["inventoryCounts"];
export const COUNTS_ROUTE = "/api/v1/trade/inventory-counts";
export const COUNT_COMPANY = "DEFAULT";
export const counted = (product: string, countedQuantity: string, surplusCost?: string) => ({
  product,
  countedQuantity,
  ...(surplusCost === undefined ? {} : { surplusCost }),
});
/** A submit body for `countId` dated 2026-06-03. */
export const submission = (countId: string, lines: ReturnType<typeof counted>[]) => ({
  company: COUNT_COMPANY,
  countId,
  countDate: "2026-06-03",
  note: "",
  lines,
});
/** An acknowledged approve (or preview) body for 2026-06-03, without a fingerprint. */
export const approval = {
  company: COUNT_COMPANY,
  accountingDate: "2026-06-03",
  acknowledgeSimulated: true,
};

/** The production HTTP server over `inventoryCounts`, closed when the test ends. */
export async function startCountApi(inventoryCounts: InventoryCountApp) {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    inventoryCounts,
  });
  onTestFinished(() => api.close());
  return { api, call: await callerOf(api) };
}
/** A service whose every method records its name and throws `error`, so no call goes unseen. */
export function recordingService(calls: string[], error: unknown = new Error("not expected")) {
  const commands = ["submit", "previewApprove", "approve", "reject", "previewCancel", "cancel"];
  const reads = ["list", "detail", "lines"];
  const record = (name: string) => async () => {
    calls.push(name);
    throw error;
  };
  return Object.fromEntries(
    [...commands, ...reads].map((name) => [name, record(name)]),
  ) as unknown as InventoryCountApp;
}
/** The route of count `countId`, or of its `action` (`lines`, `approve/preview`, `reject`, …). */
export const countPath = (countId: string, action?: string) =>
  `${COUNTS_ROUTE}/${countId}${action ? `/${action}` : ""}`;
export const submitOverHttp = (call: Call, countId: string, lines: ReturnType<typeof counted>[]) =>
  call("POST", COUNTS_ROUTE, submission(countId, lines));
/** Previews then approves `countId` with the preview's fingerprint. */
export async function approveOverHttp(call: Call, countId: string) {
  const preview = await call("POST", countPath(countId, "approve/preview"), approval);
  const { fingerprint } = inventoryCountPreviewSchema.parse(preview.body);
  return call("POST", countPath(countId, "approve"), { ...approval, fingerprint });
}
/** Every full route path in Fastify's `printRoutes` tree (four columns per level). */
export function routePaths(tree: string): string[] {
  const stack: string[] = [];
  return tree.split("\n").flatMap((line) => {
    const start = line.search(/[^\s│├└─]/u);
    if (start < 0) return [];
    stack.length = start / 4 - 1;
    stack.push(line.slice(start).replace(/ \(.*$/u, ""));
    return [`/${stack.join("")}`.replace(/^\/\//u, "/")];
  });
}
/** Asserts a 400 with one field error at `path` and `reason` as params.reason; returns params. */
export function expectRefusal(reply: Reply, path: string, reason?: string) {
  expect(reply.status, JSON.stringify(reply.body)).toBe(400);
  const error = errorSchema.parse(reply.body);
  expect(error.fieldErrors.map((field) => field.path)).toEqual([path]);
  expect(error.params.reason).toBe(reason);
  return error.params;
}
