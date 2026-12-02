// FAMA-06 (D862): the stubbed API behind the departmental P&L page tests; every request is recorded.
import { vi } from "vitest";
import type { DimensionDto } from "@erp/core/contracts";
import type { SegmentsDto } from "@erp/core/contracts/management-segments";
import { ma3Allocation } from "@erp/core/textbook";
import { expense, period } from "./cvp-stub.ts";
import { company, response } from "./trade-orders-fixtures.ts";

const dimension = (code: string, name: string): DimensionDto => ({
  kind: "dimension",
  code,
  name,
  revision: 1,
  active: true,
  from: "2026-01-01",
  to: "2026-12-31",
});
export const dept = dimension("DEPT", "Department");
export const project = dimension("PROJ", "Project");
export const admin = { ...expense, code: "5300", name: "Administrative expense" };

const { before } = ma3Allocation.expected;
const names = { ADMIN: "Administration", DESIGN: "Design", SALES: "Sales" } as const;
/** MA-3 before allocation. */
export const ma3Report: SegmentsDto = {
  currency: "CNY",
  dimension: { code: "DEPT", name: "Department" },
  columns: (["ADMIN", "DESIGN", "SALES"] as const).map((code) => ({
    code,
    name: names[code],
    active: true,
    ...before.columns[code],
  })),
  unassigned: before.unassigned,
  total: before.total,
};
export const ma3Draft = {
  id: "00000000-0000-4000-8000-000000000001",
  revision: 0,
  sourceRef: "ALLOC-2026-01-DEPT-ADMIN",
  date: "2026-01-31",
  memo: "Allocate ADMIN 5300 2026-01",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: ma3Allocation.allocation.lines.map((line) => ({
    account: line.account,
    debit: line.debit,
    credit: line.credit,
    dimensions: line.value ? { DEPT: line.value } : {},
    suspense: null,
  })),
};

export type SegmentsServe = {
  report?: unknown;
  reportStatus?: number;
  allocation?: unknown;
  allocationStatus?: number;
  dimensions?: DimensionDto[][];
};

export function serveSegments(options: SegmentsServe = {}) {
  const dimensions = options.dimensions ?? [[dept, project]];
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    const cursor = url.searchParams.get("cursor");
    switch (url.pathname) {
      case "/api/v1/companies":
        return response({ items: [company], nextCursor: null });
      case "/api/v1/periods":
        return response({ items: [period("2026-01"), period("2026-02")], nextCursor: null });
      case "/api/v1/accounts":
        return response({ items: [admin], nextCursor: null });
      case "/api/v1/dimensions": {
        const index = cursor ? Number(cursor) : 0;
        const nextCursor = index + 1 < dimensions.length ? String(index + 1) : null;
        return response({ items: dimensions[index], nextCursor });
      }
      case "/api/v1/ma/segments":
        return response(options.report ?? ma3Report, options.reportStatus);
      case "/api/v1/ma/allocation":
        return response(options.allocation ?? ma3Draft, options.allocationStatus);
      case "/api/v1/ai/status":
        return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
      case "/api/v1/ai/interpret":
        return response({ status: "answer", text: "演示解读：MA-3" });
      default:
        return response({}, 404);
    }
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

export const fieldError = (path: string, rule: string) => ({
  code: "INVALID_REQUEST",
  messageKey: "api.error.invalidRequest",
  params: {},
  fieldErrors: [{ path, messageKey: `api.error.ma.${rule}` }],
  requestId: "00000000-0000-4000-8000-000000000002",
  retryable: false,
});
