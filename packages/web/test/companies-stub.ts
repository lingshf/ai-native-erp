// FAMA-02b (D842), FAMA-09 (D880): the companies page's server — companies, the textbook catalogue,
// generation and AI — for companies.test.tsx.
import { vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
const real: CompanyDto = {
  code: "DEFAULT",
  name: "Teaching",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
};
const sample = {
  id: "FA-1",
  title: "Service company accounting cycle",
  month: "2026-01",
  kind: "ledger",
  route: "/journals",
  steps: 12,
  references: [{ book: "OpenStax Principles of Accounting, Volume 1", chapters: ["3", "4", "5"] }],
};
export const calculator = {
  ...sample,
  id: "MA-1",
  title: "Cost-volume-profit",
  kind: "calculator",
  route: "/management/cvp",
  steps: 0,
};
/** FAMA-09 (D880), FA-37 (D1304): one generation creates four companies; TB01 holds FA-1. */
const hosted = { TB01: ["FA-1", "FA-3", "MA-4"], TB02: ["FA-2"], TB03: ["MA-3"], TB04: ["FA-37"] };
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
export const conflict = {
  code: "CONFLICT",
  messageKey: "api.error.conflict",
  params: {},
  fieldErrors: [],
  requestId: "00000000-0000-4000-8000-000000000001",
  retryable: false,
};
export const unavailable = (params: Record<string, string>) =>
  json({ ...conflict, code: "UNAVAILABLE", messageKey: "api.error.unavailable", params }, 503);

/**
 * The server as the page sees it: a company list that create and generate append to. `generated`
 * answers a generation that created TB01–TB04; a pre-creation failure answers before it does.
 */
export function serve(
  create: (body: CompanyDto) => Response = (body) => json(body, 201),
  generated: (companies: CompanyDto[]) => Response = (companies) =>
    json(
      {
        companies: companies.map((company) => ({
          company,
          samples: hosted[company.code as keyof typeof hosted],
        })),
      },
      201,
    ),
  preCreation?: Response,
) {
  const companies: CompanyDto[] = [real];
  const fetcher = vi.fn<typeof fetch>(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (url.pathname === "/api/v1/companies" && init?.method === "POST") {
      const answer = create({ ...body, sandbox: body.sandbox, revision: 1 });
      if (answer.ok) companies.push({ ...body, revision: 1 });
      return answer;
    }
    if (url.pathname === "/api/v1/companies") return json({ items: companies, nextCursor: null });
    if (url.pathname === "/api/v1/demo/textbook" && init?.method === "POST") {
      if (preCreation) return preCreation;
      const created = Object.keys(hosted).map((code) => ({
        ...real,
        code,
        name: `Teaching samples ${code}`,
        sandbox: true,
      }));
      companies.push(...created);
      return generated(created);
    }
    if (url.pathname === "/api/v1/demo/textbook") {
      const codes = companies.map(({ code }) => code).filter((code) => code in hosted);
      const hosts = codes.reverse().map((code) => ({
        company: code,
        samples: hosted[code as keyof typeof hosted],
        legacy: false,
      }));
      return json({ samples: [sample, calculator], hosts });
    }
    if (url.pathname === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return json({ status: "answer", text: "演示讲解：FA-1" });
    return json(conflict, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
