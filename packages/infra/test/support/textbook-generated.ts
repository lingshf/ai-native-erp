// FAMA-09 (D880): what one "generate teaching sample companies" click is expected to create, and
// HTTP helpers to make that click and read the catalogue back.
import { textbookCompanyName } from "@erp/core/application";
import {
  fa1ServiceCycle as fa1,
  fa2Merchandising as fa2,
  fa37EmployeeCompensation as fa37,
  ma3Allocation as ma3,
} from "@erp/core/textbook";
import type { Body, Call } from "./textbook-http.ts";

export const tb = (n: number) => `TB${String(n).padStart(2, "0")}`;
const named = (company: { name: string }) => `${textbookCompanyName}：${company.name}`;

/** The samples the FA-1 company hosts, in catalogue order (FAMA-11 appends FA-4). */
export const fa1HostSamples = ["FA-1", "FA-3", "MA-4", "FA-4"];
/** The samples the FA-2 company hosts: FA-5 reads its January statements (FAMA-14, D922). */
export const fa2HostSamples = ["FA-2", "FA-5"];
/** The companies one click creates from `TB<first>`, as the D880 table lists them (FA-37 adds the fourth, D1304). */
export const generatedFrom = (first: number) => [
  { code: tb(first), name: named(fa1.company), sandbox: true, samples: fa1HostSamples },
  { code: tb(first + 1), name: named(fa2.company), sandbox: true, samples: fa2HostSamples },
  { code: tb(first + 2), name: named(ma3.company), sandbox: true, samples: ["MA-3"] },
  { code: tb(first + 3), name: named(fa37.company), sandbox: true, samples: ["FA-37"] },
];

/** The catalogue's hosts for those companies: highest code first. */
export const hostsFrom = (first: number) =>
  generatedFrom(first)
    .map(({ code, samples }) => ({ company: code, samples, legacy: false }))
    .reverse();

/** Clicks "generate" once; returns the raw status so failures can be asserted. */
export async function generate(base: string) {
  const response = await fetch(new URL("/api/v1/demo/textbook", base), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  return { status: response.status, body: (await response.json()) as Body };
}

/** A generation response reduced to the `generatedFrom` shape. */
export const generated = ({ companies }: Body) =>
  companies.map(({ company, samples }: Body) => ({
    code: company.code,
    name: company.name,
    sandbox: company.sandbox,
    samples,
  }));

export const hostsOf = async (call: Call) => (await call("GET", "/api/v1/demo/textbook")).hosts;
