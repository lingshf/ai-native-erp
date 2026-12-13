import type { FastifyRequest } from "fastify";
import { httpError } from "./errors.ts";

// The request checks the ledger command routes share: a contract shape is 400, a body that is not
// JSON is 415, before any service work.

export function parsed<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  value: unknown,
): T {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400);
  return result.data;
}

export function body(request: FastifyRequest): unknown {
  if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
    throw httpError(415);
  return request.body;
}
